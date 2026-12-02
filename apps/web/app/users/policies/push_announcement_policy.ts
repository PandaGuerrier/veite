import { BasePolicy } from '@adonisjs/bouncer'
import { type AuthorizerResponse } from '@adonisjs/bouncer/types'

import { PERMISSIONS } from '#users/enums/permission'
import type User from '#users/models/user'

/** Pushes reach every device at once: a separate right from managing users. */
export default class PushAnnouncementPolicy extends BasePolicy {
  async send(currentUser: User): Promise<AuthorizerResponse> {
    return currentUser.hasPermission(PERMISSIONS.pushBroadcast)
  }
}
