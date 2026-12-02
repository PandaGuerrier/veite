import vine from '@vinejs/vine'

import { ALL_AI_DRIVERS } from '#ai/enums/ai_driver'
import { ALL_AI_REASONING_EFFORTS } from '#ai/enums/ai_reasoning_effort'
import { AI_CONFIG_VERSION } from '#ai/types/ai_config_service'

/** A file made by the export of `/ai-providers`. */
export const importAiConfigValidator = vine.create({
  version: vine.literal(AI_CONFIG_VERSION),
  providers: vine
    .array(
      vine.object({
        name: vine.string().trim().minLength(1).maxLength(191),
        driver: vine.enum(ALL_AI_DRIVERS),
        model: vine.string().trim().minLength(1).maxLength(191),
        apiKey: vine.string().trim().minLength(8),
        apiEndpoint: vine.string().trim().url().maxLength(255).nullable(),
        reasoningEffort: vine.enum(ALL_AI_REASONING_EFFORTS).nullable(),
      })
    )
    .maxLength(500)
    .distinct('name'),
})
