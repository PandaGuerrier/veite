import { generateKeyPairSync, sign } from 'node:crypto'
import { AllyManager } from '@adonisjs/ally'
import app from '@adonisjs/core/services/app'
import emitter from '@adonisjs/core/services/emitter'
import i18nManager from '@adonisjs/i18n/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { signedUrlFor } from '@adonisjs/core/services/url_builder'
import { test } from '@japa/runner'
import sinon from 'sinon'

import MagicLink from '#auth/models/magic_link'
import AuthService from '#auth/services/auth_service'
import User from '#users/models/user'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles } from '#tests/helpers/rbac'

const authService = await app.container.make(AuthService)

async function requestToken(email: string): Promise<string> {
  const fake = emitter.fake(['auth:magic_link_requested'])
  await authService.requestMagicLink({
    email,
    client: 'mobile',
    i18n: i18nManager.locale(i18nManager.defaultLocale),
  })
  const [event] = fake.all()
  emitter.restore()
  return (event.data as { token: string }).token
}

const appleKeys = generateKeyPairSync('rsa', { modulusLength: 2048 })
const appleJwk = { ...appleKeys.publicKey.export({ format: 'jwk' }), kid: 'test-kid' }

function appleIdentityToken(claims: Record<string, unknown> = {}) {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const header = encode({ alg: 'RS256', kid: 'test-kid' })
  const payload = encode({
    iss: 'https://appleid.apple.com',
    aud: 'com.pandaguerrier.moviess',
    exp: Math.floor(Date.now() / 1000) + 600,
    email: 'apple@example.test',
    ...claims,
  })
  const signature = sign('RSA-SHA256', Buffer.from(`${header}.${payload}`), appleKeys.privateKey)
  return `${header}.${payload}.${signature.toString('base64url')}`
}

