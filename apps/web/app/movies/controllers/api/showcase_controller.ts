import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import CatalogService, { tmdbLanguage } from '#movies/services/catalog_service'
import type { TitleSummary } from '#movies/types/catalog_service'

@inject()
export default class ShowcaseController {
  constructor(protected catalog: CatalogService) {}

  // Public: the trending posters drifting behind the app's welcome and sign-in screens.
  async index({ i18n }: HttpContext) {
    const language = tmdbLanguage(i18n.locale)
    const [movies, series] = await Promise.all(
      (['movie', 'tv'] as const).map((mediaType) =>
        this.catalog
          .trending(mediaType, language)
          .then((page) => page.results)
          .catch(() => [] as TitleSummary[])
      )
    )

    const posters: string[] = []
    for (let i = 0; i < Math.max(movies.length, series.length); i++) {
      for (const title of [movies[i], series[i]]) if (title?.posterPath) posters.push(title.posterPath)
    }
    return { data: posters.slice(0, 40) }
  }
}
