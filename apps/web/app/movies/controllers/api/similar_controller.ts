import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { tmdbLanguage } from '#movies/services/catalog_service'
import SimilarService from '#movies/services/similar_service'
import { titleRefFromParams } from '#movies/services/title_ref'

@inject()
export default class SimilarController {
  constructor(protected similar: SimilarService) {}

  // "Because you watched…": groups built from the user's best rated watched titles.
  async index({ auth, i18n }: HttpContext) {
    return {
      data: await this.similar.becauseYouWatched({
        user: auth.user!,
        language: tmdbLanguage(i18n.locale),
      }),
    }
  }

  // Same saga and same kind of story as one title.
  async show({ auth, i18n, params }: HttpContext) {
    return {
      data: await this.similar.forTitle({
        user: auth.user!,
        title: titleRefFromParams(params),
        language: tmdbLanguage(i18n.locale),
      }),
    }
  }
}