test.group('API /api/v1/auth (magic link mobile)', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())
  group.each.teardown(() => sinon.restore())

  test('POST /magic-link envia o email com o client mobile', async ({ client, assert }) => {
    const fake = emitter.fake(['auth:magic_link_requested'])

    const response = await client
      .post('/api/v1/auth/magic-link')
      .accept('json')
      .json({ email: 'Mobile@Example.test' })

    response.assertStatus(202)
    response.assertBodyContains({ email: 'mobile@example.test' })

    assert.isNotNull(await MagicLink.findBy('email', 'mobile@example.test'))
    fake.assertEmitted('auth:magic_link_requested', ({ data }) => data.client === 'mobile')
    emitter.restore()
  })

  test('POST /magic-link rejeita email invalido', async ({ client }) => {
    const response = await client
      .post('/api/v1/auth/magic-link')
      .accept('json')
      .json({ email: 'pas-un-email' })

    response.assertStatus(422)
  })

  test('POST /magic-link bloqueia apos 3 envios', async ({ client }) => {
    const email = 'spam-mobile@example.test'
    for (let i = 0; i < 3; i++) {
      await client.post('/api/v1/auth/magic-link').accept('json').json({ email })
    }

    const response = await client.post('/api/v1/auth/magic-link').accept('json').json({ email })

    response.assertStatus(429)
  })

  test('GET do link assinado redireciona para o app sem consumir o token', async ({
    client,
    assert,
  }) => {
    const token = await requestToken('ana@example.test')
    const path = signedUrlFor('api.auth.magic_link.open', { token }, { purpose: 'magic_link' })

    const response = await client.get(path).redirects(0)

    response.assertStatus(302)
    assert.equal(response.header('location'), `moviess://auth/callback?token=${token}`)
    assert.isNotNull(await MagicLink.findByToken(token))
  })

  test('GET do link sem assinatura redireciona com erro', async ({ client, assert }) => {
    const token = await requestToken('ana@example.test')

    const response = await client.get(`/api/v1/auth/magic-link/${token}`).redirects(0)

    assert.equal(response.header('location'), 'moviess://auth/callback?error=invalid_link')
  })

  test('POST /magic-link/verify cria o user e devolve um token', async ({ client, assert }) => {
    const token = await requestToken('novo@example.test')

    const response = await client
      .post('/api/v1/auth/magic-link/verify')
      .accept('json')
      .json({ token })

    response.assertStatus(200)
    const user = await User.findByOrFail('email', 'novo@example.test')
    assert.equal(response.body().data.user.id, user.uuid)
    assert.isFalse(response.body().data.user.profileCompleted)
    assert.isString(response.body().data.token)
    assert.isNull(await MagicLink.findByToken(token))
  })

  test('POST /magic-link/verify com token invalido devolve 401', async ({ client }) => {
    const response = await client
      .post('/api/v1/auth/magic-link/verify')
      .accept('json')
      .json({ token: 'nao-existe' })

    response.assertStatus(401)
  })

  test('GET /me devolve o user autenticado pelo bearer token', async ({ client }) => {
    const user = await UserFactory.create()
    const token = await User.accessTokens.create(user)

    const response = await client
      .get('/api/v1/auth/me')
      .accept('json')
      .bearerToken(token.value!.release())

    response.assertStatus(200)
    response.assertBodyContains({ data: { id: user.uuid, email: user.email } })
  })

  test('GET /me sem token devolve 401', async ({ client }) => {
    const response = await client.get('/api/v1/auth/me').accept('json')

    response.assertStatus(401)
  })

  test('DELETE /session revoga o token', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const token = await User.accessTokens.create(user)

    const response = await client
      .delete('/api/v1/auth/session')
      .accept('json')
      .bearerToken(token.value!.release())

    response.assertStatus(204)
    assert.lengthOf(await User.accessTokens.all(user), 0)
  })

  test('PUT /me escolhe o pseudo', async ({ client, assert }) => {
    const user = await UserFactory.merge({ username: null, fullName: null }).create()
    const token = await User.accessTokens.create(user)

    const response = await client
      .put('/api/v1/auth/me')
      .accept('json')
      .bearerToken(token.value!.release())
      .json({ username: 'Ana.Silva' })

    response.assertStatus(200)
    response.assertBodyContains({ data: { username: 'ana.silva', profileCompleted: true } })
    await user.refresh()
    assert.equal(user.username, 'ana.silva')
    assert.equal(user.fullName, 'ana.silva')
  })

  test('PUT /me recusa um pseudo inválido ou já usado', async ({ client }) => {
    await UserFactory.merge({ username: 'taken' }).create()
    const user = await UserFactory.create()
    const token = await User.accessTokens.create(user).then((t) => t.value!.release())

    for (const username of ['ab', 'avec espace', 'taken']) {
      const response = await client
        .put('/api/v1/auth/me')
        .accept('json')
        .bearerToken(token)
        .json({ username })
      response.assertStatus(422)
    }
  })

  test('POST /apple cria o user a partir do identity token', async ({ client, assert }) => {
    sinon.stub(AuthService.prototype, 'fetchAppleKeys').resolves([appleJwk])

    const response = await client
      .post('/api/v1/auth/apple')
      .accept('json')
      .json({ identityToken: appleIdentityToken(), firstName: 'Ana', lastName: 'Apple' })

    response.assertStatus(200)
    const user = await User.findByOrFail('email', 'apple@example.test')
    assert.equal(user.firstName, 'Ana')
    // The pseudo is still to be chosen in the onboarding.
    assert.isFalse(response.body().data.user.profileCompleted)
    assert.isString(response.body().data.token)
  })

  test('POST /apple rejeita token de outra audience, expirado ou mal assinado', async ({
    client,
  }) => {
    sinon.stub(AuthService.prototype, 'fetchAppleKeys').resolves([appleJwk])
    const valid = appleIdentityToken()
    const tampered = valid.slice(0, -4) + (valid.endsWith('AAAA') ? 'BBBB' : 'AAAA')

    for (const identityToken of [
      appleIdentityToken({ aud: 'com.other.app' }),
      appleIdentityToken({ exp: Math.floor(Date.now() / 1000) - 10 }),
      tampered,
    ]) {
      const response = await client
        .post('/api/v1/auth/apple')
        .accept('json')
        .json({ identityToken })
      response.assertStatus(401)
    }
  })

  test('callback google iniciado pelo app devolve um token para o deep link', async ({
    client,
    assert,
  }) => {
    sinon.stub(AllyManager.prototype, 'use').returns({
      accessDenied: () => false,
      stateMisMatch: () => false,
      hasError: () => false,
      user: async () => ({ email: 'google-mobile@example.test', name: 'Google Mobile' }),
    } as unknown as ReturnType<AllyManager<any>['use']>)

    const response = await client
      .get('/google/callback')
      .withSession({ social_client: 'mobile' })
      .redirects(0)

    const location = new URL(response.header('location')!)
    assert.equal(
      `${location.protocol}//${location.host}${location.pathname}`,
      'moviess://auth/callback'
    )
    const token = location.searchParams.get('token')!
    assert.isNotNull(await MagicLink.findByToken(token))
    assert.isUndefined(response.session().auth_web)
  })
})
