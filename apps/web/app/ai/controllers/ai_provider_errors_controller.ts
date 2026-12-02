import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import AiProvider from '#ai/models/ai_provider'
import AiProviderPolicy from '#ai/policies/ai_provider_policy'
import AiProviderService from '#ai/services/ai_provider_service'

@inject()
export default class AiProviderErrorsController {
  constructor(protected aiProviderService: AiProviderService) {}

  /** Clears the error count, the last error and the "exhausted" flag. */
  public async destroy({ bouncer, params, response }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('update')

    const provider = await AiProvider.findOrFail(params.id)

    await this.aiProviderService.resetErrors(provider)

    return response.redirect().toRoute('ai_providers.index')
  }
}
