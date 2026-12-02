import { inject } from '@adonisjs/core'
import logger from '@adonisjs/core/services/logger'
import { DateTime } from 'luxon'
import type Stripe from 'stripe'

import Plan from '#payments/models/plan'
import Subscription from '#payments/models/subscription'
import PlanService from '#payments/services/plan_service'
import StripeClient, { isMissingAtStripe } from '#payments/services/stripe_client'
import type {
  ChangePlanInput,
  InvoiceSummary,
  PaymentMethodSummary,
  PaymentMethodUpdate,
  ResumedCheckout,
  SetCancellationInput,
  StartCheckoutInput,
  StartedSetup,
} from '#payments/types/subscription_service'
import env from '#start/env'
import type User from '#users/models/user'

@inject()
export default class SubscriptionService {
  constructor(
    protected stripe: StripeClient,
    protected planService: PlanService
  ) {}

  async for(user: User): Promise<Subscription | null> {
    return Subscription.findBy('user_uuid', user.uuid)
  }

  async hasActive(user: User): Promise<boolean> {
    const subscription = await this.for(user)
    return Boolean(subscription?.isActive)
  }

  /**
   * An active subscription to a plan that includes the AI. A plan Moviess doesn't know
   * (created by hand in Stripe) counts as including it, rather than locking out a payer.
   */
  async hasAi(user: User): Promise<boolean> {
    const subscription = await this.for(user)
    if (!subscription?.isActive) return false
    if (!subscription.planUuid) return true
    const plan = await Plan.find(subscription.planUuid)
    return plan?.includesAi ?? true
  }

  /** A checkout behind our own Payment Element; returns its id, for the checkout page. */
  async startCheckout({ user, plan, returnUrl }: StartCheckoutInput): Promise<string> {
    const price = await this.planService.priceIdFor(plan)
    const session = await this.withCustomer(user, (customer) =>
      this.stripe.checkout.sessions.create({
        mode: 'subscription',
        ui_mode: 'elements',
        customer,
        client_reference_id: user.uuid,
        line_items: [{ price, quantity: 1 }],
        allow_promotion_codes: true,
        metadata: { plan_uuid: plan.uuid },
        subscription_data: { metadata: { user_uuid: user.uuid, plan_uuid: plan.uuid } },
        return_url: returnUrl,
      })
    )
    return session.id
  }

  /**
   * The user's checkout as Stripe sees it: the payer may land back before the webhook did.
   * Null when it isn't theirs.
   */
  async resumeCheckout(user: User, sessionId: string): Promise<ResumedCheckout | null> {
    const session = await this.stripe.checkout.sessions.retrieve(sessionId).catch((error) => {
      if (isMissingAtStripe(error)) return null
      throw error
    })
    if (!session || session.client_reference_id !== user.uuid) return null

    if (session.status === 'complete') {
      const remote = session.subscription
      if (remote) await this.attach(typeof remote === 'string' ? remote : remote.id)
      return { status: 'complete' }
    }
    if (session.status === 'expired' || !session.client_secret) return { status: 'expired' }

    return {
      status: 'open',
      planUuid: session.metadata?.plan_uuid ?? null,
      clientSecret: session.client_secret,
      publishableKey: env.get('STRIPE_PUBLISHABLE_KEY'),
    }
  }

  /** Stops (or resumes) the renewal; access lasts until the end of the paid period. */
  async setCancellation({ target, cancelAtPeriodEnd }: SetCancellationInput): Promise<void> {
    if (!target.providerSubscriptionId) return
    const remote = await this.stripe.subscriptions.update(target.providerSubscriptionId, {
      cancel_at_period_end: cancelAtPeriodEnd,
    })
    await this.sync(remote)
  }

