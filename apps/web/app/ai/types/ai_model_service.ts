import type { AiDriverName } from '#ai/enums/ai_driver'
import type { AiReasoningEffort } from '#ai/enums/ai_reasoning_effort'

export interface AiModelLookupInput {
  driver: AiDriverName
  apiKey: string
  /** `null`: the driver's official API. */
  apiEndpoint?: string | null
}

export interface AiModelChoice {
  model: string
  reasoningEffort: AiReasoningEffort | null
}
