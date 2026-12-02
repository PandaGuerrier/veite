export const AI_DRIVERS = {
  anthropic: 'anthropic',
  openai: 'openai',
} as const

export type AiDriverName = (typeof AI_DRIVERS)[keyof typeof AI_DRIVERS]

export const ALL_AI_DRIVERS = Object.values(AI_DRIVERS) as AiDriverName[]
