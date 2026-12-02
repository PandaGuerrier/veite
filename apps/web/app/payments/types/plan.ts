import type Plan from '#payments/models/plan'

export const PLAN_INTERVALS = ['month', 'year'] as const
export type PlanInterval = (typeof PLAN_INTERVALS)[number]

export interface PlanFieldsInput {
  name: string
  description: string | null
  features: string[]
  amountCents: number
  interval: PlanInterval
  includesAi: boolean
  isActive: boolean
}

export interface UpdatePlanInput extends PlanFieldsInput {
  target: Plan
  /** With a new price: move current subscribers too, from their next renewal. */
  applyToExisting: boolean
}

export interface UpdatePlanResult {
  moved: number
  failed: number
}
