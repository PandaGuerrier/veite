import vine from '@vinejs/vine'

import { SWIPE_DIRECTIONS } from '#articles/enums/swipe_direction'

export const recordSwipeValidator = vine.create({
  articleId: vine.string().uuid(),
  direction: vine.enum(SWIPE_DIRECTIONS),
})
