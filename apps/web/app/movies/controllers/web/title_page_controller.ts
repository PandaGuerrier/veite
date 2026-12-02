import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import CatalogService, { tmdbLanguage } from '#movies/services/catalog_service'
import { titleRefFromParams } from '#movies/services/title_ref'

/**
 * The public page of a title, the target of the links shared from the app: open to anyone,
 * signed in or not, and it pushes the visitor to install the app.
 */
@inject()
export default class TitlePageController {
  constructor(protected catalog: CatalogService) {}

  async handle({ i18n, inertia, params }: HttpContext) {
    const ref = titleRefFromParams(params)
    // An unknown id makes TMDB answer 404, which renders the not-found page.
    const title = await this.catalog.details(ref.mediaType, ref.tmdbId, tmdbLanguage(i18n.locale))

    return inertia.render('movies/titles/show', { title })
  }
}
