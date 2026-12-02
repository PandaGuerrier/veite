import vine from '@vinejs/vine'

import { ARTICLE_CATEGORIES } from '#articles/enums/article_category'

export const deckValidator = vine.create({
  category: vine.enum(ARTICLE_CATEGORIES).optional(),
  limit: vine.number().min(1).max(30).optional(),
  skip: vine
    .array(vine.string().uuid())
    .maxLength(100)
    .parse((value) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value))
    .optional(),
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
