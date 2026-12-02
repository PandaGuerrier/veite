import { BaseTransformer } from '@adonisjs/core/transformers'

import type Plan from '#payments/models/plan'

export default class PlanTransformer extends BaseTransformer<Plan> {
  toObject() {
    return {
      id: this.resource.uuid,
      name: this.resource.name,
      description: this.resource.description,
      features: this.resource.features,
      amountCents: this.resource.amountCents,
      currency: this.resource.currency,
      interval: this.resource.interval,
      includesAi: this.resource.includesAi,
    }
  }

  forBilling() {
    return this.toObject()
  }

  forAdmin() {
    return {
      ...this.toObject(),
      isActive: this.resource.isActive,
      subscribers: Number(this.resource.$extras.subscribers_count ?? 0),
    }
  }
}
