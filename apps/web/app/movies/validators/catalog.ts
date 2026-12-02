import vine from '@vinejs/vine'

import { MEDIA_TYPES } from '#movies/enums/media_type'

export const searchValidator = vine.create({
  q: vine.string().trim().maxLength(100).optional(),
  mediaType: vine.enum(MEDIA_TYPES).optional(),
  page: vine.number().withoutDecimals().min(1).max(500).optional(),
})

export const mediaTypeParamValidator = vine.create({
  mediaType: vine.enum(MEDIA_TYPES),
})
