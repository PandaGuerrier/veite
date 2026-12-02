import app from '@adonisjs/core/services/app'
import Stripe from 'stripe'

import StripeClient from '#payments/services/stripe_client'
import env from '#start/env'

/**
 * Swaps the Stripe client for an in-memory double covering what the subscription flow
 * calls. Webhook signatures still go through the real verifier. Returns the double and
 * the restore function for a Japa teardown.
 */
export function fakeStripe() {
  let seq = 0
  const subscriptions = new Map<string, Record<string, any>>()
  const sessions = new Map<string, Record<string, any>>()
  // Customers deleted in Stripe since Eaglet stored them.
  const deletedCustomers = new Set<string>()
  // Products and prices that exist in another account or mode only.
  const missingObjects = new Set<string>()
  const assertExists = (id: string, param: string) => {
    if (missingObjects.has(id)) {
      throw new Stripe.errors.StripeInvalidRequestError({
        type: 'invalid_request_error',
        code: 'resource_missing',
        param,
        message: `No such object: '${id}'`,
      })
    }
  }
  // The product each price belongs to, for a subscription moved to another price.
  const priceProducts = new Map<string, string>()
  const setupIntents = new Map<string, Record<string, any>>()
  const invoices: Record<string, any>[] = []
  const assertCustomer = (customer: unknown) => {
    if (typeof customer === 'string' && deletedCustomers.has(customer)) {
      throw new Stripe.errors.StripeInvalidRequestError({
        type: 'invalid_request_error',
        code: 'resource_missing',
        param: 'customer',
        message: `No such customer: '${customer}'`,
      })
    }
  }
  const calls = {
    customers: [] as Stripe.CustomerCreateParams[],
    sessions: [] as Stripe.Checkout.SessionCreateParams[],
    products: [] as Stripe.ProductCreateParams[],
    prices: [] as Stripe.PriceCreateParams[],
    subscriptionUpdates: [] as { id: string; params: Stripe.SubscriptionUpdateParams }[],
    customerUpdates: [] as { id: string; params: Stripe.CustomerUpdateParams }[],
    invoicePayments: [] as string[],
  }

  const fake = {
    webhooks: Stripe.webhooks,
    customers: {
      create: async (params: Stripe.CustomerCreateParams) => {
        calls.customers.push(params)
        return { id: `cus_test_${++seq}` }
      },
      update: async (id: string, params: Stripe.CustomerUpdateParams) => {
        calls.customerUpdates.push({ id, params })
        return { id }
      },
    },
    setupIntents: {
      create: async (params: Stripe.SetupIntentCreateParams) => {
        assertCustomer(params.customer)
        const id = `seti_test_${++seq}`
        const intent = {
          id,
          object: 'setup_intent',
          customer: params.customer,
          status: 'requires_payment_method',
          client_secret: `${id}_secret_test`,
          payment_method: null as string | null,
        }
        setupIntents.set(id, intent)
        return intent
      },
      retrieve: async (id: string) => setupIntents.get(id),
    },
    invoices: {
      list: async ({ customer }: { customer: string }) => ({
        data: invoices.filter((invoice) => invoice.customer === customer),
      }),
      pay: async (id: string) => {
        calls.invoicePayments.push(id)
        return { id, status: 'paid' }
      },
    },
    checkout: {
      sessions: {
        create: async (params: Stripe.Checkout.SessionCreateParams) => {
          assertCustomer(params.customer)
          calls.sessions.push(params)
          const id = `cs_test_${++seq}`
          const session = {
            id,
            object: 'checkout.session',
            mode: params.mode,
            status: 'open',
            customer: params.customer,
            client_reference_id: params.client_reference_id,
            client_secret: `${id}_secret_test`,
            metadata: params.metadata ?? {},
            subscription: null as string | null,
          }
          sessions.set(id, session)
          return session
        },
        retrieve: async (id: string) => {
          const session = sessions.get(id)
          if (!session) {
            throw new Stripe.errors.StripeInvalidRequestError({
              type: 'invalid_request_error',
              code: 'resource_missing',
              param: 'session',
              message: `No such checkout.session: '${id}'`,
            })
          }
          return session
        },
      },
    },
    products: {
      create: async (params: Stripe.ProductCreateParams) => {
        calls.products.push(params)
        return { id: `prod_test_${++seq}` }
      },
      update: async (id: string) => ({ id }),
      retrieve: async (id: string) => {
        assertExists(id, 'id')
        return { id }
      },
    },
    prices: {
      create: async (params: Stripe.PriceCreateParams) => {
        calls.prices.push(params)
        return { id: `price_test_${++seq}` }
      },
      update: async (id: string) => ({ id }),
      retrieve: async (id: string) => {
        assertExists(id, 'price')
        return { id, active: true }
      },
    },
    subscriptions: {
      retrieve: async (id: string) => subscriptions.get(id),
      update: async (id: string, params: Stripe.SubscriptionUpdateParams) => {
        calls.subscriptionUpdates.push({ id, params })
        const subscription = subscriptions.get(id)!
        if (params.cancel_at_period_end !== undefined) {
          subscription.cancel_at_period_end = params.cancel_at_period_end
        }
        const price = params.items?.[0]?.price
        if (price) {
          subscription.items.data[0].price = {
            id: price,
            product: priceProducts.get(price) ?? 'prod_unknown',
          }
        }
        if (typeof params.default_payment_method === 'string') {
          subscription.default_payment_method = params.default_payment_method
        }
        return subscription
      },
      list: async ({ customer }: { customer: string }) => ({
        data: [...subscriptions.values()]
          .filter((row) => row.customer === customer)
          .sort((a, b) => b.created - a.created),
      }),
    },
  }

  app.container.swap(StripeClient, () => fake as unknown as StripeClient)

  /** Stripe created a subscription for `customer`, as a completed checkout would. */
  const subscribe = (
    customer: string,
    status: Stripe.Subscription.Status = 'active',
    product = 'prod_unknown'
  ) => {
    const id = `sub_test_${++seq}`
    const subscription = {
      id,
      object: 'subscription',
      customer,
      status,
      created: Math.floor(Date.now() / 1000) + seq,
      cancel_at: null,
      cancel_at_period_end: false,
      items: {
        data: [
          {
            id: `si_test_${seq}`,
            price: { id: `price_of_${product}`, product },
            current_period_end: Math.floor(Date.now() / 1000) + 30 * 86_400,
          },
        ],
      },
    }
    subscriptions.set(id, subscription)
    return subscription
  }

  return {
    calls,
    subscriptions,
    sessions,
    deletedCustomers,
    missingObjects,
    priceProducts,
    setupIntents,
    invoices,
    subscribe,
    restore: () => app.container.restore(StripeClient),
  }
}

/** A webhook request body and its valid `stripe-signature` header. */
export function signedEvent(type: string, object: Record<string, unknown>) {
  const payload = JSON.stringify({
    id: `evt_test_${crypto.randomUUID()}`,
    object: 'event',
    type,
    data: { object },
  })
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload,
    secret: env.get('STRIPE_WEBHOOK_SECRET'),
  })
  return { payload, signature }
}
