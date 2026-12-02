import emitter from '@adonisjs/core/services/emitter'

import StripeEventReceived from '#payments/events/stripe_event_received'

// One listener per kind of Stripe webhook; each ignores the types it doesn't declare.
const SettleSubscriptionCheckout = () => import('#payments/listeners/settle_subscription_checkout')
const SyncSubscription = () => import('#payments/listeners/sync_subscription')

emitter.on(StripeEventReceived, [SettleSubscriptionCheckout])
emitter.on(StripeEventReceived, [SyncSubscription])
