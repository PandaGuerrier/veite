import Anthropic from '@anthropic-ai/sdk'

import AiRequestException from '#ai/exceptions/ai_request'
import type { AiDriver, AiDriverRequest, AiDriverResponse } from '#ai/types/ai_service'

export default class AnthropicDriver implements AiDriver {
  async ask({
    apiKey,
    baseUrl,
    model,
    reasoningEffort,
    system,
    message,
    schema,
    onDelta,
    maxTokens,
  }: AiDriverRequest): Promise<AiDriverResponse> {
    // No retry from the SDK: `AiService` paces the calls and handles 429s.
    const client = new Anthropic({ apiKey, baseURL: baseUrl, maxRetries: 0 })

    // Always streamed: callers that show the answer get it piece by piece.
    const stream = client.messages.stream({
      model,
      max_tokens: maxTokens ?? 16000,
      system,
      messages: [{ role: 'user', content: message }],
      ...(reasoningEffort && {
        thinking: { type: reasoningEffort === 'off' ? 'disabled' : 'adaptive' },
      }),
      output_config: {
        ...(schema && { format: { type: 'json_schema' as const, schema: { ...schema } } }),
        ...(reasoningEffort && reasoningEffort !== 'off' && { effort: reasoningEffort }),
      },
    })
    if (onDelta) stream.on('text', onDelta)
    const response = await stream.finalMessage()

    if (response.stop_reason === 'refusal') {
      throw new AiRequestException(`Requête refusée par le modèle (${model})`)
    }
    if (response.stop_reason === 'max_tokens') {
      throw new AiRequestException(`Réponse tronquée par le modèle (${model})`)
    }

    const text = response.content.find((block) => block.type === 'text')
    if (!text) throw new AiRequestException(`Réponse vide du modèle (${model})`)

    const { input_tokens: inputTokens, output_tokens: outputTokens } = response.usage
    return {
      text: text.text,
      usage: {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        cachedTokens: response.usage.cache_read_input_tokens ?? undefined,
      },
      quota: null,
    }
  }
}
