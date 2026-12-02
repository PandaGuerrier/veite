import app from '@adonisjs/core/services/app'
import emitter from '@adonisjs/core/services/emitter'
import i18nManager from '@adonisjs/i18n/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { signedUrlFor } from '@adonisjs/core/services/url_builder'
import { test } from '@japa/runner'

import { returnToKey } from '#auth/middleware/auth_middleware'
import MagicLink from '#auth/models/magic_link'
import User from '#users/models/user'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles } from '#tests/helpers/rbac'
import AuthService from '#auth/services/auth_service'

const authService = await app.container.make(AuthService)

async function requestToken(email: string): Promise<string> {
  const fake = emitter.fake(['auth:magic_link_requested'])
  await authService.requestMagicLink({
    email,
    i18n: i18nManager.locale(i18nManager.defaultLocale),
  })
  const [event] = fake.all()
  emitter.restore()
  return (event.data as { token: string }).token
}

function signedPath(token: string) {
  return signedUrlFor('auth.magic_link.show', { token }, { purpose: 'magic_link' })
}

test.group('Endpoint /login (magic link)', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  test('GET /login renderiza a pagina de login', async ({ client }) => {
    const response = await client.get('/login').withInertia()

    response.assertStatus(200)
    response.assertInertiaComponent('auth/sign_in')
  })

  test('POST /login envia o email e redireciona para check-email', async ({ client, assert }) => {
    const fake = emitter.fake(['auth:magic_link_requested'])

    const response = await client
      .post('/login')
      .withCsrfToken()
      .redirects(0)
      .json({ email: 'Envio@Example.test' })

    response.assertStatus(302)
    assert.equal(response.header('location'), '/login/check-email')
    response.assertFlashMessage('magicLinkEmail', 'envio@example.test')

    await MagicLink.findByOrFail('email', 'envio@example.test')
    fake.assertEmitted(
      'auth:magic_link_requested',
      ({ data }) => data.email === 'envio@example.test'
    )
    emitter.restore()
  })

  test('POST /login rejeita email invalido', async ({ client }) => {
    const response = await client
      .post('/login')
      .withCsrfToken()
      .accept('json')
      .json({ email: 'pas-un-email' })

    response.assertStatus(422)
  })

  test('POST /login bloqueia apos 3 envios', async ({ client, assert }) => {
    const email = 'spam@example.test'
    for (let i = 0; i < 3; i++) {
      await client.post('/login').withCsrfToken().redirects(0).json({ email })
    }

    const response = await client.post('/login').withCsrfToken().redirects(0).json({ email })

    assert.equal(response.header('location'), '/login')
    assert.isNotNull(response.flashMessages().error)
  })

  test('GET /login/check-email sem flash volta para /login', async ({ client, assert }) => {
    const response = await client.get('/login/check-email').redirects(0)

    response.assertStatus(302)
    assert.equal(response.header('location'), '/login')
  })

  test('GET do link assinado mostra a confirmacao sem consumir o token', async ({
    client,
    assert,
  }) => {
    const token = await requestToken('ana@example.test')

    const response = await client.get(signedPath(token)).withInertia()

    response.assertStatus(200)
    response.assertInertiaComponent('auth/magic_link')
    response.assertInertiaPropsContains({ token, email: 'ana@example.test' })
    assert.isNotNull(await MagicLink.findByToken(token))
  })

  test('GET do link sem assinatura mostra o estado invalido', async ({ client }) => {
    const token = await requestToken('ana@example.test')

    const response = await client.get(`/login/link/${token}`).withInertia()

    response.assertInertiaPropsContains({ token: null, email: null })
  })

  test('POST do link autentica, cria o user e vai pro /dashboard', async ({ client, assert }) => {
    const token = await requestToken('novo@example.test')

    const response = await client.post(`/login/link/${token}`).withCsrfToken().redirects(0)

    response.assertStatus(302)
    assert.equal(response.header('location'), '/dashboard')

    const user = await User.findByOrFail('email', 'novo@example.test')
    assert.equal(response.session().auth_web, user.uuid)
    assert.isNull(await MagicLink.findByToken(token))
  })

  test('POST do link respeita returnTo interno', async ({ client, assert }) => {
    await UserFactory.merge({ email: 'ana@example.test' }).create()
    const token = await requestToken('ana@example.test')

    const response = await client
      .post(`/login/link/${token}`)
      .withCsrfToken()
      .withSession({ [returnToKey]: '/settings' })
      .redirects(0)

    assert.equal(response.header('location'), '/settings')
  })

  test('POST do link descarta returnTo externo', async ({ client, assert }) => {
    const token = await requestToken('ana@example.test')

    const response = await client
      .post(`/login/link/${token}`)
      .withCsrfToken()
      .withSession({ [returnToKey]: 'http://evil.example/steal' })
      .redirects(0)

    assert.equal(response.header('location'), '/dashboard')
  })

  test('POST com token invalido nao autentica', async ({ client, assert }) => {
    const response = await client.post('/login/link/nao-existe').withCsrfToken().redirects(0)

    response.assertStatus(302)
    assert.equal(response.header('location'), '/login')
    assert.isUndefined(response.session().auth_web)
  })
})
