import { inject } from '@adonisjs/core'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

import { eraWindow } from '#movies/enums/era'
import type { MediaType } from '#movies/enums/media_type'
import type { Provider } from '#movies/enums/provider'
import { tasteAvailable, tasteDefinition } from '#movies/enums/taste'
import TasteProfile from '#movies/models/taste_profile'
import TasteSample from '#movies/models/taste_sample'
import CatalogService from '#movies/services/catalog_service'
import { titleKey } from '#movies/services/library_service'
import type { TitleSummary } from '#movies/types/catalog_service'
import type { SaveTasteInput, TasteSamplesInput } from '#movies/types/taste_service'
import type User from '#users/models/user'

/** The evaluation's split: mostly movies, a few series. */
const SAMPLE_COUNTS: Record<MediaType, number> = { movie: 6, tv: 4 }
/** Well-known titles only: the point is to recognise a kind of film, not discover one. */
const SAMPLE_MIN_VOTES: Record<MediaType, number> = { movie: 2000, tv: 500 }

@inject()
export default class TasteService {
  constructor(protected catalog: CatalogService) {}

  /** Titles to rate at onboarding: famous ones crossing the declared tastes and eras. */
  async samples(input: TasteSamplesInput): Promise<TitleSummary[]> {
    const [movies, series] = await Promise.all([
      this.samplesOf('movie', input),
      this.samplesOf('tv', input),
    ])
    // Interleaved so series don't all come at the end.
    const mixed: TitleSummary[] = []
    for (let index = 0; index < Math.max(movies.length, series.length); index++) {
      if (movies[index]) mixed.push(movies[index])
      if (index % 2 === 1 && series[Math.floor(index / 2)])
        mixed.push(series[Math.floor(index / 2)])
    }
    return [...mixed, ...series.filter((title) => !mixed.includes(title))].slice(
      0,
      SAMPLE_COUNTS.movie + SAMPLE_COUNTS.tv
    )
  }

  private async samplesOf(mediaType: MediaType, { eras, tastes, language }: TasteSamplesInput) {
    const available = tastes.filter((taste) => tasteAvailable(taste, mediaType))
    // Each taste paired with an era in turn, so every choice shows up at least once.
    const pairs = Array.from({ length: Math.max(available.length, eras.length) }, (_, index) => ({
      taste: available.length ? available[index % available.length] : null,
      era: eras[index % eras.length],
    }))

    const lists = await Promise.all(
      pairs.map(({ taste, era }) => {
        const definition = taste ? tasteDefinition(taste) : null
        return this.catalog
          .discover({
            mediaType,
            genres: definition?.genres[mediaType] ?? [],
            allGenres: definition?.allGenres,
            originalLanguage: definition?.originalLanguage,
            minVotes: definition?.originalLanguage
              ? SAMPLE_MIN_VOTES[mediaType] / 4
              : SAMPLE_MIN_VOTES[mediaType],
            ...eraWindow(era),
            language,
          })
          .then((page) => page.results.filter((title) => title.posterPath))
          .catch(() => [] as TitleSummary[])
      })
    )

    const picked = new Map<string, TitleSummary>()
    const longest = Math.max(0, ...lists.map((list) => list.length))
    for (let rank = 0; rank < longest && picked.size < SAMPLE_COUNTS[mediaType]; rank++) {
      for (const list of lists) {
        const title = list[rank]
        if (title && !picked.has(titleKey(title))) picked.set(titleKey(title), title)
        if (picked.size >= SAMPLE_COUNTS[mediaType]) break
      }
    }
    return [...picked.values()]
  }

  /** The streaming platforms the user has; empty means every title. */
  async providers(user: User): Promise<Provider[]> {
    const profile = await TasteProfile.findBy('user_uuid', user.uuid)
    return profile?.providers ?? []
  }

  /** Changes the platforms only, from the account; the rest of the taste stays as declared. */
  async updateProviders(user: User, providers: Provider[]) {
    await TasteProfile.updateOrCreate({ userUuid: user.uuid }, { providers })
    return providers
  }

  /** Sends the user back through the onboarding; their answers stay until they redo it. */
  async restart(user: User) {
    user.tasteCompletedAt = null
    await user.save()
    return user
  }

  /** Stores the onboarding answers and marks it done. Nothing reaches the library. */
  async save({ user, eras, tastes, providers, samples, language }: SaveTasteInput) {
    // Genres come from TMDB, not from the client.
    const titles = await Promise.all(
      samples.map((sample) => this.catalog.details(sample.mediaType, sample.tmdbId, language))
    )

    await db.transaction(async (trx) => {
      await TasteProfile.updateOrCreate(
        { userUuid: user.uuid },
        { eras, tastes, providers },
        { client: trx }
      )
      await TasteSample.query({ client: trx }).where('user_uuid', user.uuid).delete()
      await TasteSample.createMany(
        samples.map((sample, index) => ({
          userUuid: user.uuid,
          tmdbId: sample.tmdbId,
          mediaType: sample.mediaType,
          title: titles[index].title,
          liked: sample.liked,
          genreIds: titles[index].genreIds,
        })),
        { client: trx }
      )
      user.useTransaction(trx)
      user.tasteCompletedAt = DateTime.now()
      await user.save()
    })

    return user
  }
}
