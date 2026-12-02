import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import AiProvider from '#ai/models/ai_provider'
import AiProviderPolicy from '#ai/policies/ai_provider_policy'
import AiService from '#ai/services/ai_service'
import { aiProviderTestMessageValidator } from '#ai/validators/ai_providers'
import TextStreamService from '#common/services/text_stream_service'

/**
 * The admin's test chat: one message to one provider. The answer is pushed over
 * Transmit while it is written, then returned whole.
 */
@inject()
export default class AiProviderTestMessagesController {
  constructor(
    protected aiService: AiService,
    protected textStream: TextStreamService
  ) {}

  public async store({ auth, bouncer, params, request, response }: HttpContext) {
    await bouncer.with(AiProviderPolicy).authorize('update')

    const provider = await AiProvider.findOrFail(params.id)
    const { message, history, streamId } = await request.validateUsing(
      aiProviderTestMessageValidator
    )
    const user = auth.use('web').user!

    try {
      const text = await this.aiService.testChat({
        provider,
        user,
        message,
        history,
        onText: this.textStream.to(user.uuid, streamId),
      })
      return { text }
    } catch (error) {
      // The admin is testing the provider: show its raw error instead of a generic page.
      const status = (error as { status?: unknown }).status
      const detail = error instanceof Error ? error.message : String(error)
      return response
        .status(502)
        .json({ error: typeof status === 'number' ? `[${status}] ${detail}` : detail })
    }
  }
}
