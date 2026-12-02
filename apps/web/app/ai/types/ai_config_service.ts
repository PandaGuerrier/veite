import type { AiDriverName } from '#ai/enums/ai_driver'
import type { AiReasoningEffort } from '#ai/enums/ai_reasoning_effort'

/** Bumped when the file's shape changes: an older file is refused, not half read. */
export const AI_CONFIG_VERSION = 1

/** The whole AI setup of `/ai-providers`, keys in clear: what the export file holds. */
export interface AiConfig {
  version: typeof AI_CONFIG_VERSION
  exportedAt: string
  providers: {
    name: string
    driver: AiDriverName
    model: string
    apiKey: string
    apiEndpoint: string | null
    reasoningEffort: AiReasoningEffort | null
  }[]
}

export type ImportAiConfigInput = Pick<AiConfig, 'providers'>
