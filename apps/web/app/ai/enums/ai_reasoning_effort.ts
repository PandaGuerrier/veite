/**
 * How much the model thinks before answering. `off` turns thinking off; no value
 * (`null` on the provider) sends nothing and keeps the model's own default.
 */
export const AI_REASONING_EFFORTS = {
  off: 'off',
  low: 'low',
  medium: 'medium',
  high: 'high',
} as const

export type AiReasoningEffort = (typeof AI_REASONING_EFFORTS)[keyof typeof AI_REASONING_EFFORTS]

export const ALL_AI_REASONING_EFFORTS = Object.values(AI_REASONING_EFFORTS) as AiReasoningEffort[]
