import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { ALL_AI_DRIVERS } from '#ai/enums/ai_driver'
import AiProvider from '#ai/models/ai_provider'
import AiProviderPolicy from '#ai/policies/ai_provider_policy'
import AiProviderService from '#ai/services/ai_provider_service'
import AiProviderTransformer from '#ai/transformers/ai_provider_transformer'
import { createAiProviderValidator, editAiProviderValidator } from '#ai/validators/ai_providers'

@inject()
export default class AiProvidersController {
  constructor(protected aiProviderService: AiProviderService) {}

  public async index({ bouncer, inertia }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('viewList')

    const providers = await this.aiProviderService.list()

    return inertia.render('ai/providers/index', {
      providers: AiProviderTransformer.transform(providers).useVariant('forList'),
      canTransferConfig: await bouncer.with(AiProviderPolicy).allows('transferConfig'),
    })
  }

  public async create({ bouncer, inertia }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('create')

    return inertia.modal(
      'ai/providers/create',
      { drivers: ALL_AI_DRIVERS },
      { route: 'ai_providers.index' }
    )
  }

  public async store({ bouncer, request, response }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('create')

    const payload = await request.validateUsing(createAiProviderValidator)

    await this.aiProviderService.createMany(payload)

    return response.redirect().toRoute('ai_providers.index')
  }

  public async edit({ bouncer, inertia, params }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('update')

    const provider = await AiProvider.findOrFail(params.id)

    return inertia.modal(
      'ai/providers/edit',
      {
        provider: AiProviderTransformer.transform(provider).useVariant('forEdit'),
        drivers: ALL_AI_DRIVERS,
      },
      { route: 'ai_providers.index' }
    )
  }

  public async update({ bouncer, params, request, response }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('update')

    const provider = await AiProvider.findOrFail(params.id)
    const payload = await request.validateUsing(editAiProviderValidator)

    await this.aiProviderService.update({ target: provider, ...payload })

    return response.redirect().toRoute('ai_providers.index')
  }

  public async destroy({ bouncer, params, response }: HttpContext) {
    const provider = await AiProvider.findOrFail(params.id)

    await bouncer.with(AiProviderPolicy).authorize('delete')

    await this.aiProviderService.delete(provider)

    return response.redirect().toRoute('ai_providers.index')
  }
}
