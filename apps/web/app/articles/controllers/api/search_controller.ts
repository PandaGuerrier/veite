import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import ArticleService from '#articles/services/article_service'
import ArticleTransformer from '#articles/transformers/article_transformer'
import { searchValidator } from '#articles/validators/articles'
import { apiSerializer } from '#common/services/api_serializer'

@inject()
export default class SearchController {
  constructor(protected articles: ArticleService) {}

  // Empty query: the latest articles, so the screen is never blank.
  async index({ auth, request }: HttpContext) {
    const { q, ...filters } = await request.validateUsing(searchValidator)
    const results = await this.articles.search({ user: auth.user!, query: q, ...filters })

    return apiSerializer.serialize(
      ArticleTransformer.paginate(results.all(), results.getMeta()).useVariant('forList')
    )
  }
}
