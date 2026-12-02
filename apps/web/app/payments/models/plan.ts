import { column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'

import BaseModel from '#common/models/base_model'
import Subscription from '#payments/models/subscription'
import type { PlanInterval } from '#payments/types/plan'

export default class Plan extends BaseModel {
  @column()
  declare name: string

  @column()
  declare description: string | null

  @column({ prepare: (value: string[]) => JSON.stringify(value ?? []) })
  declare features: string[]

  @column()
  declare amountCents: number

  @column()
  declare currency: string

  @column()
  declare interval: PlanInterval

  @column()
  declare includesAi: boolean

  @column()
  declare isActive: boolean

  @column()
  declare position: number

  @column()
  declare stripeProductId: string

  @column()
  declare stripePriceId: string

  @hasMany(() => Subscription, { foreignKey: 'planUuid' })
  declare subscriptions: HasMany<typeof Subscription>
}
