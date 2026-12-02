export const FRIENDSHIP_STATUSES = ['pending', 'accepted'] as const

export type FriendshipStatus = (typeof FRIENDSHIP_STATUSES)[number]
