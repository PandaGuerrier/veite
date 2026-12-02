import { BaseEvent } from '@adonisjs/core/events'
import type Stripe from 'stripe'

// A verified Stripe webhook: each `StripeWebhookListener` picks the types it handles.
export default class StripeEventReceived extends BaseEvent {
  constructor(public event: Stripe.Event) {
    super()
  }
}
