import { column } from '@adonisjs/lucid/orm'

import BaseModel from '#common/models/base_model'

export default class PushToken extends BaseModel {
  @column()
  declare userUuid: string

  // "ExponentPushToken[…]", as the app gets it from expo-notifications.
  @column()
  declare token: string

  @column()
  declare platform: 'ios' | 'android'
}
