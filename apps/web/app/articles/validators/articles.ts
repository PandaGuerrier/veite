import vine from '@vinejs/vine'

import { ARTICLE_CATEGORIES } from '#articles/enums/article_category'
import { TOPIC_KEYS } from '#articles/enums/topic'

export const searchValidator = vine.create({
  q: vine.string().trim().maxLength(100).optional(),
  category: vine.enum(ARTICLE_CATEGORIES).optional(),
  topic: vine.enum(TOPIC_KEYS).optional(),
  page: vine.number().withoutDecimals().min(1).max(500).optional(),
})

export const listLikedValidator = vine.create({
  category: vine.enum(ARTICLE_CATEGORIES).optional(),
  page: vine.number().withoutDecimals().min(1).optional(),
})
