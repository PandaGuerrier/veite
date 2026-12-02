import { column } from '@adonisjs/lucid/orm'
import type { DateTime } from 'luxon'

import type { ArticleCategory } from '#articles/enums/article_category'
import type { SourceDriver } from '#articles/enums/source_driver'
import BaseModel from '#common/models/base_model'

export default class Source extends BaseModel {
  @column()
  declare key: string

  @column()
  declare name: string

  @column()
  declare driver: SourceDriver

  @column()
  declare url: string

  @column()
  declare category: ArticleCategory

  @column()
  declare topics: string[]

  @column()
  declare isActive: boolean

  @column.dateTime()
  declare lastFetchedAt: DateTime | null

  @column()
  declare lastError: string | null
}
