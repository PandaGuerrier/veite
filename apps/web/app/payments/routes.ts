import router from '@adonisjs/core/services/router'

import { controllers } from '#generated/controllers'
import { middleware } from '#start/kernel'

const { Billing, Checkouts, PaymentMethods, Plans, StripeWebhooks, SubscriptionsAdmin } =
  controllers.payments

// Under /api so CSRF skips it: Stripe authenticates with the signature header instead.
router.post('/api/webhooks/stripe', [StripeWebhooks, 'handle']).as('webhooks.stripe')

router
  .group(() => {
    router.get('/', [SubscriptionsAdmin, 'index']).as('index')
    router.post('/plans', [Plans, 'store']).as('plans.store')
    router
      .put('/plans/:id', [Plans, 'update'])
      .where('id', router.matchers.uuid())
      .as('plans.update')
    router
      .delete('/plans/:id', [Plans, 'destroy'])
      .where('id', router.matchers.uuid())
      .as('plans.destroy')
    router
      .put('/:id/cancellation', [SubscriptionsAdmin, 'updateCancellation'])
      .where('id', router.matchers.uuid())
      .as('cancellation.update')
  })
  .prefix('/admin/subscriptions')
  .as('admin.subscriptions')
  .use(middleware.auth())

router
  .group(() => {
    router.get('/', [Billing, 'show']).as('show')
    router.post('/checkout', [Billing, 'checkout']).as('checkout')
    router
      .get('/checkout/:id', [Checkouts, 'show'])
      .where('id', /^cs_\w+$/)
      .as('checkout.show')
    router.put('/cancellation', [Billing, 'updateCancellation']).as('cancellation.update')
    router.put('/plan', [Billing, 'updatePlan']).as('plan.update')
    router.get('/payment-method', [PaymentMethods, 'edit']).as('payment_method.edit')
  })
  .prefix('/billing')
  .as('billing')
  .use(middleware.auth())
