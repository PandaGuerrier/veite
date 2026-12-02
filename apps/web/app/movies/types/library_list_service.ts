import type { LibraryStatus } from '#movies/enums/library_status'
import type { TitleRef } from '#movies/types/library_service'
import type User from '#users/models/user'

export interface CreateListInput {
  user: User
  status: LibraryStatus
  name: string
}

export interface FileEntryInput {
  user: User
  ref: TitleRef
  /** Every list the title should sit in; an empty array takes it out of all of them. */
  listUuids: string[]
}
