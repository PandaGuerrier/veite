import OpenAI from 'openai'

import AiRequestException from '#ai/exceptions/ai_request'
import { quotaFromHeaders } from '#ai/services/ai_rate_limit_service'
import type { AiDriver, AiDriverRequest, AiDriverResponse, JsonSchema } from '#ai/types/ai_service'

/**
 * OpenAI and every API that copies it (Groq, OpenRouter, Mistral…, through `baseUrl`):
 * Chat Completions is the part of the API those clones all implement.
 */
export default class OpenAiDriver implements AiDriver {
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
    // No retry from the SDK: `AiService` paces the calls and handles 429s (standby provider,
    // canned line) instead of letting a bubble hang through 60 s of retries.
    const client = new OpenAI({ apiKey, baseURL: baseUrl, maxRetries: 0 })

    // Always streamed: callers that show the answer get it piece by piece.
    const { data: stream, response } = await client.chat.completions
      .create({
        model,
        stream: true,
        stream_options: { include_usage: true },
        ...(maxTokens && { max_completion_tokens: maxTokens }),
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: message },
        ],
        // Off = `none`; not every model or clone accepts every value (Groq's gpt-oss only
        // takes low/medium/high): the provider's error shows up in the admin.
        ...(reasoningEffort && {
          reasoning_effort: reasoningEffort === 'off' ? 'none' : reasoningEffort,
        }),
        ...(schema && {
          response_format: {
            type: 'json_schema' as const,
            json_schema: {
              name: 'response',
              schema: { ...schema },
              strict: isStrictCompatible(schema),
            },
          },
        }),
      })
      .withResponse()

    let text = ''
    let finishReason: string | null = null
    let usage: OpenAI.CompletionUsage | undefined
    for await (const chunk of stream) {
      const choice = chunk.choices[0]
      const delta = choice?.delta.content
      if (delta) {
        text += delta
        onDelta?.(delta)
      }
      if (choice?.finish_reason) finishReason = choice.finish_reason
      if (chunk.usage) usage = chunk.usage
    }

    if (finishReason === 'length') {
      // Tells a model that reasoned all its budget away from a short limit set by the clone.
      const spent = usage
        ? `, ${usage.completion_tokens} tokens écrits dont ${usage.completion_tokens_details?.reasoning_tokens ?? '?'} de raisonnement, ${text.length} caractères de réponse`
        : ''
      throw new AiRequestException(`Réponse tronquée par le modèle (${model}${spent})`)
    }
    if (!text) throw new AiRequestException(`Réponse vide du modèle (${model})`)

    return {
      text,
      usage: usage
        ? {
            inputTokens: usage.prompt_tokens,
            outputTokens: usage.completion_tokens,
            totalTokens: usage.total_tokens,
            cachedTokens: usage.prompt_tokens_details?.cached_tokens,
            reasoningTokens: usage.completion_tokens_details?.reasoning_tokens,
          }
        : null,
      quota: quotaFromHeaders(response.headers),
    }
  }
}

// OpenAI strict mode requires every property to be required; VineJS leaves
// `.optional()` fields out of `required`, so fall back to non-strict for those.
function isStrictCompatible(schema: JsonSchema | boolean): boolean {
  if (typeof schema === 'boolean') return true

  const properties = Object.entries(schema.properties ?? {})
  const required = new Set(schema.required ?? [])
  if (properties.some(([key]) => !required.has(key))) return false

  const children = [
    ...properties.map(([, child]) => child),
    ...[schema.items ?? []].flat(),
    ...(schema.anyOf ?? []),
  ]
  return children.every(isStrictCompatible)
}
