import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import emitter from '@adonisjs/core/services/emitter'

import StripeEventReceived from '#payments/events/stripe_event_received'
import StripeClient from '#payments/services/stripe_client'
import env from '#start/env'

@inject()
export default class StripeWebhooksController {
  constructor(protected stripe: StripeClient) {}

  public async handle({ logger, request, response }: HttpContext) {
    let event
    try {
      // The signature covers the exact bytes Stripe sent, not the parsed body.
      event = this.stripe.webhooks.constructEvent(
        request.raw() ?? '',
        request.header('stripe-signature') ?? '',
        env.get('STRIPE_WEBHOOK_SECRET')
      )
    } catch (error) {
      logger.warn({ err: error }, 'Rejected a Stripe webhook with an invalid signature')
      return response.badRequest({ message: 'Invalid signature' })
    }

    // Awaited: a listener that throws answers 500, so Stripe delivers the event again.
    await emitter.emit(StripeEventReceived, new StripeEventReceived(event))

    return response.noContent()
  }
}
