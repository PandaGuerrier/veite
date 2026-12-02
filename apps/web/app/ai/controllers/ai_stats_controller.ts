import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import AiProviderPolicy from '#ai/policies/ai_provider_policy'
import AiProviderService from '#ai/services/ai_provider_service'
import AiStatsService from '#ai/services/ai_stats_service'
import AiProviderTransformer from '#ai/transformers/ai_provider_transformer'

/** Live AI stats (tokens, rate limits, fallbacks…), polled by the page. */
@inject()
export default class AiStatsController {
  constructor(
    protected aiStats: AiStatsService,
    protected aiProviderService: AiProviderService
  ) {}

  async index({ bouncer, inertia }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('viewList')

    const providers = await this.aiProviderService.list()

    return inertia.render('ai/stats/index', {
      stats: await this.aiStats.snapshot(),
      providers: AiProviderTransformer.transform(providers).useVariant('forList'),
    })
  }
}
