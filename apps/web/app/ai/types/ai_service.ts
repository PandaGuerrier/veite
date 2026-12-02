import type { VineValidator } from '@vinejs/vine'

import type { AiRateLimitHeaders } from '#ai/types/ai_rate_limit_service'
import type { AiDriverName } from '#ai/enums/ai_driver'
import type { AiReasoningEffort } from '#ai/enums/ai_reasoning_effort'
import type AiProvider from '#ai/models/ai_provider'
import type User from '#users/models/user'

export type JsonSchema = ReturnType<VineValidator<any, any>['toJSONSchema']>

/**
 * A VineJS validator (`vine.create({...})`) whose output is `T`. It carries both
 * the JSON Schema sent to the provider and the runtime check of its answer.
 */
export interface AiSchema<T> {
  toJSONSchema(): JsonSchema
  validate(data: unknown): Promise<T>
}

export interface AiDriverRequest {
  apiKey: string
  /** Base URL of a compatible API; `undefined` uses the official one. */
  baseUrl?: string
  model: string
  /** `null`: send nothing, the model's default. */
  reasoningEffort: AiReasoningEffort | null
  /** System prompt, sent with every request. */
  system: string
  message: string
  /** `null`: a plain-text answer (streamed answers: see `AiService`). */
  schema: JsonSchema | null
  /** Called with each piece of the raw answer as it streams in. */
  onDelta?: (delta: string) => void
  /** Most tokens the model may write, reasoning included; `undefined`: the driver's default. */
  maxTokens?: number
}

export interface AiUsage {
  inputTokens: number
  outputTokens: number
  totalTokens: number
  /** Input tokens served from the provider's prompt cache, when it reports them. */
  cachedTokens?: number
  /** Output tokens spent reasoning, when the provider reports them. */
  reasoningTokens?: number
}

export interface AiDriverResponse {
  /** The raw JSON text produced by the model. */
  text: string
  /** Token counts, when the provider reports them. */
  usage: AiUsage | null
  /** The provider's `x-ratelimit-*` headers, when it sends them. */
  quota: AiRateLimitHeaders | null
}

export interface AiDriver {
  ask(request: AiDriverRequest): Promise<AiDriverResponse>
}

/** Context of a call: the system prompt and the dev AI request log. */
export interface AiAskOptions {
  /** What the answer is for (« Recommandations », « Test admin »…). */
  purpose?: string
  /** The user it is for: their first name goes in the system prompt. */
  user?: User
  /** Added to the system prompt: what the caller knows (the game…). */
  context?: string
  /**
   * Streams one string field of the answer: `onText` gets its whole value so far
   * on every new piece, and again from scratch if a failover restarts the answer.
   */
  stream?: { field: string; onText: AiTextListener }
  /**
   * Most tokens the model may write, reasoning included. Groq writes 2048 by default but
   * counts this budget against its tokens per minute: only set it for long answers.
   */
  maxTokens?: number
}

/** Receives the text written so far (not a delta): the latest call wins. */
export type AiTextListener = (text: string) => void

export type AiDrivers = Record<AiDriverName, AiDriver>

export interface AiTestChatInput {
  provider: AiProvider
  /** The admin testing: goes in the system prompt like any user would. */
  user: User
  onText?: AiTextListener
  message: string
  history?: { from: 'user' | 'assistant'; text: string }[]
}
