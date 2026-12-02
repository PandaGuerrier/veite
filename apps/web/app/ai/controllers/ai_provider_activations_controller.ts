import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import AiProvider from '#ai/models/ai_provider'
import AiProviderPolicy from '#ai/policies/ai_provider_policy'
import AiProviderService from '#ai/services/ai_provider_service'

@inject()
export default class AiProviderActivationsController {
  constructor(protected aiProviderService: AiProviderService) {}

  public async store({ bouncer, params, response }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('update')

    const provider = await AiProvider.findOrFail(params.id)

    await this.aiProviderService.activate(provider)

    return response.redirect().toRoute('ai_providers.index')
  }
}
