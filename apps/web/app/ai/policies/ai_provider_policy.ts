import { BasePolicy } from '@adonisjs/bouncer'
import { type AuthorizerResponse } from '@adonisjs/bouncer/types'

import { PERMISSIONS } from '#users/enums/permission'
import type User from '#users/models/user'

export default class AiProviderPolicy extends BasePolicy {
  async viewList(currentUser: User): Promise<AuthorizerResponse> {
    return currentUser.hasPermission(PERMISSIONS.aiProvidersViewList)
  }

  async create(currentUser: User): Promise<AuthorizerResponse> {
    return currentUser.hasPermission(PERMISSIONS.aiProvidersCreate)
  }

  async update(currentUser: User): Promise<AuthorizerResponse> {
    return currentUser.hasPermission(PERMISSIONS.aiProvidersUpdate)
  }

  /** Export/import of the whole setup, keys in clear: admin accounts with every AI right. */
  async transferConfig(currentUser: User): Promise<AuthorizerResponse> {
    const rights = await Promise.all(
      [
        PERMISSIONS.aiProvidersCreate,
        PERMISSIONS.aiProvidersUpdate,
        PERMISSIONS.aiProvidersDelete,
      ].map((permission) => currentUser.hasPermission(permission))
    )
    return rights.every(Boolean)
  }

  async delete(currentUser: User): Promise<AuthorizerResponse> {
    return currentUser.hasPermission(PERMISSIONS.aiProvidersDelete)
  }
}
