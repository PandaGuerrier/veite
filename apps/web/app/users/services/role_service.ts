import db from '@adonisjs/lucid/services/db'

import { PERMISSIONS, type Permission } from '#users/enums/permission'
import AdminLockoutException from '#users/exceptions/admin_lockout'
import ManageRolesUnauthorizedException from '#users/exceptions/manage_roles_unauthorized'
import Role from '#users/models/role'
import type User from '#users/models/user'
import type { CreateRoleInput, DeleteRoleInput, UpdateRoleInput } from '#users/types/role_service'

// Losing either of these would leave the executor unable to undo the change.
const LOCKOUT_PERMISSIONS: Permission[] = [PERMISSIONS.usersManageRoles, PERMISSIONS.rolesUpdate]

export default class RoleService {
  async list(): Promise<Role[]> {
    return Role.query().withCount('users').orderBy('name', 'asc')
  }

  async create(input: CreateRoleInput): Promise<Role> {
    return db.transaction(async (trx) => {
      if (input.isDefault) {
        await Role.query({ client: trx }).where('is_default', true).update({ isDefault: false })
      }

      return Role.create(
        { name: input.name, permissions: input.permissions, isDefault: input.isDefault ?? false },
        { client: trx }
      )
    })
  }

  async update(input: UpdateRoleInput): Promise<Role> {
    const executorRoles = await input.executor.related('roles').query()
    if (executorRoles.some((role) => role.uuid === input.target.uuid)) {
      await this.assertNoSelfLockout(
        input.executor,
        executorRoles.map((role) =>
          role.uuid === input.target.uuid ? { permissions: input.permissions } : role
        )
      )
    }

    // Unsetting the default flag would leave no role for new sign-ups; only
    // promoting another role can move it.
    const isDefault = input.target.isDefault || (input.isDefault ?? false)

    return db.transaction(async (trx) => {
      if (isDefault && !input.target.isDefault) {
        await Role.query({ client: trx }).where('is_default', true).update({ isDefault: false })
      }

      input.target.useTransaction(trx)
      input.target.merge({ name: input.name, permissions: input.permissions, isDefault })
      await input.target.save()

      return input.target
    })
  }

  async delete(input: DeleteRoleInput): Promise<void> {
    const executorRoles = await input.executor.related('roles').query()
    if (executorRoles.some((role) => role.uuid === input.target.uuid)) {
      await this.assertNoSelfLockout(
        input.executor,
        executorRoles.filter((role) => role.uuid !== input.target.uuid)
      )
    }

    await input.target.delete()
  }

  async requireManageRoles(executor: User) {
    const allowed = await executor.hasPermission(PERMISSIONS.usersManageRoles)
    if (!allowed) throw new ManageRolesUnauthorizedException()
  }

  // Defense-in-depth for create/invite: enforce manage-roles even if the
  // validator accepted a non-default role.
  async requireManageRolesIfEscalating(executor: User, roleIds: string[]) {
    const roles = await Role.query().whereIn('uuid', roleIds)
    const escalating = roles.some((role) => !role.isDefault)
    if (escalating) await this.requireManageRoles(executor)
  }

  async assertNoSelfLockout(executor: User, nextRoles: Pick<Role, 'permissions'>[]) {
    const current = await executor.getPermissions()
    const next = new Set(nextRoles.flatMap((role) => role.permissions))
    const lost = LOCKOUT_PERMISSIONS.some((p) => current.includes(p) && !next.has(p))
    if (lost) throw new AdminLockoutException()
  }
}
