import Stripe from 'stripe'

import env from '#start/env'

// A class rather than a module instance, so services get it through `@inject()` and tests
// swap it with `app.container.swap(StripeClient, ...)`.
export default class StripeClient extends Stripe {
  constructor() {
    super(env.get('STRIPE_SECRET_KEY'))
  }
}

/** Stripe answered that the object (or the one named by `param`) doesn't exist in this account. */
export function isMissingAtStripe(error: unknown, param?: string): boolean {
  if (!(error instanceof Stripe.errors.StripeInvalidRequestError)) return false
  return error.code === 'resource_missing' && (!param || error.param === param)
}
