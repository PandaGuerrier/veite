import vine from '@vinejs/vine'

import { LIBRARY_STATUSES } from '#movies/enums/library_status'
import { MEDIA_TYPES } from '#movies/enums/media_type'

export const titleParamsValidator = vine.create({
  mediaType: vine.enum(MEDIA_TYPES),
  id: vine.number().withoutDecimals().positive(),
})

export const saveEntryValidator = vine.create({
  status: vine.enum(LIBRARY_STATUSES),
  // 1–10 like TMDB; null clears the rating.
  rating: vine.number().withoutDecimals().min(1).max(10).nullable().optional(),
  review: vine.string().trim().maxLength(1000).nullable().optional(),
})

export const listEntriesValidator = vine.create({
  status: vine.enum(LIBRARY_STATUSES).optional(),
  mediaType: vine.enum(MEDIA_TYPES).optional(),
  listId: vine.string().uuid().optional(),
  page: vine.number().withoutDecimals().min(1).optional(),
})
