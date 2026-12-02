import { column } from '@adonisjs/lucid/orm'

import BaseModel from '#common/models/base_model'
import type { MediaType } from '#movies/enums/media_type'
import type { SwipeDirection } from '#movies/enums/swipe_direction'

export default class Swipe extends BaseModel {
  @column()
  declare userUuid: string

  @column()
  declare tmdbId: number

  @column()
  declare mediaType: MediaType

  @column()
  declare direction: SwipeDirection

  @column()
  declare moods: string[]

  @column()
  declare genreIds: number[]
}
