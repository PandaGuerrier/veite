import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import sinon from 'sinon'

import type User from '#users/models/user'
import { UserFactory } from '#users/database/factories/user'
import UserService from '#users/services/user_service'

const userService = await app.container.make(UserService)

type Handle = UserService['impersonate']
type Input = Parameters<Handle>[0]

test.group('ImpersonateUser', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.teardown(() => sinon.restore())

  test('guarda originalUserId na sessao e faz login como o impersonado', async ({ assert }) => {
    const original = await UserFactory.create()
    const alvo = await UserFactory.create()

    const put = sinon.stub<[string, unknown], void>()
    const session = { put } as unknown as Input['session']

    const login = sinon.stub<[User], Promise<void>>().resolves()
    const auth = { use: () => ({ login }) } as unknown as Input['auth']

    await userService.impersonate({
      impersonated: alvo,
      originalUserId: original.uuid,
      session,
      auth,
    })

    sinon.assert.calledOnceWithExactly(put, 'originalUserId', original.uuid)
    sinon.assert.calledOnce(login)
    assert.equal(login.firstCall.args[0].uuid, alvo.uuid)
  })
})
