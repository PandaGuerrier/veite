import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { urlFor } from '@adonisjs/core/services/url_builder'

import { appUrl } from '#config/app'
import PlanService from '#payments/services/plan_service'
import SubscriptionService from '#payments/services/subscription_service'
import PlanTransformer from '#payments/transformers/plan_transformer'
import SubscriptionTransformer from '#payments/transformers/subscription_transformer'
import { PERMISSIONS } from '#users/enums/permission'
import { cancellationValidator, checkoutValidator } from '#payments/validators/subscriptions'

@inject()
export default class BillingController {
  constructor(
    protected subscriptionService: SubscriptionService,
    protected planService: PlanService
  ) {}

  public async show({ auth, inertia, request }: HttpContext) {
    const user = auth.use('web').user!

    // Back from the checkout: Stripe's webhook may not have arrived yet.
    if (request.input('checkout') === 'success') await this.subscriptionService.refresh(user)

    const [subscription, plans] = await Promise.all([
      this.subscriptionService.for(user),
      this.planService.listActive(),
    ])

    // Only someone who subscribed once has a card and invoices at Stripe.
    const [paymentMethod, invoices] =
      subscription && subscription.status !== 'none'
        ? await Promise.all([
            this.subscriptionService.paymentMethodOf(subscription),
            this.subscriptionService.invoicesOf(subscription),
          ])
        : [null, []]

    return inertia.render('payments/billing', {
      subscription: subscription
        ? SubscriptionTransformer.transform(subscription).useVariant('forBilling')
        : null,
      plans: PlanTransformer.transform(plans).useVariant('forBilling'),
      paymentMethod,
      invoices,
      checkout: (request.input('checkout') as string | undefined) ?? null,
      includedByRole: await user.hasPermission(PERMISSIONS.aiGenerateFree),
    })
  }

  public async checkout({ auth, request, response }: HttpContext) {
    const user = auth.use('web').user!
    const back = urlFor('billing.show', {}, { prefixUrl: appUrl })
    const { planId } = await request.validateUsing(checkoutValidator)
    const plan = await this.planService.findOrFail(planId)
    if (!plan.isActive) return response.notFound()

    const id = await this.subscriptionService.startCheckout({
      user,
      plan,
      returnUrl: `${back}/checkout/{CHECKOUT_SESSION_ID}`,
    })

    return response.redirect().toRoute('billing.checkout.show', { id })
  }

  public async updateCancellation({ auth, i18n, logger, request, response, session }: HttpContext) {
    const subscription = await this.subscriptionService.for(auth.use('web').user!)
    if (!subscription?.providerSubscriptionId) return response.notFound()
    const { cancelAtPeriodEnd } = await request.validateUsing(cancellationValidator)

    try {
      await this.subscriptionService.setCancellation({ target: subscription, cancelAtPeriodEnd })
      session.flash(
        'success',
        i18n.t(cancelAtPeriodEnd ? 'payments.billing.canceled' : 'payments.billing.resumed')
      )
    } catch (error) {
      logger.error({ err: error }, 'Could not update the cancellation')
      session.flash('error', i18n.t('payments.billing.stripe_failed'))
    }

    return response.redirect().toRoute('billing.show')
  }

  public async updatePlan({ auth, i18n, logger, request, response, session }: HttpContext) {
    const subscription = await this.subscriptionService.for(auth.use('web').user!)
    if (!subscription?.isActive || !subscription.providerSubscriptionId) {
      return response.notFound()
    }
    const { planId } = await request.validateUsing(checkoutValidator)
    const plan = await this.planService.findOrFail(planId)
    if (!plan.isActive) return response.notFound()

    try {
      await this.subscriptionService.changePlan({ target: subscription, plan })
      session.flash('success', i18n.t('payments.billing.plan_changed', { name: plan.name }))
    } catch (error) {
      logger.error({ err: error }, 'Could not change the plan')
      session.flash('error', i18n.t('payments.billing.plan_change_failed'))
    }

    return response.redirect().toRoute('billing.show')
  }
}
