import { createHash } from 'node:crypto'
import { DateTime } from 'luxon'
import { column } from '@adonisjs/lucid/orm'

import BaseModel from '#common/models/base_model'

export const MAGIC_LINK_TTL_MINUTES = 15

// Not tied to a user row: the account is only created once the email owner clicks the link.
export default class MagicLink extends BaseModel {
  @column()
  declare email: string

  @column({ serializeAs: null })
  declare tokenHash: string

  @column.dateTime()
  declare expiresAt: DateTime

  get isExpired(): boolean {
    return this.expiresAt <= DateTime.now()
  }

  // Only the hash is stored, so a leaked table cannot be replayed as login links.
  static hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
  }

  static findByToken(token: string) {
    return this.findBy('tokenHash', this.hashToken(token))
  }
}
