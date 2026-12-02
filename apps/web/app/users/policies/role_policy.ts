import { BasePolicy } from '@adonisjs/bouncer'
import { type AuthorizerResponse } from '@adonisjs/bouncer/types'

import { PERMISSIONS } from '#users/enums/permission'
import type Role from '#users/models/role'
import type User from '#users/models/user'

export default class RolePolicy extends BasePolicy {
  async viewList(currentUser: User): Promise<AuthorizerResponse> {
    return currentUser.hasPermission(PERMISSIONS.rolesViewList)
  }

  async create(currentUser: User): Promise<AuthorizerResponse> {
    return currentUser.hasPermission(PERMISSIONS.rolesCreate)
  }

  async update(currentUser: User): Promise<AuthorizerResponse> {
    return currentUser.hasPermission(PERMISSIONS.rolesUpdate)
  }

  // New sign-ups fall back to the default role, so it must always exist.
  async delete(currentUser: User, role: Role): Promise<AuthorizerResponse> {
    if (role.isDefault) return false
    return currentUser.hasPermission(PERMISSIONS.rolesDelete)
  }
}
