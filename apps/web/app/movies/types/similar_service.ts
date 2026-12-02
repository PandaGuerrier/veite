import type { TitleSummary } from '#movies/types/catalog_service'
import type { TitleRef } from '#movies/types/library_service'
import type User from '#users/models/user'

export interface SimilarForTitleInput {
  user: User
  title: TitleRef
  language: string
}

export interface BecauseYouWatchedInput {
  user: User
  language: string
  /** Watched titles to start from. */
  limit?: number
}

export interface SagaTitle extends TitleSummary {
  watched: boolean
}

export interface SimilarTitles {
  /** The other films of the same saga, in order, the watched ones flagged. Null outside a saga. */
  saga: { id: number; name: string; titles: SagaTitle[] } | null
  /** Same kind of story: TMDB recommendations then "similar", minus what was already seen or swiped. */
  alike: TitleSummary[]
}

export interface SimilarGroup extends SimilarTitles {
  /** The watched title the group starts from. */
  source: TitleRef & { title: string; posterPath: string | null }
}
