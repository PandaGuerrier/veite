import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'

import BaseModel from '#common/models/base_model'
import type { FriendshipStatus } from '#friends/enums/friendship_status'
import User from '#users/models/user'

export default class Friendship extends BaseModel {
  @column()
  declare requesterUuid: string

  @column()
  declare addresseeUuid: string

  @column()
  declare status: FriendshipStatus

  @column.dateTime()
  declare acceptedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'requesterUuid' })
  declare requester: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'addresseeUuid' })
  declare addressee: BelongsTo<typeof User>

  /** The other side of the pair, as seen by `userUuid`. */
  friendOf(userUuid: string): User {
    return userUuid === this.requesterUuid ? this.addressee : this.requester
  }
}
