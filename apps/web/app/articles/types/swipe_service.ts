import type { SwipeDirection } from '#articles/enums/swipe_direction'
import type User from '#users/models/user'

export interface RecordSwipeInput {
  user: User
  articleUuid: string
  direction: SwipeDirection
}
