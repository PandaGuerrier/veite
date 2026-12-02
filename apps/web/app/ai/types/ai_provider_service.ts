import type AiProvider from '#ai/models/ai_provider'
import type { AiDriverName } from '#ai/enums/ai_driver'

export interface CreateAiProvidersInput {
  driver: AiDriverName
  /** One provider per key, all on this API. */
  apiKeys: string[]
  apiEndpoint?: string | null
}

export interface UpdateAiProviderInput {
  target: AiProvider
  driver: AiDriverName
  apiEndpoint?: string | null
  /** Empty keeps the stored key. */
  apiKey?: string
}
