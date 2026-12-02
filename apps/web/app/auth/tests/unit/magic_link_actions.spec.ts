import app from '@adonisjs/core/services/app'
import emitter from '@adonisjs/core/services/emitter'
import i18nManager from '@adonisjs/i18n/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

import MagicLink from '#auth/models/magic_link'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles, ROLES } from '#tests/helpers/rbac'
import AuthService from '#auth/services/auth_service'

const authService = await app.container.make(AuthService)

const i18n = () => i18nManager.locale(i18nManager.defaultLocale)

async function requestToken(email: string): Promise<string> {
  const fake = emitter.fake(['auth:magic_link_requested'])
  await authService.requestMagicLink({ email, i18n: i18n() })
  const [event] = fake.all()
  emitter.restore()
  return (event.data as { token: string }).token
}

test.group('RequestMagicLink', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('emite o evento e guarda so o hash do token', async ({ assert }) => {
    const token = await requestToken('ana@example.test')

    const link = await MagicLink.findByOrFail('email', 'ana@example.test')
    assert.notEqual(link.tokenHash, token)
    assert.equal(link.tokenHash, MagicLink.hashToken(token))
    assert.isTrue(link.expiresAt > DateTime.now())
  })

  test('um novo pedido invalida o link anterior', async ({ assert }) => {
    const first = await requestToken('ana@example.test')
    const second = await requestToken('ana@example.test')

    assert.isNull(await MagicLink.findByToken(first))
    assert.isNotNull(await MagicLink.findByToken(second))
  })

  test('nao cria o user antes do clique', async ({ db }) => {
    await requestToken('fantasma@example.test')

    await db.assertMissing('users', { email: 'fantasma@example.test' })
  })
})

test.group('ConsumeMagicLink', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  test('cria o user com o role default no primeiro clique', async ({ assert }) => {
    const token = await requestToken('novo@example.test')

    const user = await authService.consumeMagicLink({ token })

    assert.equal(user?.email, 'novo@example.test')
    assert.deepEqual(await user!.getRoleNames(), [ROLES.USER])
  })

  test('reusa o user existente', async ({ assert }) => {
    const existente = await UserFactory.merge({ email: 'existe@example.test' }).create()
    const token = await requestToken('existe@example.test')

    const user = await authService.consumeMagicLink({ token })

    assert.equal(user?.uuid, existente.uuid)
  })

  test('o token so serve uma vez', async ({ assert }) => {
    const token = await requestToken('ana@example.test')

    assert.isNotNull(await authService.consumeMagicLink({ token }))
    assert.isNull(await authService.consumeMagicLink({ token }))
  })

  test('token expirado eh recusado e apagado', async ({ assert }) => {
    const token = await requestToken('ana@example.test')
    await MagicLink.query()
      .where('email', 'ana@example.test')
      .update({ expiresAt: DateTime.now().minus({ minutes: 1 }).toSQL() })

    assert.isNull(await authService.consumeMagicLink({ token }))
    assert.isNull(await MagicLink.findByToken(token))
  })

  test('token desconhecido retorna null', async ({ assert }) => {
    assert.isNull(await authService.consumeMagicLink({ token: 'nao-existe' }))
  })
})
