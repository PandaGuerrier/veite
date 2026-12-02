import type Stripe from 'stripe'

import type StripeEventReceived from '#payments/events/stripe_event_received'

export type StripeEventOf<Type extends Stripe.Event['type']> = Extract<Stripe.Event, { type: Type }>

/**
 * Contract of the listeners reacting to Stripe webhooks: declare the event `types` handled
 * and implement `process`; anything else is ignored. Stripe retries and may deliver twice or
 * out of order, so `process` must be idempotent.
 */
export default abstract class StripeWebhookListener<Type extends Stripe.Event['type']> {
  abstract readonly types: readonly Type[]

  protected abstract process(event: StripeEventOf<Type>): Promise<void>

  async handle({ event }: StripeEventReceived): Promise<void> {
    if (this.handles(event)) await this.process(event)
  }

  private handles(event: Stripe.Event): event is StripeEventOf<Type> {
    return (this.types as readonly string[]).includes(event.type)
  }
}
