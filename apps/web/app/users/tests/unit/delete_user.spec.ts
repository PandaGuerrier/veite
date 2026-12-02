import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import { UserFactory } from '#users/database/factories/user'
import UserService from '#users/services/user_service'

const userService = await app.container.make(UserService)

test.group('DeleteUser', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('remove o usuario do banco', async ({ db }) => {
    const alvo = await UserFactory.create()

    await userService.delete({ target: alvo })

    await db.assertModelMissing(alvo)
  })
})
