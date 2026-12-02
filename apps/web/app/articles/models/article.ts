import { belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'

import type { ArticleCategory } from '#articles/enums/article_category'
import type { Severity } from '#articles/enums/severity'
import Source from '#articles/models/source'
import Swipe from '#articles/models/swipe'
import BaseModel from '#common/models/base_model'

export default class Article extends BaseModel {
  @column()
  declare sourceUuid: string

  @column()
  declare externalId: string

  @column()
  declare url: string

  @column()
  declare title: string

  @column()
  declare summary: string

  @column()
  declare imageUrl: string | null

  @column.dateTime()
  declare imageCheckedAt: DateTime | null

  @column()
  declare author: string | null

  @column()
  declare category: ArticleCategory

  @column()
  declare topics: string[]

  @column()
  declare popularity: number

  @column()
  declare severity: Severity | null

  @column.dateTime()
  declare publishedAt: DateTime

  @belongsTo(() => Source, { foreignKey: 'sourceUuid' })
  declare source: BelongsTo<typeof Source>

  @hasMany(() => Swipe, { foreignKey: 'articleUuid' })
  declare swipes: HasMany<typeof Swipe>
}
