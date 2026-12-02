import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import RecommendationService from '#articles/services/recommendation_service'
import { deckValidator } from '#articles/validators/recommendations'

@inject()
export default class DeckController {
  constructor(protected recommendations: RecommendationService) {}

  // The next cards of the swipe deck.
  async show({ auth, request }: HttpContext) {
    const payload = await request.validateUsing(deckValidator)

    const deck = await this.recommendations.deck({ user: auth.user!, ...payload })

    return { data: deck }
  }
}
