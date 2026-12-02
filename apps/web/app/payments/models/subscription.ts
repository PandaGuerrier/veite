import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'

import BaseModel from '#common/models/base_model'
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  type SubscriptionStatus,
} from '#payments/enums/subscription_status'
import Plan from '#payments/models/plan'
import User from '#users/models/user'

export default class Subscription extends BaseModel {
  @column()
  declare userUuid: string

  @column()
  declare providerCustomerId: string

  @column()
  declare providerSubscriptionId: string | null

  @column()
  declare planUuid: string | null

  @belongsTo(() => Plan, { foreignKey: 'planUuid' })
  declare plan: BelongsTo<typeof Plan>

  @column()
  declare status: SubscriptionStatus

  @column.dateTime()
  declare currentPeriodEnd: DateTime | null

  @column()
  declare cancelAtPeriodEnd: boolean

  @belongsTo(() => User, { foreignKey: 'userUuid' })
  declare user: BelongsTo<typeof User>

  get isActive(): boolean {
    return ACTIVE_SUBSCRIPTION_STATUSES.includes(this.status)
  }
}
