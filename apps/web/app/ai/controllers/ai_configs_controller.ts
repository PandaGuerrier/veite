import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

import AiProviderPolicy from '#ai/policies/ai_provider_policy'
import AiConfigService from '#ai/services/ai_config_service'
import { importAiConfigValidator } from '#ai/validators/ai_configs'

// The file holds every API key in clear: both ways are for admin accounts only.
@inject()
export default class AiConfigsController {
  constructor(protected aiConfigService: AiConfigService) {}

  public async show({ bouncer, response }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('transferConfig')

    const config = await this.aiConfigService.export()
    const filename = `obsessia-ia-config-${DateTime.now().toFormat('yyyy-LL-dd-HHmm')}.json`

    response.header('Content-Disposition', `attachment; filename="${filename}"`)
    response.header('Cache-Control', 'no-store')

    return response.json(config)
  }

  public async store({ bouncer, request, response }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('transferConfig')

    const payload = await request.validateUsing(importAiConfigValidator)

    await this.aiConfigService.import(payload)

    return response.redirect().toRoute('ai_providers.index')
  }
}
