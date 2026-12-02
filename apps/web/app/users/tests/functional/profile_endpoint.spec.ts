import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import User from '#users/models/user'
import { UserFactory } from '#users/database/factories/user'

test.group('Endpoint PUT /settings/profile', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('atualiza fullName', async ({ client, assert }) => {
    const user = await UserFactory.merge({ fullName: 'Antes' }).create()

    const response = await client
      .put('/settings/profile')
      .loginAs(user)
      .withCsrfToken()
      .redirects(0)
      .json({ fullName: 'Depois' })

    response.assertStatus(302)
    assert.equal(response.header('location'), '/settings')

    const refreshed = await User.findOrFail(user.uuid)
    assert.equal(refreshed.fullName, 'Depois')
  })

  test('sem auth redireciona para login e nao muda ninguem', async ({ client, assert }) => {
    const user = await UserFactory.merge({ fullName: 'Original' }).create()

    const response = await client
      .put('/settings/profile')
      .withCsrfToken()
      .redirects(0)
      .json({ fullName: 'Alterado' })

    response.assertStatus(302)
    assert.equal(response.header('location'), '/login')

    await user.refresh()
    assert.equal(user.fullName, 'Original')
  })

  test('rejeita fullName curto (422) e mantem estado', async ({ client, assert }) => {
    const user = await UserFactory.merge({ fullName: 'Nome Original' }).create()

    const response = await client
      .put('/settings/profile')
      .loginAs(user)
      .withCsrfToken()
      .accept('json')
      .redirects(0)
      .json({ fullName: 'ab' })

    response.assertStatus(422)

    await user.refresh()
    assert.equal(user.fullName, 'Nome Original')
  })
})
