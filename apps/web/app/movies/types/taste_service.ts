import type { Era } from '#movies/enums/era'
import type { MediaType } from '#movies/enums/media_type'
import type { Provider } from '#movies/enums/provider'
import type { Taste } from '#movies/enums/taste'
import type User from '#users/models/user'

export interface TasteSamplesInput {
  eras: Era[]
  tastes: Taste[]
  language: string
}

export interface SaveTasteInput {
  user: User
  eras: Era[]
  tastes: Taste[]
  providers: Provider[]
  samples: { tmdbId: number; mediaType: MediaType; liked: boolean }[]
  language: string
}
