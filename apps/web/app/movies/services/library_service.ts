import { DateTime } from 'luxon'

import { TASTES } from '#movies/enums/taste'
import LibraryEntry from '#movies/models/library_entry'
import Swipe from '#movies/models/swipe'
import TasteProfileModel from '#movies/models/taste_profile'
import TasteSample from '#movies/models/taste_sample'
import type {
  ListEntriesFilters,
  SaveEntryInput,
  TasteProfile,
  TitleKey,
  TitleRef,
} from '#movies/types/library_service'
import type User from '#users/models/user'

export function titleKey({ mediaType, tmdbId }: TitleRef): TitleKey {
  return `${mediaType}:${tmdbId}`
}

const FAVORITE_RATING = 8
const MAX_FAVORITES = 10

export default class LibraryService {
  async list(user: User, { status, mediaType, listUuid, page = 1, perPage = 40 }: ListEntriesFilters = {}) {
    return LibraryEntry.query()
      .where('user_uuid', user.uuid)
      .if(status, (query) => query.where('status', status!))
      .if(mediaType, (query) => query.where('media_type', mediaType!))
      .if(listUuid, (query) =>
        query.whereHas('lists', (lists) => lists.where('library_lists.uuid', listUuid!))
      )
      .preload('lists', (lists) => lists.select('uuid'))
      // An import saves many entries on the same day: uuid keeps the order (and the pages) stable.
      .orderByRaw('coalesce(watched_at, updated_at, created_at) desc, uuid desc')
      .paginate(page, perPage)
  }

  async find(user: User, ref: TitleRef) {
    return LibraryEntry.query()
      .where('user_uuid', user.uuid)
      .where('media_type', ref.mediaType)
      .where('tmdb_id', ref.tmdbId)
      .preload('lists', (lists) => lists.select('uuid'))
      .first()
  }

  /**
   * Adds or moves a title in the library. Marking it watched keeps the first watch date;
   * putting a watched title back on the watchlist drops its rating.
   */
  async save({ user, title, status, rating, review, watchedAt }: SaveEntryInput) {
    const entry =
      (await this.find(user, title)) ??
      new LibraryEntry().merge({
        userUuid: user.uuid,
        tmdbId: title.tmdbId,
        mediaType: title.mediaType,
      })

    // Lists belong to a tab: a title moving between "Vus" and "À voir" leaves its lists.
    const leavesLists = entry.$isPersisted && entry.status !== status

    entry.merge({
      status,
      title: title.title,
      posterPath: title.posterPath,
      releaseYear: title.releaseYear,
      genreIds: title.genreIds,
    })

    if (status === 'watched') {
      entry.watchedAt ??= watchedAt ?? DateTime.now()
      if (rating !== undefined) entry.rating = rating
      if (review !== undefined) entry.review = review
    } else {
      entry.merge({ watchedAt: null, rating: null, review: null })
    }

    await entry.save()
    if (leavesLists) {
      await entry.related('lists').detach()
      entry.$setRelated('lists', [])
    }
    return entry
  }

  /** The whole library by title, to merge an import into it. */
  async entriesByKey(user: User): Promise<Map<TitleKey, LibraryEntry>> {
    const entries = await LibraryEntry.query().where('user_uuid', user.uuid)
    return new Map(entries.map((entry) => [titleKey(entry), entry]))
  }

  /** The latest titles some users watched, for the friends' activity feed. */
  async recentlyWatchedBy(userUuids: string[], limit = 30) {
    if (userUuids.length === 0) return []
    return LibraryEntry.query()
      .whereIn('user_uuid', userUuids)
      .where('status', 'watched')
      .preload('user')
      .orderBy('watched_at', 'desc')
      .limit(limit)
  }

  async remove(user: User, ref: TitleRef) {
    await LibraryEntry.query()
      .where('user_uuid', user.uuid)
      .where('media_type', ref.mediaType)
      .where('tmdb_id', ref.tmdbId)
      .delete()
  }

  async counts(user: User) {
    const rows = await LibraryEntry.query()
      .where('user_uuid', user.uuid)
      .select('status')
      .count('* as total')
      .groupBy('status')
    const counts = { watched: 0, watchlist: 0 }
    for (const row of rows) {
      counts[row.status] = Number(row.$extras.total)
    }
    return counts
  }

  async watchedKeys(user: User): Promise<Set<TitleKey>> {
    const rows = await LibraryEntry.query()
      .where('user_uuid', user.uuid)
      .where('status', 'watched')
      .select('tmdb_id', 'media_type')
    return new Set(rows.map((row) => titleKey(row)))
  }

  /** Watched titles to start "because you watched…" from: best rated, then most recent. */
  async similarSeeds(user: User, limit: number) {
    return LibraryEntry.query()
      .where('user_uuid', user.uuid)
      .where('status', 'watched')
      .whereRaw('coalesce(rating, 6) >= 6')
      .orderByRaw('rating desc nulls last, watched_at desc nulls last')
      .limit(limit)
  }

  async taste(user: User): Promise<TasteProfile> {
    const [entries, swipes, declared, samples] = await Promise.all([
      LibraryEntry.query().where('user_uuid', user.uuid).orderBy('updated_at', 'desc'),
      Swipe.query().where('user_uuid', user.uuid).orderBy('created_at', 'desc').limit(500),
      TasteProfileModel.findBy('user_uuid', user.uuid),
      TasteSample.query().where('user_uuid', user.uuid),
    ])

    const excluded = new Set<TitleKey>()
    const scores = new Map<number, { sum: number; count: number }>()
    const vote = (genreIds: number[], score: number) => {
      for (const genre of genreIds) {
        const current = scores.get(genre) ?? { sum: 0, count: 0 }
        scores.set(genre, { sum: current.sum + score, count: current.count + 1 })
      }
    }

    const favorites: TasteProfile['favorites'] = []
    for (const entry of entries) {
      excluded.add(titleKey(entry))
      if (entry.status !== 'watched') {
        vote(entry.genreIds, 0.3)
        continue
      }
      // 5.5/10 is neutral; unrated but watched counts as mildly liked.
      vote(entry.genreIds, entry.rating === null ? 0.2 : (entry.rating - 5.5) / 4.5)
      if ((entry.rating ?? 0) >= FAVORITE_RATING && favorites.length < MAX_FAVORITES) {
        favorites.push({ tmdbId: entry.tmdbId, mediaType: entry.mediaType, title: entry.title })
      }
    }

    for (const swipe of swipes) {
      excluded.add(titleKey(swipe))
      vote(swipe.genreIds, swipe.direction === 'left' ? -0.4 : 0.4)
    }

    // Onboarding answers: a prior that real ratings and swipes outweigh over time.
    const tastes = declared?.tastes ?? []
    for (const taste of tastes) {
      const { movie, tv } = TASTES[taste].genres
      vote([...new Set([...movie, ...tv])], 0.5)
    }
    for (const sample of samples) {
      vote(sample.genreIds, sample.liked ? 0.6 : -0.5)
      if (sample.liked && favorites.length < MAX_FAVORITES) {
        favorites.push({ tmdbId: sample.tmdbId, mediaType: sample.mediaType, title: sample.title })
      }
    }

    const genreAffinity = new Map<number, number>()
    for (const [genre, { sum, count }] of scores) {
      // Few votes stay close to neutral.
      genreAffinity.set(genre, sum / (count + 2))
    }

    return {
      genreAffinity,
      favorites,
      excluded,
      eras: declared?.eras ?? [],
      tastes,
      providers: declared?.providers ?? [],
    }
  }
}
