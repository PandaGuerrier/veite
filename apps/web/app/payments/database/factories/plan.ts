import Factory from '@adonisjs/lucid/factories'

import Plan from '#payments/models/plan'

export const PlanFactory = Factory.define(Plan, ({ faker }) => {
  const id = faker.string.alphanumeric(10)
  return {
    name: 'Pro',
    description: null,
    features: ['Questionnaires illimités'],
    amountCents: 900,
    currency: 'eur',
    interval: 'month' as const,
    includesAi: true,
    isActive: true,
    position: 1,
    stripeProductId: `prod_${id}`,
    stripePriceId: `price_${id}`,
  }
}).build()
