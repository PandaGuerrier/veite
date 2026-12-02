import { BaseTransformer } from '@adonisjs/core/transformers'

import type Article from '#articles/models/article'
import { articleSummary } from '#articles/services/article_service'

export default class ArticleTransformer extends BaseTransformer<Article> {
  toObject() {
    return articleSummary(this.resource)
  }

  forList() {
    return this.toObject()
  }
}
