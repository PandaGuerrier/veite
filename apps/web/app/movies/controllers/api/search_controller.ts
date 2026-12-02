import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import CatalogService, { tmdbLanguage } from '#movies/services/catalog_service'
import { searchValidator } from '#movies/validators/catalog'

@inject()
export default class SearchController {
  constructor(protected catalog: CatalogService) {}

  // Empty query: this week's trending titles, so the screen is never blank.
  async index({ i18n, request }: HttpContext) {
    const { q, mediaType, page } = await request.validateUsing(searchValidator)
    const language = tmdbLanguage(i18n.locale)

    if (!q) {
      const trending = await this.catalog.trending(mediaType ?? 'movie', language)
      return { data: trending.results, meta: { page: 1, totalPages: 1, trending: true } }
    }

    const result = await this.catalog.search({ query: q, mediaType, page, language })
    return {
      data: result.results,
      meta: { page: result.page, totalPages: result.totalPages, trending: false },
    }
  }
}
