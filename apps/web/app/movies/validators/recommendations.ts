import vine from '@vinejs/vine'

import { MEDIA_TYPES } from '#movies/enums/media_type'
import { MOOD_KEYS } from '#movies/enums/mood'

export const deckValidator = vine.create({
  moods: vine
    .array(vine.enum(MOOD_KEYS))
    .minLength(1)
    .maxLength(3)
    .parse((value) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value)),
  mediaType: vine.enum(MEDIA_TYPES),
  limit: vine.number().min(1).max(30).optional(),
  skip: vine
    .array(vine.string().regex(/^(movie|tv):\d+$/))
    .maxLength(100)
    .parse((value) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value))
    .optional(),
  niche: vine.boolean().optional(),
})

/** The AI's answer: the candidates it keeps, best first, each with a one-line pitch. */
export const aiRankingSchema = vine.create({
  picks: vine
    .array(
      vine.object({
        id: vine.number(),
        pitch: vine.string().maxLength(200),
      })
    )
    .maxLength(30),
})
