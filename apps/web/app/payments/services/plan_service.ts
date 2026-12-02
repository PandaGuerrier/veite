import { inject } from '@adonisjs/core'
import logger from '@adonisjs/core/services/logger'

import { ACTIVE_SUBSCRIPTION_STATUSES } from '#payments/enums/subscription_status'
import Plan from '#payments/models/plan'
import Subscription from '#payments/models/subscription'
import StripeClient, { isMissingAtStripe } from '#payments/services/stripe_client'
import type { PlanFieldsInput, UpdatePlanInput, UpdatePlanResult } from '#payments/types/plan'

/** The offers sold. Each one is a Stripe product with its current Stripe price. */
@inject()
export default class PlanService {
  constructor(protected stripe: StripeClient) {}

  async list(): Promise<Plan[]> {
    return Plan.query().orderBy('position', 'asc').orderBy('amount_cents', 'asc')
  }

  /** What a new subscriber can pick. */
  async listActive(): Promise<Plan[]> {
    return Plan.query()
      .where('is_active', true)
      .orderBy('position', 'asc')
      .orderBy('amount_cents', 'asc')
  }

  async findOrFail(uuid: string): Promise<Plan> {
    return Plan.findOrFail(uuid)
  }

  async findByStripeProduct(productId: string): Promise<Plan | null> {
    return Plan.findBy('stripe_product_id', productId)
  }

  /**
   * The plan's price in the current Stripe account. One missing there (plans copied from
   * another account, or from test to live mode) is published again: product, then price.
   */
  async priceIdFor(plan: Plan): Promise<string> {
    const price = await this.stripe.prices.retrieve(plan.stripePriceId).catch((error) => {
      if (isMissingAtStripe(error)) return null
      throw error
    })
    if (price) return price.id

    const product = await this.stripe.products.retrieve(plan.stripeProductId).catch((error) => {
      if (isMissingAtStripe(error)) return null
      throw error
    })
    const productId = product?.id ?? (await this.createProduct(plan))
    const created = await this.createPrice(productId, plan)

    logger.warn({ plan: plan.uuid }, 'Published a plan missing from the Stripe account again')
    plan.merge({ stripeProductId: productId, stripePriceId: created.id })
    await plan.save()
    return created.id
  }

  async create(input: PlanFieldsInput): Promise<Plan> {
    const productId = await this.createProduct(input)
    const price = await this.createPrice(productId, input)
    const last = await Plan.query().max('position as max').first()

    return Plan.create({
      ...input,
      currency: 'eur',
      position: Number(last?.$extras.max ?? 0) + 1,
      stripeProductId: productId,
      stripePriceId: price.id,
    })
  }

  async update({ target, applyToExisting, ...input }: UpdatePlanInput): Promise<UpdatePlanResult> {
    await this.priceIdFor(target)
    await this.stripe.products.update(target.stripeProductId, {
      name: input.name,
      // Stripe clears a field with an empty string.
      description: input.description || '',
      active: input.isActive,
    })

    const repriced = input.amountCents !== target.amountCents || input.interval !== target.interval
    const previousPriceId = target.stripePriceId
    if (repriced) {
      const price = await this.createPrice(target.stripeProductId, input)
      target.stripePriceId = price.id
    }

    target.merge(input)
    await target.save()

    if (!repriced) return { moved: 0, failed: 0 }

    // The old price stays valid for whoever pays it, but can't be picked again.
    await this.stripe.prices
      .update(previousPriceId, { active: false })
      .catch((error) => logger.warn({ err: error }, 'Could not archive the previous price'))

    return applyToExisting ? this.moveSubscribers(target) : { moved: 0, failed: 0 }
  }

  /** Deleted when nobody ever subscribed to it; otherwise only hidden, to keep the history. */
  async delete(target: Plan): Promise<'deleted' | 'archived'> {
    const used = await Subscription.query().where('plan_uuid', target.uuid).first()
    await this.stripe.products
      .update(target.stripeProductId, { active: false })
      .catch((error) => logger.warn({ err: error }, 'Could not archive the Stripe product'))

    if (used) {
      target.isActive = false
      await target.save()
      return 'archived'
    }
    await target.delete()
    return 'deleted'
  }

  private async createProduct(input: Pick<PlanFieldsInput, 'name' | 'description' | 'isActive'>) {
    const product = await this.stripe.products.create({
      name: input.name,
      description: input.description || undefined,
      active: input.isActive,
    })
    return product.id
  }

  private createPrice(productId: string, input: Pick<PlanFieldsInput, 'amountCents' | 'interval'>) {
    return this.stripe.prices.create({
      product: productId,
      currency: 'eur',
      unit_amount: input.amountCents,
      recurring: { interval: input.interval },
    })
  }

  private async moveSubscribers(plan: Plan): Promise<UpdatePlanResult> {
    const subscribers = await Subscription.query()
      .where('plan_uuid', plan.uuid)
      .whereIn('status', ACTIVE_SUBSCRIPTION_STATUSES)
      .whereNotNull('provider_subscription_id')

    let moved = 0
    let failed = 0
    for (const subscriber of subscribers) {
      try {
        const remote = await this.stripe.subscriptions.retrieve(subscriber.providerSubscriptionId!)
        await this.stripe.subscriptions.update(remote.id, {
          items: [{ id: remote.items.data[0].id, price: plan.stripePriceId }],
          // No mid-period charge: the new price applies from the next renewal.
          proration_behavior: 'none',
        })
        moved++
      } catch (error) {
        logger.error({ err: error, subscription: subscriber.uuid }, 'Could not move subscriber')
        failed++
      }
    }
    return { moved, failed }
  }
}
