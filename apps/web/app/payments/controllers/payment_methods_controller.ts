import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { urlFor } from '@adonisjs/core/services/url_builder'

import { appUrl } from '#config/app'

import SubscriptionService from '#payments/services/subscription_service'

@inject()
export default class PaymentMethodsController {
  constructor(protected subscriptionService: SubscriptionService) {}

  // The card is replaced in place. Also where the form lands once its SetupIntent is
  // confirmed, redirect-based methods included: it settles it before going back to billing.
  public async edit({ auth, i18n, inertia, request, response, session }: HttpContext) {
    const user = auth.use('web').user!

    const setupIntentId = request.input('setup_intent')
    if (typeof setupIntentId === 'string') {
      const outcome = await this.subscriptionService.settlePaymentMethodUpdate(user, setupIntentId)
      if (outcome === 'updated') {
        session.flash('success', i18n.t('payments.billing.payment_method_updated'))
        return response.redirect().toRoute('billing.show')
      }
      if (outcome === 'failed') {
        session.flash('error', i18n.t('payments.billing.payment_method_failed'))
      }
    }

    const subscription = await this.subscriptionService.for(user)
    if (!subscription?.providerSubscriptionId) return response.redirect().toRoute('billing.show')

    return inertia.render('payments/payment_method', {
      setup: await this.subscriptionService.startPaymentMethodUpdate(user),
      returnUrl: urlFor('billing.payment_method.edit', {}, { prefixUrl: appUrl }),
    })
  }
}
