import vine from '@vinejs/vine'

import { ALL_AI_DRIVERS } from '#ai/enums/ai_driver'

const fields = {
  driver: vine.enum(ALL_AI_DRIVERS),
  apiEndpoint: vine.string().trim().url().maxLength(255).nullable().optional(),
}

/** One or more keys of the same API, one per line (spaces and commas work too). */
export const createAiProviderValidator = vine.create({
  ...fields,
  apiKeys: vine
    .string()
    .trim()
    .minLength(8)
    .transform((value) => value.split(/[\s,;]+/).filter((key) => key.length >= 8)),
})

export const editAiProviderValidator = vine.create({
  ...fields,
  apiKey: vine.string().trim().minLength(8).optional(),
})

/** Admin test chat: one message plus the conversation so far. */
export const aiProviderTestMessageValidator = vine.create({
  /** Set by the browser to get the answer while it is written, over the WebSocket. */
  streamId: vine.string().trim().minLength(1).maxLength(64).optional(),
  message: vine.string().trim().minLength(1).maxLength(2000),
  history: vine
    .array(
      vine.object({
        from: vine.enum(['user', 'assistant'] as const),
        text: vine.string().maxLength(4000),
      })
    )
    .maxLength(20)
    .optional(),
})

/** Shape the provider must answer the test chat with. */
export const aiProviderTestAnswerSchema = vine.create({
  reply: vine.string().minLength(1),
})
