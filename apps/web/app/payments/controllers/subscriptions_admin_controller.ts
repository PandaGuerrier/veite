import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import Subscription from '#payments/models/subscription'
import SubscriptionAdminPolicy from '#payments/policies/subscription_admin_policy'
import SubscriptionAdminService from '#payments/services/subscription_admin_service'
import { ACTIVE_SUBSCRIPTION_STATUSES } from '#payments/enums/subscription_status'
import Plan from '#payments/models/plan'
import PlanTransformer from '#payments/transformers/plan_transformer'
import SubscriptionTransformer from '#payments/transformers/subscription_transformer'
import env from '#start/env'
import {
  cancellationValidator,
  listSubscriptionsValidator,
} from '#payments/validators/subscriptions'

@inject()
export default class SubscriptionsAdminController {
  constructor(protected subscriptionAdminService: SubscriptionAdminService) {}

  public async index({ bouncer, inertia, request }: HttpContext) {
    await bouncer.with(SubscriptionAdminPolicy).authorize('manage')
    const payload = await request.validateUsing(listSubscriptionsValidator)
    const filter = payload.filter ?? 'all'

    const [subscriptions, overview, plans] = await Promise.all([
      this.subscriptionAdminService.list({
        q: payload.q,
        filter,
        page: payload.page ?? 1,
        perPage: payload.perPage ?? 20,
      }),
      this.subscriptionAdminService.overview(),
      Plan.query()
        .withCount('subscriptions', (query) =>
          query.whereIn('status', ACTIVE_SUBSCRIPTION_STATUSES)
        )
        .orderBy('position', 'asc'),
    ])

    return inertia.render('payments/admin/subscriptions', {
      subscriptions: SubscriptionTransformer.paginate(
        subscriptions.all(),
        subscriptions.getMeta()
      ).useVariant('forAdminList'),
      overview,
      plans: PlanTransformer.transform(plans).useVariant('forAdmin'),
      q: payload.q ?? null,
      filter,
      // Stripe's dashboard keeps test data under /test.
      stripeDashboardUrl: env.get('STRIPE_SECRET_KEY').includes('_test_')
        ? 'https://dashboard.stripe.com/test'
        : 'https://dashboard.stripe.com',
    })
  }

  public async updateCancellation({
    bouncer,
    i18n,
    logger,
    params,
    request,
    response,
    session,
  }: HttpContext) {
    await bouncer.with(SubscriptionAdminPolicy).authorize('manage')
    const subscription = await Subscription.findOrFail(params.id)
    const { cancelAtPeriodEnd } = await request.validateUsing(cancellationValidator)

    try {
      await this.subscriptionAdminService.setCancellation({
        target: subscription,
        cancelAtPeriodEnd,
      })
      session.flash(
        'success',
        i18n.t(cancelAtPeriodEnd ? 'payments.admin.canceled' : 'payments.admin.resumed')
      )
    } catch (error) {
      logger.error({ err: error }, 'Could not update the cancellation')
      session.flash('error', i18n.t('payments.admin.stripe_failed'))
    }

    return response.redirect().back()
  }
}