  /**
   * Moves the subscription to another plan now. The prorated difference is invoiced at once;
   * a charge the card refuses leaves the subscription untouched rather than half-switched.
   */
  async changePlan({ target, plan }: ChangePlanInput): Promise<void> {
    if (!target.providerSubscriptionId) return
    const price = await this.planService.priceIdFor(plan)
    const current = await this.stripe.subscriptions.retrieve(target.providerSubscriptionId)
    const remote = await this.stripe.subscriptions.update(current.id, {
      items: [{ id: current.items.data[0].id, price }],
      proration_behavior: 'always_invoice',
      payment_behavior: 'error_if_incomplete',
      metadata: { ...current.metadata, plan_uuid: plan.uuid },
    })
    await this.sync(remote)
  }

  async paymentMethodOf(subscription: Subscription): Promise<PaymentMethodSummary | null> {
    if (!subscription.providerSubscriptionId) return null
    const remote = await this.stripe.subscriptions
      .retrieve(subscription.providerSubscriptionId, { expand: ['default_payment_method'] })
      .catch((error) => {
        if (isMissingAtStripe(error)) return null
        throw error
      })
    const method = remote?.default_payment_method
    if (!method || typeof method === 'string') return null

    const card = method.card
    return {
      type: method.type,
      brand: card?.brand ?? null,
      last4: card?.last4 ?? method.sepa_debit?.last4 ?? null,
      expiry: card ? `${String(card.exp_month).padStart(2, '0')}/${card.exp_year % 100}` : null,
    }
  }

  /** The customer's latest invoices, newest first. */
  async invoicesOf(subscription: Subscription): Promise<InvoiceSummary[]> {
    const invoices = await this.stripe.invoices
      .list({ customer: subscription.providerCustomerId, limit: 12 })
      .catch((error) => {
        if (isMissingAtStripe(error, 'customer')) return null
        throw error
      })

    return (invoices?.data ?? [])
      .filter((invoice) => invoice.status !== 'draft')
      .map((invoice) => ({
        id: invoice.id!,
        number: invoice.number,
        createdAt: DateTime.fromSeconds(invoice.created).toISO()!,
        amountCents: invoice.total,
        currency: invoice.currency,
        status: invoice.status,
        url: invoice.hosted_invoice_url ?? null,
        pdfUrl: invoice.invoice_pdf ?? null,
      }))
  }

  /** A SetupIntent for the in-app form that replaces the card. */
  async startPaymentMethodUpdate(user: User): Promise<StartedSetup> {
    const intent = await this.withCustomer(user, (customer) =>
      this.stripe.setupIntents.create({
        customer,
        usage: 'off_session',
        automatic_payment_methods: { enabled: true },
        metadata: { user_uuid: user.uuid },
      })
    )
    return {
      clientSecret: intent.client_secret!,
      publishableKey: env.get('STRIPE_PUBLISHABLE_KEY'),
    }
  }

  /**
   * The form confirmed its SetupIntent: the new method becomes the default of the customer and
   * of the subscription, and a renewal that failed is retried on it. Null when it isn't theirs.
   */
  async settlePaymentMethodUpdate(
    user: User,
    setupIntentId: string
  ): Promise<PaymentMethodUpdate | null> {
    const row = await this.for(user)
    const intent = await this.stripe.setupIntents.retrieve(setupIntentId).catch((error) => {
      if (isMissingAtStripe(error)) return null
      throw error
    })
    const customer = typeof intent?.customer === 'string' ? intent.customer : intent?.customer?.id
    if (!row || !intent || customer !== row.providerCustomerId) return null
    if (intent.status !== 'succeeded' || !intent.payment_method) return 'failed'

    const method =
      typeof intent.payment_method === 'string' ? intent.payment_method : intent.payment_method.id
    await this.stripe.customers.update(row.providerCustomerId, {
      invoice_settings: { default_payment_method: method },
    })
    if (!row.providerSubscriptionId) return 'updated'

    let remote = await this.stripe.subscriptions.update(row.providerSubscriptionId, {
      default_payment_method: method,
    })
    const unpaid = remote.latest_invoice
    if ((remote.status === 'past_due' || remote.status === 'unpaid') && unpaid) {
      const paid = await this.stripe.invoices
        .pay(typeof unpaid === 'string' ? unpaid : unpaid.id!, { payment_method: method })
        .then(
          () => true,
          (error) => {
            logger.warn({ err: error }, 'The retried invoice failed on the new payment method')
            return false
          }
        )
      if (paid) remote = await this.stripe.subscriptions.retrieve(remote.id)
    }
    await this.sync(remote)
    return 'updated'
  }

