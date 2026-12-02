import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import SwipeService from '#articles/services/swipe_service'
import { recordSwipeValidator } from '#articles/validators/swipes'

@inject()
export default class SwipesController {
  constructor(protected swipeService: SwipeService) {}

  async store({ auth, request, response }: HttpContext) {
    const { articleId, direction } = await request.validateUsing(recordSwipeValidator)

    await this.swipeService.record({ user: auth.user!, articleUuid: articleId, direction })

    return response.noContent()
  }

  // "Start over": passes are dealt again, the liked articles are kept.
  async destroy({ auth, response }: HttpContext) {
    await this.swipeService.reset(auth.user!)

    return response.noContent()
  }
}
