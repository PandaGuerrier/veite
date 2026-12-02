import vine from '@vinejs/vine'

import { MEDIA_TYPES } from '#movies/enums/media_type'
import { MOOD_KEYS } from '#movies/enums/mood'
import { SWIPE_DIRECTIONS } from '#movies/enums/swipe_direction'

export const recordSwipeValidator = vine.create({
  tmdbId: vine.number().withoutDecimals().positive(),
  mediaType: vine.enum(MEDIA_TYPES),
  direction: vine.enum(SWIPE_DIRECTIONS),
  moods: vine.array(vine.enum(MOOD_KEYS)).maxLength(3).optional(),
})
