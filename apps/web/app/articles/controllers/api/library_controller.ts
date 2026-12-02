import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import ArticleService from '#articles/services/article_service'
import SwipeService from '#articles/services/swipe_service'
import ArticleTransformer from '#articles/transformers/article_transformer'
import { listLikedValidator } from '#articles/validators/articles'
import { apiSerializer } from '#common/services/api_serializer'

@inject()
export default class LibraryController {
  constructor(
    protected articles: ArticleService,
    protected swipeService: SwipeService
  ) {}

  // The user's list: every article swiped right.
  async index({ auth, request }: HttpContext) {
    const filters = await request.validateUsing(listLikedValidator)
    const liked = await this.articles.liked({ user: auth.user!, ...filters })

    return apiSerializer.serialize(
      ArticleTransformer.paginate(liked.all(), liked.getMeta()).useVariant('forList')
    )
  }

  async destroy({ auth, params, response }: HttpContext) {
    await this.swipeService.remove(auth.user!, params.id)

    return response.noContent()
  }
}
