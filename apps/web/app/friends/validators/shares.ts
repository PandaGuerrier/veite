import vine from '@vinejs/vine'

import { MEDIA_TYPES } from '#movies/enums/media_type'

export const sendShareValidator = vine.create({
  tmdbId: vine.number().withoutDecimals().positive(),
  mediaType: vine.enum(MEDIA_TYPES),
  recipients: vine.array(vine.string().uuid()).minLength(1).maxLength(50),
  message: vine.string().trim().maxLength(280).nullable().optional(),
})
