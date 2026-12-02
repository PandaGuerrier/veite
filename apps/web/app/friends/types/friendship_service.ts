import type User from '#users/models/user'

export interface RequestFriendshipInput {
  user: User
  username: string
}

export interface FriendshipsOverview {
  friends: { friendshipUuid: string; user: User; since: string }[]
  incoming: { friendshipUuid: string; user: User }[]
  outgoing: { friendshipUuid: string; user: User }[]
}
