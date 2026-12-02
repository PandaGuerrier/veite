import drive from '@adonisjs/drive/services/main'
import app from '@adonisjs/core/services/app'
import emitter from '@adonisjs/core/services/emitter'
import i18nManager from '@adonisjs/i18n/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { signedUrlFor } from '@adonisjs/core/services/url_builder'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import sharp from 'sharp'

import EmailChange from '#users/models/email_change'
import User from '#users/models/user'
import UserService from '#users/services/user_service'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles } from '#tests/helpers/rbac'

const userService = await app.container.make(UserService)

const png = () =>
  sharp({ create: { width: 8, height: 8, channels: 3, background: '#ff0000' } })
    .png()
    .toBuffer()

async function bearer(user: User) {
  const token = await User.accessTokens.create(user)
  return token.value!.release()
}

async function requestToken(user: User, email: string): Promise<string> {
  const fake = emitter.fake(['user:email_change_requested'])
  await userService.requestEmailChange({
    target: user,
    email,
    i18n: i18nManager.locale(i18nManager.defaultLocale),
  })
  const [event] = fake.all()
  emitter.restore()
  return (event.data as { token: string }).token
}

test.group('API /api/v1/account (mobile)', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())
  group.each.setup(() => {
    drive.fake('fs')
    return () => drive.restore('fs')
  })

  test('les routes du compte exigent un token', async ({ client }) => {
    const avatar = await client.delete('/api/v1/account/avatar').accept('json')
    avatar.assertStatus(401)

    const email = await client
      .post('/api/v1/account/email')
      .accept('json')
      .json({ email: 'x@example.test' })
    email.assertStatus(401)
  })

  test('PUT /account/avatar enregistre la photo et renvoie son url', async ({ client, assert }) => {
    const user = await UserFactory.create()

    const response = await client
      .put('/api/v1/account/avatar')
      .accept('json')
      .bearerToken(await bearer(user))
      .file('avatar', await png(), { filename: 'me.png' })

    response.assertStatus(200)
    assert.isString(response.body().data.avatarUrl)
    await user.refresh()
    assert.isNotNull(user.avatar)
  })

  test('PUT /account/avatar refuse un fichier qui n’est pas une image', async ({ client }) => {
    const user = await UserFactory.create()

    const response = await client
      .put('/api/v1/account/avatar')
      .accept('json')
      .bearerToken(await bearer(user))
      .file('avatar', Buffer.from('%PDF-1.4'), { filename: 'cv.pdf' })

    response.assertStatus(422)
  })

  test('DELETE /account/avatar retire la photo', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const token = await bearer(user)
    await client
      .put('/api/v1/account/avatar')
      .accept('json')
      .bearerToken(token)
      .file('avatar', await png(), { filename: 'me.png' })

    const response = await client.delete('/api/v1/account/avatar').accept('json').bearerToken(token)

    response.assertStatus(200)
    assert.isNull(response.body().data.avatarUrl)
    await user.refresh()
    assert.isNull(user.avatar)
  })

  test('DELETE /account supprime le compte et révoque le token', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const token = await bearer(user)

    const response = await client.delete('/api/v1/account').accept('json').bearerToken(token)

    response.assertStatus(204)
    assert.isNull(await User.find(user.uuid))
    const after = await client.delete('/api/v1/account').accept('json').bearerToken(token)
    after.assertStatus(401)
  })

  test('POST /account/email envoie le lien à la nouvelle adresse sans changer l’email', async ({
    client,
    assert,
  }) => {
    const user = await UserFactory.merge({ email: 'avant@example.test' }).create()
    const fake = emitter.fake(['user:email_change_requested'])

    const response = await client
      .post('/api/v1/account/email')
      .accept('json')
      .bearerToken(await bearer(user))
      .json({ email: 'Apres@Example.test' })

    response.assertStatus(202)
    response.assertBodyContains({ email: 'apres@example.test' })
    fake.assertEmitted('user:email_change_requested', ({ data }) => {
      return data.email === 'apres@example.test'
    })
    emitter.restore()
    await user.refresh()
    assert.equal(user.email, 'avant@example.test')
  })

  test('POST /account/email refuse une adresse déjà utilisée', async ({ client }) => {
    const user = await UserFactory.create()
    await UserFactory.merge({ email: 'pris@example.test' }).create()

    const response = await client
      .post('/api/v1/account/email')
      .accept('json')
      .bearerToken(await bearer(user))
      .json({ email: 'pris@example.test' })

    response.assertStatus(422)
  })

  test('GET du lien signé redirige vers l’app sans consommer le token', async ({
    client,
    assert,
  }) => {
    const user = await UserFactory.create()
    const token = await requestToken(user, 'nouveau@example.test')
    const path = signedUrlFor('api.email_change.open', { token }, { purpose: 'email_change' })

    const response = await client.get(path).redirects(0)

    response.assertStatus(302)
    assert.equal(response.header('location'), `moviess://confirm-email?token=${token}`)
    assert.isNotNull(await EmailChange.findByToken(token))
  })

  test('GET du lien sans signature redirige avec une erreur', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const token = await requestToken(user, 'nouveau@example.test')

    const response = await client.get(`/api/v1/account/email/${token}`).redirects(0)

    assert.equal(response.header('location'), 'moviess://confirm-email?error=invalid_link')
  })

  test('POST /account/email/verify applique la nouvelle adresse une seule fois', async ({
    client,
    assert,
  }) => {
    const user = await UserFactory.create()
    const bearerToken = await bearer(user)
    const token = await requestToken(user, 'nouveau@example.test')

    const response = await client
      .post('/api/v1/account/email/verify')
      .accept('json')
      .bearerToken(bearerToken)
      .json({ token })

    response.assertStatus(200)
    assert.equal(response.body().data.email, 'nouveau@example.test')

    const replay = await client
      .post('/api/v1/account/email/verify')
      .accept('json')
      .bearerToken(bearerToken)
      .json({ token })
    replay.assertStatus(422)
  })

  test('POST /account/email/verify refuse le token d’un autre compte', async ({
    client,
    assert,
  }) => {
    const owner = await UserFactory.create()
    const other = await UserFactory.create()
    const token = await requestToken(owner, 'nouveau@example.test')

    const response = await client
      .post('/api/v1/account/email/verify')
      .accept('json')
      .bearerToken(await bearer(other))
      .json({ token })

    response.assertStatus(422)
    await other.refresh()
    assert.notEqual(other.email, 'nouveau@example.test')
  })

  test('POST /account/email/verify refuse un token expiré', async ({ client }) => {
    const user = await UserFactory.create()
    const token = await requestToken(user, 'nouveau@example.test')
    await EmailChange.query()
      .where('user_uuid', user.uuid)
      .update({ expiresAt: DateTime.now().minus({ minutes: 1 }).toSQL() })

    const response = await client
      .post('/api/v1/account/email/verify')
      .accept('json')
      .bearerToken(await bearer(user))
      .json({ token })

    response.assertStatus(422)
  })

  test('POST /account/email/verify refuse une adresse prise entre-temps', async ({ client }) => {
    const user = await UserFactory.create()
    const token = await requestToken(user, 'nouveau@example.test')
    await UserFactory.merge({ email: 'nouveau@example.test' }).create()

    const response = await client
      .post('/api/v1/account/email/verify')
      .accept('json')
      .bearerToken(await bearer(user))
      .json({ token })

    response.assertStatus(422)
  })
})
