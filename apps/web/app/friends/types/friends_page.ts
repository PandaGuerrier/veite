import type { MediaType } from '#movies/enums/media_type'

export type FriendRef = {
  id: string
  name: string
  avatarUrl: string | null
}

export type FriendsPageData = {
  friends: (FriendRef & { friendshipId: string; since: string })[]
  incoming: (FriendRef & { friendshipId: string })[]
  outgoing: (FriendRef & { friendshipId: string })[]
  inbox: {
    id: string
    tmdbId: number
    mediaType: MediaType
    title: string
    posterPath: string | null
    releaseYear: number | null
    rating: number | null
    message: string | null
    seen: boolean
    createdAt: string
    sender: FriendRef
  }[]
  activity: {
    id: string
    tmdbId: number
    mediaType: MediaType
    title: string
    posterPath: string | null
    releaseYear: number | null
    rating: number | null
    watchedAt: string | null
    friend: FriendRef
  }[]
}
