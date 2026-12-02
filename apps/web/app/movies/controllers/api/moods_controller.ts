import type { HttpContext } from '@adonisjs/core/http'

import { MOODS } from '#movies/enums/mood'

export default class MoodsController {
  // The tag picker: key, emoji and the translated label.
  async index({ i18n }: HttpContext) {
    return {
      data: Object.entries(MOODS).map(([key, mood]) => ({
        key,
        emoji: mood.emoji,
        label: i18n.t(`movies.moods.${key}`),
      })),
    }
  }
}
