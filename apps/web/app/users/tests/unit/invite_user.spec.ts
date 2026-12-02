import app from '@adonisjs/core/services/app'
import emitter from '@adonisjs/core/services/emitter'
import i18nManager from '@adonisjs/i18n/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import ManageRolesUnauthorizedException from '#users/exceptions/manage_roles_unauthorized'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles, withRole, ROLES, roleId } from '#tests/helpers/rbac'
import UserService from '#users/services/user_service'

const userService = await app.container.make(UserService)

test.group('InviteUser', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  // Fake the event so the mail listener (which builds a signed URL) doesn't run.
  let fake: ReturnType<typeof emitter.fake>
  group.each.setup(() => {
    fake = emitter.fake(['user:registered'])
    return () => emitter.restore()
  })

  const i18n = () => i18nManager.locale(i18nManager.defaultLocale)

  test('admin convida user comum: cria user, atribui papel, emite evento', async ({
    db,
    assert,
  }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)

    const convidado = await userService.invite({
      email: 'convidado@example.test',
      roleId: await roleId(ROLES.USER),
      description: 'Seja bem-vindo',
      executor: admin,
      i18n: i18n(),
    })

    await db.assertHas('users', { email: 'convidado@example.test' })

    const roles = await convidado.getRoleNames()
    assert.deepEqual(roles, [ROLES.USER])

    fake.assertEmitted('user:registered')
  })

  test('user comum NAO pode convidar admin', async ({ db, assert }) => {
    const executor = await UserFactory.create()
    await withRole(executor, ROLES.USER)

    await assert.rejects(
      async () =>
        userService.invite({
          email: 'escalador@example.test',
          roleId: await roleId(ROLES.ADMIN),
          executor,
          i18n: i18n(),
        }),
      ManageRolesUnauthorizedException
    )

    await db.assertMissing('users', { email: 'escalador@example.test' })
    fake.assertNoneEmitted()
  })
})
