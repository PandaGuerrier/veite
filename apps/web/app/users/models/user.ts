import { attachment } from '@jrmc/adonis-attachment'
import type { Attachment } from '@jrmc/adonis-attachment/types/attachment'
import attachmentManager from '@jrmc/adonis-attachment/services/main'
import { DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import { compose } from '@adonisjs/core/helpers'
import { beforeSave, column } from '@adonisjs/lucid/orm'
import type { DateTime } from 'luxon'

import BaseModel from '#common/models/base_model'

import { withRoles } from '#users/mixins/with_roles'

export default class User extends compose(BaseModel, withRoles()) {
  @column()
  declare fullName: string | null

  @column()
  declare username: string | null

  @column()
  declare firstName: string | null

  @column()
  declare lastName: string | null

  @column()
  declare companyName: string | null

  @column()
  declare email: string

  @column.dateTime()
  declare tasteCompletedAt: DateTime | null

  @attachment({ preComputeUrl: false, folder: 'avatars' })
  declare avatar: Attachment | null

  static accessTokens = DbAccessTokensProvider.forModel(User, { expiresIn: '30 days' })

  @beforeSave()
  static async normalizeEmail(user: User) {
    if (user.$dirty.email && typeof user.email === 'string') {
      user.email = user.email.trim().toLowerCase()
    }
  }

  static async preComputeUrls(rows: User | User[]) {
    if (Array.isArray(rows)) {
      await Promise.all(rows.map((row) => this.preComputeUrls(row)))
      return
    }
    if (rows.avatar) await attachmentManager.computeUrl(rows.avatar)
  }
}
