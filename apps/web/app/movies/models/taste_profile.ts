import { column } from '@adonisjs/lucid/orm'

import BaseModel from '#common/models/base_model'
import type { Era } from '#movies/enums/era'
import type { Provider } from '#movies/enums/provider'
import type { Taste } from '#movies/enums/taste'

export default class TasteProfile extends BaseModel {
  @column()
  declare userUuid: string

  @column()
  declare eras: Era[]

  @column()
  declare tastes: Taste[]

  @column()
  declare providers: Provider[]
}
