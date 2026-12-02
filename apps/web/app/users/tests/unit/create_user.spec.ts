import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import ManageRolesUnauthorizedException from '#users/exceptions/manage_roles_unauthorized'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles, withRole, ROLES, roleId } from '#tests/helpers/rbac'
import UserService from '#users/services/user_service'

const userService = await app.container.make(UserService)

test.group('CreateUser', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  test('admin cria user comum com role atribuido', async ({ db, assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)

    const created = await userService.create({
      fullName: 'Joao Novo',
      email: 'joao-novo@example.test',
      roleIds: [await roleId(ROLES.USER)],
      executor: admin,
    })

    await db.assertHas('users', { email: 'joao-novo@example.test', full_name: 'Joao Novo' })
    assert.deepEqual(await created.getRoleNames(), [ROLES.USER])
  })

  test('admin promove ao criar (usersManageRoles necessario para admin)', async ({ assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)

    const created = await userService.create({
      fullName: 'Ana Admin',
      email: 'ana-admin@example.test',
      roleIds: [await roleId(ROLES.ADMIN)],
      executor: admin,
    })

    assert.deepEqual(await created.getRoleNames(), [ROLES.ADMIN])
  })

  test('user comum NAO pode criar admin', async ({ db, assert }) => {
    const executor = await UserFactory.create()
    await withRole(executor, ROLES.USER)

    await assert.rejects(
      async () =>
        userService.create({
          fullName: 'Escalador',
          email: 'escalador@example.test',
          roleIds: [await roleId(ROLES.ADMIN)],
          executor,
        }),
      ManageRolesUnauthorizedException
    )

    await db.assertMissing('users', { email: 'escalador@example.test' })
  })

  test('escalation guard so protege contra papel != USER (block user->user cabe a policy)', async ({
    db,
  }) => {
    const executor = await UserFactory.create()
    await withRole(executor, ROLES.USER)

    await userService.create({
      fullName: 'Ok User',
      email: 'ok-user@example.test',
      roleIds: [await roleId(ROLES.USER)],
      executor,
    })

    await db.assertHas('users', { email: 'ok-user@example.test' })
  })
})