  /**
   * The payer came back from the checkout: asks Stripe right away rather than waiting
   * for the webhook, so the paid features are there on the next page.
   */
  async refresh(user: User): Promise<void> {
    const subscription = await this.for(user)
    if (!subscription) return

    const remotes = await this.stripe.subscriptions
      .list({ customer: subscription.providerCustomerId, status: 'all', limit: 1 })
      .catch((error) => {
        // Gone from Stripe: the next checkout gives the user a new customer.
        if (isMissingAtStripe(error, 'customer')) return null
        throw error
      })
    if (remotes?.data[0]) await this.sync(remotes.data[0])
  }

  /** The checkout completed: mirrors the Stripe subscription it created. */
  async attach(providerSubscriptionId: string): Promise<void> {
    await this.sync(await this.stripe.subscriptions.retrieve(providerSubscriptionId))
  }

  /**
   * Mirrors a Stripe subscription on its customer's row. Stripe may deliver events twice
   * or out of order: an older subscription never overwrites a newer one's state.
   */
  async sync(remote: Stripe.Subscription): Promise<void> {
    const customerId = typeof remote.customer === 'string' ? remote.customer : remote.customer.id
    const row = await Subscription.findBy('provider_customer_id', customerId)
    if (!row) return

    if (row.providerSubscriptionId && row.providerSubscriptionId !== remote.id) {
      const current = await this.stripe.subscriptions
        .retrieve(row.providerSubscriptionId)
        .catch(() => null)
      if (current && current.created > remote.created) return
    }

    const item = remote.items.data[0]
    const periodEnd = item?.current_period_end
    const product = item?.price.product
    const plan = product
      ? await Plan.findBy('stripe_product_id', typeof product === 'string' ? product : product.id)
      : null
    row.merge({
      providerSubscriptionId: remote.id,
      planUuid: plan?.uuid ?? null,
      status: remote.status,
      currentPeriodEnd: periodEnd ? DateTime.fromSeconds(periodEnd) : null,
      cancelAtPeriodEnd: remote.cancel_at_period_end || remote.cancel_at !== null,
    })
    await row.save()
  }

  /**
   * Runs a Stripe call for the user's customer. One deleted in Stripe (by hand, or after a
   * switch of account or mode) is replaced rather than failing the payer.
   */
  private async withCustomer<T>(user: User, call: (customerId: string) => Promise<T>): Promise<T> {
    const row = await this.customerFor(user)
    try {
      return await call(row.providerCustomerId)
    } catch (error) {
      if (!isMissingAtStripe(error, 'customer')) throw error
      const replaced = await this.replaceCustomer(user, row)
      return call(replaced.providerCustomerId)
    }
  }

  /** The user's row, with a Stripe customer created on first use. */
  private async customerFor(user: User): Promise<Subscription> {
    const known = await this.for(user)
    if (known) return known

    const customer = await this.createCustomer(user, `customer-${user.uuid}`)
    return Subscription.updateOrCreate(
      { userUuid: user.uuid },
      { providerCustomerId: customer.id, status: 'none', cancelAtPeriodEnd: false }
    )
  }

  // Its subscriptions went with it: the row starts over. The key differs from the first
  // creation's, which Stripe would otherwise answer with the deleted customer for 24 hours.
  private async replaceCustomer(user: User, row: Subscription): Promise<Subscription> {
    const customer = await this.createCustomer(
      user,
      `customer-${user.uuid}-after-${row.providerCustomerId}`
    )
    row.merge({
      providerCustomerId: customer.id,
      providerSubscriptionId: null,
      planUuid: null,
      status: 'none',
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
    })
    return row.save()
  }

  private createCustomer(user: User, idempotencyKey: string) {
    return this.stripe.customers.create(
      {
        email: user.email,
        name: user.fullName ?? undefined,
        metadata: { user_uuid: user.uuid },
      },
      { idempotencyKey }
    )
  }
}
