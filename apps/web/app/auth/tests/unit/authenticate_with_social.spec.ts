import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles, ROLES } from '#tests/helpers/rbac'
import AuthService from '#auth/services/auth_service'

const authService = await app.container.make(AuthService)

test.group('AuthenticateWithSocial', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  test('reusa user existente pelo email', async ({ db, assert }) => {
    const existente = await UserFactory.merge({ email: 'ja-existe@example.test' }).create()

    const result = await authService.authenticateWithSocial({
      socialUser: { email: 'ja-existe@example.test', name: 'Nome do Google' },
    })

    assert.equal(result.uuid, existente.uuid)
    await db.assertHas('users', { email: 'ja-existe@example.test' }, 1)
  })

  test('cria novo user com o role default quando email nao existe', async ({ db, assert }) => {
    const result = await authService.authenticateWithSocial({
      socialUser: { email: 'novo-social@example.test', name: 'Google User' },
    })

    await db.assertHas('users', { email: 'novo-social@example.test', full_name: 'Google User' })
    assert.deepEqual(await result.getRoleNames(), [ROLES.USER])
  })
})
