import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import AdminLockoutException from '#users/exceptions/admin_lockout'
import ManageRolesUnauthorizedException from '#users/exceptions/manage_roles_unauthorized'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles, withRole, ROLES, roleId } from '#tests/helpers/rbac'
import UserService from '#users/services/user_service'

const userService = await app.container.make(UserService)

test.group('SyncUserRoles', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  test('admin promove um user comum para admin', async ({ assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)
    const alvo = await UserFactory.create()
    await withRole(alvo, ROLES.USER)

    await userService.syncRoles({
      target: alvo,
      desiredRoleIds: [await roleId(ROLES.ADMIN)],
      executor: admin,
    })

    const roles = await alvo.getRoleNames()
    assert.deepEqual(roles, [ROLES.ADMIN])
  })

  test('admin rebaixa outro admin para user', async ({ assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)
    const outroAdmin = await UserFactory.create()
    await withRole(outroAdmin, ROLES.ADMIN)

    await userService.syncRoles({
      target: outroAdmin,
      desiredRoleIds: [await roleId(ROLES.USER)],
      executor: admin,
    })

    const roles = await outroAdmin.getRoleNames()
    assert.deepEqual(roles, [ROLES.USER])
  })

  test('user comum nao consegue trocar papeis (falta manage_roles)', async ({ assert }) => {
    const executor = await UserFactory.create()
    await withRole(executor, ROLES.USER)
    const alvo = await UserFactory.create()
    await withRole(alvo, ROLES.USER)

    await assert.rejects(
      async () =>
        userService.syncRoles({
          target: alvo,
          desiredRoleIds: [await roleId(ROLES.ADMIN)],
          executor,
        }),
      ManageRolesUnauthorizedException
    )

    const roles = await alvo.getRoleNames()
    assert.deepEqual(roles, [ROLES.USER])
  })

  test('admin NAO consegue remover o proprio admin (lockout guard)', async ({ assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)

    await assert.rejects(
      async () =>
        userService.syncRoles({
          target: admin,
          desiredRoleIds: [await roleId(ROLES.USER)],
          executor: admin,
        }),
      AdminLockoutException
    )

    const roles = await admin.getRoleNames()
    assert.deepEqual(roles, [ROLES.ADMIN])
  })

  test('admin pode manter seu proprio admin (sync idempotente)', async ({ assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)

    await userService.syncRoles({
      target: admin,
      desiredRoleIds: [await roleId(ROLES.ADMIN)],
      executor: admin,
    })

    const roles = await admin.getRoleNames()
    assert.deepEqual(roles, [ROLES.ADMIN])
  })
})
