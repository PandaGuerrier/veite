import { inject } from '@adonisjs/core'

import LibraryService from '#movies/services/library_service'
import Swipe from '#movies/models/swipe'
import type { RecordSwipeInput } from '#movies/types/swipe_service'
import type User from '#users/models/user'

@inject()
export default class SwipeService {
  constructor(protected libraryService: LibraryService) {}

  /**
   * Remembers the answer and files the title: right puts it on the watchlist, up marks
   * it watched (rated later from the library), left only remembers the pass.
   */
  async record({ user, title, direction, moods }: RecordSwipeInput) {
    const swipe = await Swipe.updateOrCreate(
      { userUuid: user.uuid, mediaType: title.mediaType, tmdbId: title.tmdbId },
      { direction, moods, genreIds: title.genreIds }
    )

    if (direction === 'right') {
      const existing = await this.libraryService.find(user, title)
      // A title already watched stays watched.
      if (existing?.status !== 'watched') {
        await this.libraryService.save({ user, title, status: 'watchlist' })
      }
    }
    if (direction === 'up') {
      await this.libraryService.save({ user, title, status: 'watched' })
    }

    return swipe
  }

  /** Forgets the deck's answers (passes and likes), the library stays untouched. */
  async reset(user: User) {
    await Swipe.query().where('user_uuid', user.uuid).delete()
  }
}
