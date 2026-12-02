import { belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'

import type { SwipeDirection } from '#articles/enums/swipe_direction'
import Article from '#articles/models/article'
import BaseModel from '#common/models/base_model'

export default class Swipe extends BaseModel {
  @column()
  declare userUuid: string

  @column()
  declare articleUuid: string

  @column()
  declare direction: SwipeDirection

  @belongsTo(() => Article, { foreignKey: 'articleUuid' })
  declare article: BelongsTo<typeof Article>
}
