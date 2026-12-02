import { BaseTransformer } from '@adonisjs/core/transformers'

import type Subscription from '#payments/models/subscription'

export default class SubscriptionTransformer extends BaseTransformer<Subscription> {
  toObject() {
    return {
      status: this.resource.status,
      isActive: this.resource.isActive,
      currentPeriodEnd: this.resource.currentPeriodEnd?.toISO() ?? null,
      cancelAtPeriodEnd: this.resource.cancelAtPeriodEnd,
    }
  }

  forBilling() {
    return { ...this.toObject(), planId: this.resource.planUuid }
  }

  forAdminList() {
    const user = this.resource.user
    return {
      ...this.toObject(),
      id: this.resource.uuid,
      customerId: this.resource.providerCustomerId,
      subscriptionId: this.resource.providerSubscriptionId,
      createdAt: this.resource.createdAt.toISO()!,
      user: { id: user.uuid, fullName: user.fullName, email: user.email },
      plan: this.resource.plan
        ? { id: this.resource.plan.uuid, name: this.resource.plan.name }
        : null,
    }
  }
}
