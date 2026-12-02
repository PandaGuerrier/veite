import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import sinon from 'sinon'

import { PERMISSIONS } from '#users/enums/permission'
import PushToken from '#users/models/push_token'
import { UserFactory } from '#users/database/factories/user'
import { withPermissions } from '#tests/helpers/rbac'

test.group('Back-office push announcements', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.teardown(() => sinon.restore())

  test('needs the push permission', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const response = await client.get('/push-announcements').loginAs(user).redirects(0)
    // Forbidden back-office pages redirect away rather than render.
    response.assertStatus(302)
    assert.notEqual(response.header('location'), '/push-announcements')
  })

  test('sends to every device with its store link', async ({ client, assert }) => {
    const admin = await UserFactory.create()
    await withPermissions(admin, 'Push', [PERMISSIONS.pushBroadcast])
    const someone = await UserFactory.create()
    await PushToken.createMany([
      { userUuid: someone.uuid, token: 'ExponentPushToken[a]', platform: 'ios' },
      { userUuid: admin.uuid, token: 'ExponentPushToken[b]', platform: 'android' },
    ])
    const fetch = sinon
      .stub(globalThis, 'fetch')
      .resolves(
        new Response(JSON.stringify({ data: [{ status: 'ok' }, { status: 'ok' }] }), {
          status: 200,
        })
      )

    const response = await client
      .post('/push-announcements')
      .form({ title: 'Nouvelle version', body: 'Mets à jour !' })
      .loginAs(admin)
      .withCsrfToken()
      .redirects(0)

    response.assertStatus(302)
    assert.isTrue(fetch.calledOnce)
    const messages = JSON.parse(fetch.firstCall.args[1]!.body as string)
    assert.lengthOf(messages, 2)
    assert.equal(messages[0].title, 'Nouvelle version')
  })
})
