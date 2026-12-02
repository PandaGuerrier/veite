import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import ManageRolesUnauthorizedException from '#users/exceptions/manage_roles_unauthorized'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles, withRole, ROLES, roleId } from '#tests/helpers/rbac'
import UserService from '#users/services/user_service'

const userService = await app.container.make(UserService)

test.group('UpdateUser', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  test('admin atualiza fullName, email e role do alvo', async ({ assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)
    const alvo = await UserFactory.merge({ email: 'antes@example.test' }).create()
    await withRole(alvo, ROLES.USER)

    await userService.update({
      target: alvo,
      fullName: 'Nome Novo',
      email: 'depois@example.test',
      roleIds: [await roleId(ROLES.ADMIN)],
      executor: admin,
    })

    await alvo.refresh()
    assert.equal(alvo.fullName, 'Nome Novo')
    assert.equal(alvo.email, 'depois@example.test')
    assert.deepEqual(await alvo.getRoleNames(), [ROLES.ADMIN])
  })

  test('user comum NAO pode promover para admin', async ({ assert }) => {
    const executor = await UserFactory.create()
    await withRole(executor, ROLES.USER)
    const alvo = await UserFactory.create()
    await withRole(alvo, ROLES.USER)

    await assert.rejects(
      async () =>
        userService.update({
          target: alvo,
          fullName: 'X',
          email: alvo.email,
          roleIds: [await roleId(ROLES.ADMIN)],
          executor,
        }),
      ManageRolesUnauthorizedException
    )
  })

  test('user sem manage_roles edita o proprio perfil sem mudar roles', async ({ assert }) => {
    const user = await UserFactory.create()
    await withRole(user, ROLES.USER)

    await userService.update({
      target: user,
      fullName: 'Nome Proprio',
      email: user.email,
      roleIds: [await roleId(ROLES.USER)],
      executor: user,
    })

    await user.refresh()
    assert.equal(user.fullName, 'Nome Proprio')
  })
})
