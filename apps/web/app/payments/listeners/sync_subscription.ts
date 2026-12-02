import { inject } from '@adonisjs/core'

import StripeWebhookListener, {
  type StripeEventOf,
} from '#payments/contracts/stripe_webhook_listener'
import SubscriptionService from '#payments/services/subscription_service'

type Types =
  | 'customer.subscription.created'
  | 'customer.subscription.updated'
  | 'customer.subscription.deleted'

@inject()
export default class SyncSubscription extends StripeWebhookListener<Types> {
  readonly types = [
    'customer.subscription.created',
    'customer.subscription.updated',
    'customer.subscription.deleted',
  ] as const

  constructor(protected subscriptionService: SubscriptionService) {
    super()
  }

  protected async process({ data: { object: subscription } }: StripeEventOf<Types>) {
    await this.subscriptionService.sync(subscription)
  }
}
