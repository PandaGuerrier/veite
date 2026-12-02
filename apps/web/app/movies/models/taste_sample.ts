import { column } from '@adonisjs/lucid/orm'

import BaseModel from '#common/models/base_model'
import type { MediaType } from '#movies/enums/media_type'

export default class TasteSample extends BaseModel {
  @column()
  declare userUuid: string

  @column()
  declare tmdbId: number

  @column()
  declare mediaType: MediaType

  @column()
  declare title: string

  @column()
  declare liked: boolean

  @column()
  declare genreIds: number[]
}
