import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { ARTICLE_CATEGORIES } from '#articles/enums/article_category'
import { TOPIC_KEYS } from '#articles/enums/topic'
import ArticleService from '#articles/services/article_service'
import ArticleTransformer from '#articles/transformers/article_transformer'
import { apiSerializer } from '#common/services/api_serializer'

@inject()
export default class ArticlesController {
  constructor(protected articles: ArticleService) {}

  async show({ auth, params }: HttpContext) {
    const article = await this.articles.find(auth.user!, params.id)

    return apiSerializer.serialize(ArticleTransformer.transform(article))
  }

  // The filters of the search and deck screens.
  async filters() {
    return { data: { categories: ARTICLE_CATEGORIES, topics: TOPIC_KEYS } }
  }
}
