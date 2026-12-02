import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import { PlanFactory } from '#payments/database/factories/plan'
import type Plan from '#payments/models/plan'
import Subscription from '#payments/models/subscription'
import { UserFactory } from '#users/database/factories/user'
import { fakeStripe, signedEvent } from '#tests/helpers/stripe'

test.group('Billing', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  let stripe: ReturnType<typeof fakeStripe>
  group.each.setup(() => {
    stripe = fakeStripe()
    return () => stripe.restore()
  })

  /** A user already paying `plan`, as after a completed checkout. */
  async function subscribed(plan: Plan) {
    const user = await UserFactory.create()
    const customer = `cus_test_${crypto.randomUUID()}`
    const remote = stripe.subscribe(customer, 'active', plan.stripeProductId)
    const row = await Subscription.create({
      userUuid: user.uuid,
      providerCustomerId: customer,
      providerSubscriptionId: remote.id,
      planUuid: plan.uuid,
      status: 'active',
      cancelAtPeriodEnd: false,
    })
    return { user, row, remote }
  }

  test('the checkout opens in the app with a customer of their own', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const plan = await PlanFactory.create()

    const response = await client
      .post('/billing/checkout')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ planId: plan.uuid })

    assert.lengthOf(stripe.calls.customers, 1)
    assert.lengthOf(stripe.calls.sessions, 1)
    const [session] = stripe.calls.sessions
    assert.equal(session.ui_mode, 'elements')
    assert.equal(session.client_reference_id, user.uuid)
    assert.equal(session.line_items?.[0].price, plan.stripePriceId)
    assert.match(session.return_url!, /\/billing\/checkout\/\{CHECKOUT_SESSION_ID\}$/)
    const [id] = [...stripe.sessions.keys()]
    response.assertHeader('location', `/billing/checkout/${id}`)
    const row = await Subscription.findByOrFail('user_uuid', user.uuid)
    assert.isFalse(row.isActive)
  })

  test('the checkout page hands its secret to the payment form', async ({ client }) => {
    const user = await UserFactory.create()
    const plan = await PlanFactory.create()
    await client
      .post('/billing/checkout')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ planId: plan.uuid })
    const [session] = stripe.sessions.values()

    const response = await client.get(`/billing/checkout/${session.id}`).loginAs(user).withInertia()

    response.assertStatus(200)
    response.assertInertiaComponent('payments/checkout')
    response.assertInertiaPropsContains({
      plan: { id: plan.uuid },
      checkout: { clientSecret: session.client_secret },
    })
  })

  test("another user's checkout is not found", async ({ client }) => {
    const [owner, other] = await UserFactory.createMany(2)
    const plan = await PlanFactory.create()
    await client
      .post('/billing/checkout')
      .loginAs(owner)
      .withCsrfToken()
      .redirects(0)
      .json({ planId: plan.uuid })
    const [session] = stripe.sessions.values()

    const response = await client.get(`/billing/checkout/${session.id}`).loginAs(other)

    response.assertStatus(404)
  })

  test('a completed checkout sends the payer back subscribed', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const plan = await PlanFactory.create()
    await client
      .post('/billing/checkout')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ planId: plan.uuid })
    const [session] = stripe.sessions.values()
    const row = await Subscription.findByOrFail('user_uuid', user.uuid)
    session.status = 'complete'
    session.subscription = stripe.subscribe(
      row.providerCustomerId,
      'active',
      plan.stripeProductId
    ).id

    const response = await client.get(`/billing/checkout/${session.id}`).loginAs(user).redirects(0)

    response.assertHeader('location', '/billing?checkout=success')
    await row.refresh()
    assert.isTrue(row.isActive)
  })

  test('a customer deleted in Stripe is replaced instead of failing', async ({
    client,
    assert,
  }) => {
    const user = await UserFactory.create()
    const plan = await PlanFactory.create()
    const row = await Subscription.create({
      userUuid: user.uuid,
      providerCustomerId: 'cus_gone',
      providerSubscriptionId: 'sub_gone',
      status: 'canceled',
      cancelAtPeriodEnd: false,
    })
    stripe.deletedCustomers.add('cus_gone')

    const response = await client
      .post('/billing/checkout')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ planId: plan.uuid })

    response.assertStatus(302)
    assert.lengthOf(stripe.calls.customers, 1)
    await row.refresh()
    assert.notEqual(row.providerCustomerId, 'cus_gone')
    assert.isNull(row.providerSubscriptionId)
    assert.equal(row.status, 'none')
    assert.equal(stripe.calls.sessions[0].customer, row.providerCustomerId)
  })

  test('a completed checkout webhook activates the subscription', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const plan = await PlanFactory.create()
    await client
      .post('/billing/checkout')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ planId: plan.uuid })
    const row = await Subscription.findByOrFail('user_uuid', user.uuid)
    const remote = stripe.subscribe(row.providerCustomerId, 'active', plan.stripeProductId)

    const { payload, signature } = signedEvent('checkout.session.completed', {
      id: 'cs_test_done',
      object: 'checkout.session',
      mode: 'subscription',
      subscription: remote.id,
    })
    const response = await client
      .post('/api/webhooks/stripe')
      .header('stripe-signature', signature)
      .unsafeJson(payload)

    response.assertStatus(204)
    await row.refresh()
    assert.isTrue(row.isActive)
    assert.equal(row.planUuid, plan.uuid)
  })

  test('a plan missing from the Stripe account is published again before the checkout', async ({
    client,
    assert,
  }) => {
    const user = await UserFactory.create()
    const plan = await PlanFactory.create()
    stripe.missingObjects.add(plan.stripePriceId)
    stripe.missingObjects.add(plan.stripeProductId)

    await client
      .post('/billing/checkout')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ planId: plan.uuid })

    await plan.refresh()
    assert.lengthOf(stripe.calls.products, 1)
    assert.lengthOf(stripe.calls.prices, 1)
    assert.equal(stripe.calls.prices[0].unit_amount, plan.amountCents)
    assert.equal(stripe.calls.sessions[0].line_items?.[0].price, plan.stripePriceId)
    assert.isFalse(stripe.missingObjects.has(plan.stripePriceId))
  })

  test('the subscriber cancels at the end of the period, then resumes', async ({
    client,
    assert,
  }) => {
    const { user, row, remote } = await subscribed(await PlanFactory.create())

    await client
      .put('/billing/cancellation')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ cancelAtPeriodEnd: true })
    await row.refresh()
    assert.isTrue(row.cancelAtPeriodEnd)
    assert.isTrue(row.isActive)

    await client
      .put('/billing/cancellation')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ cancelAtPeriodEnd: false })
    await row.refresh()
    assert.isFalse(row.cancelAtPeriodEnd)
    assert.deepEqual(
      stripe.calls.subscriptionUpdates.map((update) => [
        update.id,
        update.params.cancel_at_period_end,
      ]),
      [
        [remote.id, true],
        [remote.id, false],
      ]
    )
  })

  test('the subscriber switches plan, invoiced at once', async ({ client, assert }) => {
    const [current, next] = await PlanFactory.createMany(2)
    stripe.priceProducts.set(next.stripePriceId, next.stripeProductId)
    const { user, row } = await subscribed(current)

    const response = await client
      .put('/billing/plan')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ planId: next.uuid })

    response.assertHeader('location', '/billing')
    const [update] = stripe.calls.subscriptionUpdates
    assert.equal(update.params.items?.[0].price, next.stripePriceId)
    assert.equal(update.params.proration_behavior, 'always_invoice')
    assert.equal(update.params.payment_behavior, 'error_if_incomplete')
    await row.refresh()
    assert.equal(row.planUuid, next.uuid)
  })

  test('switching plan needs a running subscription', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const plan = await PlanFactory.create()

    const response = await client
      .put('/billing/plan')
      .loginAs(user)
      .withCsrfToken()
      .json({ planId: plan.uuid })

    response.assertStatus(404)
    assert.lengthOf(stripe.calls.subscriptionUpdates, 0)
  })

  test('a confirmed card becomes the default of the customer and the subscription', async ({
    client,
    assert,
  }) => {
    const { user, row, remote } = await subscribed(await PlanFactory.create())
    const page = await client.get('/billing/payment-method').loginAs(user).withInertia()
    page.assertInertiaComponent('payments/payment_method')
    const [intent] = stripe.setupIntents.values()
    intent.status = 'succeeded'
    intent.payment_method = 'pm_test_new'

    const response = await client
      .get(`/billing/payment-method?setup_intent=${intent.id}`)
      .loginAs(user)
      .redirects(0)

    response.assertHeader('location', '/billing')
    assert.deepEqual(stripe.calls.customerUpdates, [
      {
        id: row.providerCustomerId,
        params: { invoice_settings: { default_payment_method: 'pm_test_new' } },
      },
    ])
    assert.equal(stripe.subscriptions.get(remote.id)!.default_payment_method, 'pm_test_new')
  })

  test("another customer's card setup is not applied", async ({ client, assert }) => {
    const plan = await PlanFactory.create()
    const owner = await subscribed(plan)
    const other = await subscribed(plan)
    await client.get('/billing/payment-method').loginAs(owner.user)
    const [intent] = stripe.setupIntents.values()
    intent.status = 'succeeded'
    intent.payment_method = 'pm_test_theirs'

    await client.get(`/billing/payment-method?setup_intent=${intent.id}`).loginAs(other.user)

    assert.lengthOf(stripe.calls.customerUpdates, 0)
  })

  test('the billing page lists the invoices', async ({ client }) => {
    const { user, row } = await subscribed(await PlanFactory.create())
    stripe.invoices.push({
      id: 'in_test_1',
      customer: row.providerCustomerId,
      number: 'EAG-0001',
      created: Math.floor(Date.now() / 1000),
      total: 900,
      currency: 'eur',
      status: 'paid',
      hosted_invoice_url: 'https://invoice.stripe.test/1',
      invoice_pdf: 'https://invoice.stripe.test/1.pdf',
    })

    const response = await client.get('/billing').loginAs(user).withInertia()

    response.assertInertiaPropsContains({
      invoices: [{ id: 'in_test_1', number: 'EAG-0001', amountCents: 900, status: 'paid' }],
    })
  })

  test('a webhook with a bad signature is refused', async ({ client }) => {
    const response = await client
      .post('/api/webhooks/stripe')
      .header('stripe-signature', 't=1,v1=bad')
      .json({ type: 'checkout.session.completed' })

    response.assertStatus(400)
  })
})
