import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { apiSerializer } from '#common/services/api_serializer'
import { ERAS } from '#movies/enums/era'
import { PROVIDERS } from '#movies/enums/provider'
import { MAX_TASTES, TASTES } from '#movies/enums/taste'
import CatalogService, { tmdbLanguage, tmdbRegion } from '#movies/services/catalog_service'
import TasteService from '#movies/services/taste_service'
import {
  saveTasteValidator,
  tasteSamplesValidator,
  updateProvidersValidator,
} from '#movies/validators/taste'
import User from '#users/models/user'
import UserTransformer from '#users/transformers/user_transformer'

@inject()
export default class TastesController {
  constructor(
    protected tasteService: TasteService,
    protected catalog: CatalogService
  ) {}

  // The onboarding pickers: eras and kinds of cinema, translated, and the platforms' logos.
  async index({ i18n }: HttpContext) {
    const logos = await this.catalog
      .providerLogos(tmdbRegion(tmdbLanguage(i18n.locale)))
      .catch(() => new Map<number, string>())
    return {
      data: {
        maxTastes: MAX_TASTES,
        eras: Object.entries(ERAS).map(([key, era]) => ({
          key,
          emoji: era.emoji,
          from: era.from,
          to: era.to,
          label: i18n.t(`movies.eras.${key}`),
        })),
        tastes: Object.entries(TASTES).map(([key, taste]) => ({
          key,
          emoji: taste.emoji,
          label: i18n.t(`movies.tastes.${key}`),
        })),
        providers: Object.entries(PROVIDERS).map(([key, provider]) => ({
          key,
          name: provider.name,
          logoPath: provider.tmdbIds.map((id) => logos.get(id)).find(Boolean) ?? null,
        })),
      },
    }
  }

  async destroy({ auth }: HttpContext) {
    const user = await this.tasteService.restart(auth.user!)

    await User.preComputeUrls(user)
    return apiSerializer.serialize(UserTransformer.transform(user).useVariant('forAccount'))
  }

  async providers({ auth }: HttpContext) {
    return { data: { providers: await this.tasteService.providers(auth.user!) } }
  }

  async updateProviders({ auth, request }: HttpContext) {
    const { providers } = await request.validateUsing(updateProvidersValidator)
    return { data: { providers: await this.tasteService.updateProviders(auth.user!, providers) } }
  }

  async samples({ i18n, request }: HttpContext) {
    const payload = await request.validateUsing(tasteSamplesValidator)
    const samples = await this.tasteService.samples({
      ...payload,
      language: tmdbLanguage(i18n.locale),
    })
    return { data: samples }
  }

  async update({ auth, i18n, request }: HttpContext) {
    const payload = await request.validateUsing(saveTasteValidator)
    const user = await this.tasteService.save({
      user: auth.user!,
      ...payload,
      language: tmdbLanguage(i18n.locale),
    })

    await User.preComputeUrls(user)
    return apiSerializer.serialize(UserTransformer.transform(user).useVariant('forAccount'))
  }
}
