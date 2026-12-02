import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'

import BaseModel from '#common/models/base_model'
import type { MediaType } from '#movies/enums/media_type'
import User from '#users/models/user'

export default class Share extends BaseModel {
  @column()
  declare senderUuid: string

  @column()
  declare recipientUuid: string

  @column()
  declare tmdbId: number

  @column()
  declare mediaType: MediaType

  @column()
  declare title: string

  @column()
  declare posterPath: string | null

  @column()
  declare releaseYear: number | null

  @column()
  declare rating: number | null

  @column()
  declare message: string | null

  @column.dateTime()
  declare seenAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'senderUuid' })
  declare sender: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'recipientUuid' })
  declare recipient: BelongsTo<typeof User>
}
