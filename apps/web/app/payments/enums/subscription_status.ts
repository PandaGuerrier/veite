import type Stripe from 'stripe'

/** Stripe's subscription statuses, plus `none` for a customer who never subscribed. */
export type SubscriptionStatus = Stripe.Subscription.Status | 'none'

/** Statuses that unlock the paid features. */
export const ACTIVE_SUBSCRIPTION_STATUSES: SubscriptionStatus[] = ['active', 'trialing']
