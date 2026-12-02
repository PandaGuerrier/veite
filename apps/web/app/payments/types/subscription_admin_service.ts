export const SUBSCRIPTION_FILTERS = ['all', 'active', 'canceling', 'past_due', 'canceled'] as const
export type SubscriptionFilter = (typeof SUBSCRIPTION_FILTERS)[number]

export interface ListSubscriptionsInput {
  q?: string
  filter: SubscriptionFilter
  page: number
  perPage: number
}
