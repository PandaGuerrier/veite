import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import CatalogService, { tmdbLanguage } from '#movies/services/catalog_service'
import SwipeService from '#movies/services/swipe_service'
import { recordSwipeValidator } from '#movies/validators/swipes'

@inject()
export default class SwipesController {
  constructor(
    protected swipeService: SwipeService,
    protected catalog: CatalogService
  ) {}

  async store({ auth, i18n, request, response }: HttpContext) {
    const { tmdbId, mediaType, direction, moods = [] } = await request.validateUsing(
      recordSwipeValidator
    )
    // The title's fields come from TMDB, not from the client.
    const title = await this.catalog.details(mediaType, tmdbId, tmdbLanguage(i18n.locale))

    await this.swipeService.record({ user: auth.user!, title, direction, moods })

    return response.noContent()
  }

  // "Start over": passes are dealt again, the library is kept.
  async destroy({ auth, response }: HttpContext) {
    await this.swipeService.reset(auth.user!)

    return response.noContent()
  }
}
