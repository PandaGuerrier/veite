import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { tmdbLanguage } from '#movies/services/catalog_service'
import RecommendationService from '#movies/services/recommendation_service'
import { deckValidator } from '#movies/validators/recommendations'

@inject()
export default class DeckController {
  constructor(protected recommendations: RecommendationService) {}

  // The next cards of the swipe deck for the chosen moods.
  async show({ auth, i18n, request }: HttpContext) {
    const payload = await request.validateUsing(deckValidator)

    const deck = await this.recommendations.deck({
      user: auth.user!,
      language: tmdbLanguage(i18n.locale),
      ...payload,
    })

    return { data: deck }
  }
}
