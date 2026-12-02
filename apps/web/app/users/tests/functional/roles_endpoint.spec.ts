import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import { PERMISSIONS } from '#users/enums/permission'
import { UserFactory } from '#users/database/factories/user'
import Role from '#users/models/role'
import { assertForbiddenRedirect } from '#tests/helpers/http'
import { ensureBaseRoles, withRole, ROLES } from '#tests/helpers/rbac'

test.group('Endpoint /roles', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  test('GET /roles sem auth redireciona para login', async ({ client, assert }) => {
    const response = await client.get('/roles').redirects(0)
    response.assertStatus(302)
    assert.equal(response.header('location'), '/login')
  })

  test('GET /roles como user comum eh barrado', async ({ client }) => {
    const user = await UserFactory.create()
    await withRole(user, ROLES.USER)

    const response = await client.get('/roles').loginAs(user).redirects(0)
    assertForbiddenRedirect(response)
  })

  test('GET /roles como admin lista os roles com contagem de users', async ({ client, assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)

    const response = await client.get('/roles').loginAs(admin).withInertia()
    response.assertStatus(200)
    response.assertInertiaComponent('users/roles/index')

    const adminRow = response.inertiaProps.roles.find(
      (role: { name: string }) => role.name === ROLES.ADMIN
    )
    assert.equal(adminRow.usersCount, 1)
  })

  test('POST /roles cria um role com permissions', async ({ client, assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)

    const response = await client
      .post('/roles')
      .loginAs(admin)
      .withCsrfToken()
      .json({ name: 'Moderator', permissions: [PERMISSIONS.usersViewList] })
      .redirects(0)

    response.assertStatus(302)
    const role = await Role.findByOrFail('name', 'Moderator')
    assert.deepEqual(role.permissions, [PERMISSIONS.usersViewList])
    assert.isFalse(role.isDefault)
  })

  test('POST /roles rejeita permission desconhecida', async ({ client }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)

    const response = await client
      .post('/roles')
      .loginAs(admin)
      .withCsrfToken()
      .header('accept', 'application/json')
      .json({ name: 'Hacker', permissions: ['everything.all'] })

    response.assertStatus(422)
  })

  test('POST /roles como user comum eh barrado', async ({ client, assert }) => {
    const user = await UserFactory.create()
    await withRole(user, ROLES.USER)

    const response = await client
      .post('/roles')
      .loginAs(user)
      .withCsrfToken()
      .json({ name: 'Moderator', permissions: [] })
      .redirects(0)

    assertForbiddenRedirect(response)
    assert.isNull(await Role.findBy('name', 'Moderator'))
  })

  test('PUT /roles/:id atualiza nome e permissions', async ({ client, assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)
    const role = await Role.create({ name: 'Editor', permissions: [] })

    const response = await client
      .put(`/roles/${role.uuid}`)
      .loginAs(admin)
      .withCsrfToken()
      .json({ name: 'Senior Editor', permissions: [PERMISSIONS.usersUpdate] })
      .redirects(0)

    response.assertStatus(302)
    await role.refresh()
    assert.equal(role.name, 'Senior Editor')
    assert.deepEqual(role.permissions, [PERMISSIONS.usersUpdate])
  })

  test('DELETE /roles/:id remove um role', async ({ client, assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)
    const role = await Role.create({ name: 'Temp', permissions: [] })

    const response = await client
      .delete(`/roles/${role.uuid}`)
      .loginAs(admin)
      .withCsrfToken()
      .redirects(0)

    response.assertStatus(302)
    assert.isNull(await Role.find(role.uuid))
  })

  test('DELETE /roles/:id nao remove o role default', async ({ client, assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)
    const role = await Role.findByOrFail('name', ROLES.USER)

    const response = await client
      .delete(`/roles/${role.uuid}`)
      .loginAs(admin)
      .withCsrfToken()
      .redirects(0)

    assertForbiddenRedirect(response)
    assert.isNotNull(await Role.find(role.uuid))
  })
})
