import { inject } from '@adonisjs/core'

import CatalogService from '#movies/services/catalog_service'
import LibraryService, { titleKey } from '#movies/services/library_service'
import type { TitleSummary } from '#movies/types/catalog_service'
import type { TitleKey, TitleRef } from '#movies/types/library_service'
import type {
  BecauseYouWatchedInput,
  SimilarForTitleInput,
  SimilarGroup,
  SimilarTitles,
} from '#movies/types/similar_service'

const ALIKE_LIMIT = 20
const GROUP_ALIKE_LIMIT = 10

@inject()
export default class SimilarService {
  constructor(
    protected catalog: CatalogService,
    protected library: LibraryService
  ) {}

  /** Same saga and same kind of story as one title. */
  async forTitle({ user, title, language }: SimilarForTitleInput): Promise<SimilarTitles> {
    const [taste, watched] = await Promise.all([
      this.library.taste(user),
      this.library.watchedKeys(user),
    ])
    return this.build(title, language, taste.excluded, watched, ALIKE_LIMIT)
  }

  /**
   * "Because you watched X": one group per well-rated watched title. A title suggested
   * by an earlier group isn't repeated in the next ones.
   */
  async becauseYouWatched({
    user,
    language,
    limit = 4,
  }: BecauseYouWatchedInput): Promise<SimilarGroup[]> {
    const [seeds, taste, watched] = await Promise.all([
      this.library.similarSeeds(user, limit),
      this.library.taste(user),
      this.library.watchedKeys(user),
    ])

    const groups = await Promise.all(
      seeds.map((seed) =>
        this.build(seed, language, taste.excluded, watched, GROUP_ALIKE_LIMIT * 2).catch(() => null)
      )
    )

    const shown = new Set<TitleKey>()
    const sagas = new Set<number>()
    const result: SimilarGroup[] = []
    groups.forEach((group, index) => {
      if (!group) return
      const seed = seeds[index]
      const alike = group.alike
        .filter((title) => !shown.has(titleKey(title)))
        .slice(0, GROUP_ALIKE_LIMIT)
      alike.forEach((title) => shown.add(titleKey(title)))
      // Two films of one saga would show the same saga twice.
      const saga =
        group.saga && !sagas.has(group.saga.id) && group.saga.titles.some((t) => !t.watched)
          ? group.saga
          : null
      if (saga) sagas.add(saga.id)
      if (!saga && alike.length === 0) return
      result.push({
        source: {
          tmdbId: seed.tmdbId,
          mediaType: seed.mediaType,
          title: seed.title,
          posterPath: seed.posterPath,
        },
        saga,
        alike,
      })
    })
    return result
  }

  private async build(
    ref: TitleRef,
    language: string,
    excluded: Set<TitleKey>,
    watched: Set<TitleKey>,
    limit: number
  ): Promise<SimilarTitles> {
    const [details, recommended, similar] = await Promise.all([
      this.catalog.details(ref.mediaType, ref.tmdbId, language),
      this.catalog
        .recommendations(ref.mediaType, ref.tmdbId, language)
        .catch(() => [] as TitleSummary[]),
      this.catalog.similar(ref.mediaType, ref.tmdbId, language).catch(() => [] as TitleSummary[]),
    ])

    const collection = details.collection
      ? await this.catalog.collection(details.collection.id, language).catch(() => null)
      : null

    const seen = new Set<TitleKey>([titleKey(ref), ...(collection?.parts.map(titleKey) ?? [])])
    const alike = [...recommended, ...similar].filter((title) => {
      const key = titleKey(title)
      if (seen.has(key) || excluded.has(key)) return false
      seen.add(key)
      return true
    })

    return {
      saga:
        collection && collection.parts.length > 1
          ? {
              id: collection.id,
              name: collection.name,
              titles: collection.parts.map((part) => ({
                ...part,
                watched: watched.has(titleKey(part)),
              })),
            }
          : null,
      alike: alike.slice(0, limit),
    }
  }
}
