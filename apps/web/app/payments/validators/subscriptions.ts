import vine from '@vinejs/vine'

import { baseSearchValidator } from '#common/validators/search'
import { PLAN_INTERVALS } from '#payments/types/plan'
import { SUBSCRIPTION_FILTERS } from '#payments/types/subscription_admin_service'

export const listSubscriptionsValidator = vine.create({
  ...baseSearchValidator.getProperties(),
  filter: vine.enum(SUBSCRIPTION_FILTERS).optional(),
})

export const planValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(100),
  description: vine.string().trim().maxLength(500).optional().nullable(),
  features: vine.array(vine.string().trim().minLength(1).maxLength(200)).maxLength(12),
  // In cents; Stripe's own minimum for a euro charge is 50.
  amountCents: vine.number().withoutDecimals().min(50).max(1_000_000),
  interval: vine.enum(PLAN_INTERVALS),
  includesAi: vine.boolean().optional(),
  isActive: vine.boolean().optional(),
  applyToExisting: vine.boolean().optional(),
})

export const checkoutValidator = vine.create({
  planId: vine.string().uuid(),
})

export const cancellationValidator = vine.create({
  cancelAtPeriodEnd: vine.boolean(),
})
