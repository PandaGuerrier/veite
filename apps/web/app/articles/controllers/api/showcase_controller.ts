import { inject } from '@adonisjs/core'

import ArticleService from '#articles/services/article_service'

@inject()
export default class ShowcaseController {
  constructor(protected articles: ArticleService) {}

  // Public: the latest headlines drifting behind the app's welcome and sign-in screens.
  async index() {
    return { data: await this.articles.headlines() }
  }
}
