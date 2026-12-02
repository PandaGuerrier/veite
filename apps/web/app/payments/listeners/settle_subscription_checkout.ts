import { inject } from '@adonisjs/core'

import StripeWebhookListener, {
  type StripeEventOf,
} from '#payments/contracts/stripe_webhook_listener'
import SubscriptionService from '#payments/services/subscription_service'

type Types = 'checkout.session.completed'

@inject()
export default class SettleSubscriptionCheckout extends StripeWebhookListener<Types> {
  readonly types = ['checkout.session.completed'] as const

  constructor(protected subscriptionService: SubscriptionService) {
    super()
  }

  protected async process({ data: { object: session } }: StripeEventOf<Types>) {
    if (session.mode !== 'subscription' || !session.subscription) return

    const remote = session.subscription
    await this.subscriptionService.attach(typeof remote === 'string' ? remote : remote.id)
  }
}
