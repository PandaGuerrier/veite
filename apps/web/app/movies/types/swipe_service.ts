import type { SwipeDirection } from '#movies/enums/swipe_direction'
import type { Mood } from '#movies/enums/mood'
import type { LibraryTitle } from '#movies/types/library_service'
import type User from '#users/models/user'

export interface RecordSwipeInput {
  user: User
  title: LibraryTitle
  direction: SwipeDirection
  moods: Mood[]
}
