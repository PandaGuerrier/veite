import type { DateTime } from 'luxon'

import type { Era } from '#movies/enums/era'
import type { LibraryStatus } from '#movies/enums/library_status'
import type { MediaType } from '#movies/enums/media_type'
import type { Provider } from '#movies/enums/provider'
import type { Taste } from '#movies/enums/taste'
import type { TitleSummary } from '#movies/types/catalog_service'
import type User from '#users/models/user'

export type TitleKey = `${MediaType}:${number}`

export interface TitleRef {
  tmdbId: number
  mediaType: MediaType
}

export type LibraryTitle = Pick<
  TitleSummary,
  'tmdbId' | 'mediaType' | 'title' | 'posterPath' | 'releaseYear' | 'genreIds'
>

export interface SaveEntryInput {
  user: User
  title: LibraryTitle
  status: LibraryStatus
  rating?: number | null
  review?: string | null
  /** When it was first watched, if known (an import); defaults to now. */
  watchedAt?: DateTime
}

export interface ListEntriesFilters {
  status?: LibraryStatus
  mediaType?: MediaType
  listUuid?: string
  page?: number
  perPage?: number
}

/** What the recommendations know of a user's taste. */
export interface TasteProfile {
  /** Average rating left on titles of each genre, centred on 0 (-1 disliked … +1 loved). */
  genreAffinity: Map<number, number>
  /** Titles rated 8+, then those liked at onboarding: seeds for "more like this". */
  favorites: (TitleRef & { title: string })[]
  /** Everything already watched, swiped or listed: never dealt again. */
  excluded: Set<TitleKey>
  /** Release eras declared at onboarding; empty means no preference. */
  eras: Era[]
  /** Kinds of cinema declared at onboarding. */
  tastes: Taste[]
  /** Streaming platforms the user has; empty means every title. */
  providers: Provider[]
}
