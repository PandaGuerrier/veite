import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import { UserFactory } from '#users/database/factories/user'
import UserService from '#users/services/user_service'

const userService = await app.container.make(UserService)

test.group('UpdateProfile', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('atualiza fullName', async ({ assert }) => {
    const user = await UserFactory.merge({ fullName: 'Antigo' }).create()

    await userService.updateProfile({ target: user, fullName: 'Novo' })

    await user.refresh()
    assert.equal(user.fullName, 'Novo')
  })
})
