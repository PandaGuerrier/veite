import type { MediaType } from '#movies/enums/media_type'
import type User from '#users/models/user'

export interface SendShareInput {
  sender: User
  recipientUuids: string[]
  title: {
    tmdbId: number
    mediaType: MediaType
    title: string
    posterPath: string | null
    releaseYear: number | null
  }
  message?: string | null
}
