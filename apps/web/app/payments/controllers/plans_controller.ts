import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import SubscriptionAdminPolicy from '#payments/policies/subscription_admin_policy'
import PlanService from '#payments/services/plan_service'
import { planValidator } from '#payments/validators/subscriptions'

/** The offers, written from the admin and pushed to Stripe. */
@inject()
export default class PlansController {
  constructor(protected planService: PlanService) {}

  public async store({ bouncer, i18n, logger, request, response, session }: HttpContext) {
    await bouncer.with(SubscriptionAdminPolicy).authorize('manage')
    const payload = await request.validateUsing(planValidator)

    try {
      await this.planService.create({
        name: payload.name,
        description: payload.description ?? null,
        features: payload.features,
        amountCents: payload.amountCents,
        interval: payload.interval,
        includesAi: payload.includesAi ?? true,
        isActive: payload.isActive ?? true,
      })
      session.flash('success', i18n.t('payments.admin.plan_created'))
    } catch (error) {
      logger.error({ err: error }, 'Could not create the plan')
      session.flash('error', i18n.t('payments.admin.stripe_failed'))
    }

    return response.redirect().toRoute('admin.subscriptions.index')
  }

  public async update({ bouncer, i18n, logger, params, request, response, session }: HttpContext) {
    await bouncer.with(SubscriptionAdminPolicy).authorize('manage')
    const plan = await this.planService.findOrFail(params.id)
    const payload = await request.validateUsing(planValidator)

    try {
      const result = await this.planService.update({
        target: plan,
        name: payload.name,
        description: payload.description ?? null,
        features: payload.features,
        amountCents: payload.amountCents,
        interval: payload.interval,
        includesAi: payload.includesAi ?? true,
        isActive: payload.isActive ?? true,
        applyToExisting: payload.applyToExisting ?? false,
      })
      session.flash('success', i18n.t('payments.admin.plan_updated', { ...result }))
    } catch (error) {
      logger.error({ err: error }, 'Could not update the plan')
      session.flash('error', i18n.t('payments.admin.stripe_failed'))
    }

    return response.redirect().toRoute('admin.subscriptions.index')
  }

  public async destroy({ bouncer, i18n, params, response, session }: HttpContext) {
    await bouncer.with(SubscriptionAdminPolicy).authorize('manage')
    const plan = await this.planService.findOrFail(params.id)

    const outcome = await this.planService.delete(plan)
    session.flash('success', i18n.t(`payments.admin.plan_${outcome}`))

    return response.redirect().toRoute('admin.subscriptions.index')
  }
}
