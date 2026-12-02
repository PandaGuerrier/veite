import { inject } from '@adonisjs/core'
import { errors, type HttpContext } from '@adonisjs/core/http'

import PlanService from '#payments/services/plan_service'
import SubscriptionService from '#payments/services/subscription_service'
import PlanTransformer from '#payments/transformers/plan_transformer'

@inject()
export default class CheckoutsController {
  constructor(
    protected subscriptionService: SubscriptionService,
    protected planService: PlanService
  ) {}

  // The plan is paid in place. Also where redirect-based payment methods return: it settles
  // the checkout before sending the payer back to their billing page.
  public async show({ auth, inertia, params, response }: HttpContext) {
    const checkout = await this.subscriptionService.resumeCheckout(auth.use('web').user!, params.id)
    if (!checkout) throw errors.E_HTTP_EXCEPTION.invoke('Not found', 404)
    if (checkout.status !== 'open') {
      const qs = checkout.status === 'complete' ? { checkout: 'success' } : {}
      return response.redirect().withQs(qs).toRoute('billing.show')
    }

    const plan = checkout.planUuid ? await this.planService.findOrFail(checkout.planUuid) : null

    return inertia.render('payments/checkout', {
      plan: plan ? PlanTransformer.transform(plan).useVariant('forBilling') : null,
      checkout: { clientSecret: checkout.clientSecret, publishableKey: checkout.publishableKey },
    })
  }
}
