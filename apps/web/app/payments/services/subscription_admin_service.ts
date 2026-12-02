import { inject } from '@adonisjs/core'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

import { ACTIVE_SUBSCRIPTION_STATUSES } from '#payments/enums/subscription_status'
import Subscription from '#payments/models/subscription'
import StripeClient from '#payments/services/stripe_client'
import SubscriptionService from '#payments/services/subscription_service'
import type { ListSubscriptionsInput } from '#payments/types/subscription_admin_service'
import type { SetCancellationInput } from '#payments/types/subscription_service'
import type { SubscriptionOverview } from '#payments/types/subscription_overview'

const PAST_DUE_STATUSES = ['past_due', 'unpaid', 'incomplete']

/** The admin's side of the subscriptions: who pays, for what, cancellations. */
@inject()
export default class SubscriptionAdminService {
  constructor(
    protected stripe: StripeClient,
    protected subscriptionService: SubscriptionService
  ) {}

  async list({ q, filter, page, perPage }: ListSubscriptionsInput) {
    const query = Subscription.query()
      .preload('user')
      .preload('plan')
      // `none`: an abandoned checkout, never a subscriber.
      .whereNot('status', 'none')
      .orderBy('updated_at', 'desc')

    if (filter === 'active') {
      query.whereIn('status', ACTIVE_SUBSCRIPTION_STATUSES).where('cancel_at_period_end', false)
    } else if (filter === 'canceling') {
      query.whereIn('status', ACTIVE_SUBSCRIPTION_STATUSES).where('cancel_at_period_end', true)
    } else if (filter === 'past_due') {
      query.whereIn('status', PAST_DUE_STATUSES)
    } else if (filter === 'canceled') {
      query.whereIn('status', ['canceled', 'incomplete_expired'])
    }

    if (q) {
      query.whereHas('user', (users) => {
        users.whereILike('email', `%${q}%`).orWhereILike('full_name', `%${q}%`)
      })
    }

    return query.paginate(page, perPage)
  }

  async overview(): Promise<SubscriptionOverview> {
    const [a, b] = ACTIVE_SUBSCRIPTION_STATUSES
    const counts = await db
      .from('subscriptions')
      .select(
        db.raw('count(*) filter (where status in (?, ?) and not cancel_at_period_end) as active', [
          a,
          b,
        ]),
        db.raw('count(*) filter (where status in (?, ?) and cancel_at_period_end) as canceling', [
          a,
          b,
        ]),
        db.raw('count(*) filter (where status in (?, ?, ?)) as past_due', PAST_DUE_STATUSES),
        db.raw("count(*) filter (where status = 'canceled' and updated_at >= ?) as churned", [
          DateTime.now().minus({ days: 30 }).toJSDate(),
        ])
      )
      .first()

    const mrr = await db
      .from('subscriptions')
      .join('plans', 'plans.uuid', 'subscriptions.plan_uuid')
      .whereIn('subscriptions.status', [a, b])
      .select(
        db.raw(
          "coalesce(sum(case when plans.interval = 'year' then plans.amount_cents / 12.0 else plans.amount_cents end), 0) as cents"
        )
      )
      .first()

    return {
      active: Number(counts?.active ?? 0),
      canceling: Number(counts?.canceling ?? 0),
      pastDue: Number(counts?.past_due ?? 0),
      canceledLast30Days: Number(counts?.churned ?? 0),
      // At each plan's current price: subscribers on an older price make it an estimate.
      mrrCents: Math.round(Number(mrr?.cents ?? 0)),
    }
  }

  /** Stops (or resumes) the renewal; access lasts until the end of the paid period. */
  async setCancellation(input: SetCancellationInput): Promise<void> {
    await this.subscriptionService.setCancellation(input)
  }
}
