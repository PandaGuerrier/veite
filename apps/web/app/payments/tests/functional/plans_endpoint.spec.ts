import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import { PlanFactory } from '#payments/database/factories/plan'
import Plan from '#payments/models/plan'
import { PERMISSIONS } from '#users/enums/permission'
import { UserFactory } from '#users/database/factories/user'
import { assertForbiddenRedirect } from '#tests/helpers/http'
import { withPermissions } from '#tests/helpers/rbac'
import { fakeStripe } from '#tests/helpers/stripe'

const PLAN = {
  name: 'Équipe',
  description: 'Pour les équipes',
  features: ['5 membres'],
  amountCents: 2900,
  interval: 'month',
  includesAi: true,
  isActive: true,
}

test.group('Plans admin', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  let stripe: ReturnType<typeof fakeStripe>
  group.each.setup(() => {
    stripe = fakeStripe()
    return () => stripe.restore()
  })

  const admin = async () => {
    const user = await UserFactory.create()
    await withPermissions(user, 'Billing admin', [PERMISSIONS.subscriptionsManage])
    return user
  }

  test('creating a plan creates its Stripe product and price', async ({ client, assert }) => {
    await client
      .post('/admin/subscriptions/plans')
      .loginAs(await admin())
      .withCsrfToken()
      .redirects(0)
      .json(PLAN)

    const plan = await Plan.findByOrFail('name', 'Équipe')
    assert.equal(plan.stripeProductId, 'prod_test_1')
    assert.equal(plan.stripePriceId, 'price_test_2')
    assert.equal(stripe.calls.prices[0].unit_amount, 2900)
  })

  test('a new price creates a new Stripe price; the same price does not', async ({
    client,
    assert,
  }) => {
    const plan = await PlanFactory.create()
    const user = await admin()
    const put = (amountCents: number) =>
      client
        .put(`/admin/subscriptions/plans/${plan.uuid}`)
        .loginAs(user)
        .withCsrfToken()
        .redirects(0)
        .json({ ...PLAN, amountCents })

    await put(plan.amountCents)
    assert.lengthOf(stripe.calls.prices, 0)

    await put(1900)
    await plan.refresh()
    assert.lengthOf(stripe.calls.prices, 1)
    assert.equal(plan.amountCents, 1900)
    assert.equal(plan.stripePriceId, 'price_test_1')
  })

  test('a regular account cannot manage plans', async ({ client }) => {
    const response = await client
      .post('/admin/subscriptions/plans')
      .loginAs(await UserFactory.create())
      .withCsrfToken()
      .redirects(0)
      .json(PLAN)

    assertForbiddenRedirect(response)
  })
})
