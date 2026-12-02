import { createHash } from 'node:crypto'
import { DateTime } from 'luxon'
import { column } from '@adonisjs/lucid/orm'

import BaseModel from '#common/models/base_model'

export const EMAIL_CHANGE_TTL_MINUTES = 30

export default class EmailChange extends BaseModel {
  @column()
  declare userUuid: string

  @column()
  declare email: string

  @column({ serializeAs: null })
  declare tokenHash: string

  @column.dateTime()
  declare expiresAt: DateTime

  get isExpired(): boolean {
    return this.expiresAt <= DateTime.now()
  }

  static hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
  }

  static findByToken(token: string) {
    return this.findBy('tokenHash', this.hashToken(token))
  }
}
