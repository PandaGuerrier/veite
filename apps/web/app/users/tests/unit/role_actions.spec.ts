import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

import { ALL_PERMISSIONS, PERMISSIONS } from '#users/enums/permission'
import AdminLockoutException from '#users/exceptions/admin_lockout'
import Role from '#users/models/role'
import { UserFactory } from '#users/database/factories/user'
import { ensureBaseRoles, withRole, ROLES } from '#tests/helpers/rbac'
import RoleService from '#users/services/role_service'

const roleService = await app.container.make(RoleService)

test.group('Role actions', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() => ensureBaseRoles())

  test('CreateRole com isDefault move o default para o novo role', async ({ assert }) => {
    const role = await roleService.create({
      name: 'Guest',
      permissions: [],
      isDefault: true,
    })

    const defaults = await Role.query().where('is_default', true)
    assert.deepEqual(
      defaults.map((r) => r.uuid),
      [role.uuid]
    )
  })

  test('UpdateRole nao desmarca o role default', async ({ assert }) => {
    const admin = await UserFactory.create()
    await withRole(admin, ROLES.ADMIN)
    const role = await Role.findByOrFail('name', ROLES.USER)

    await roleService.update({
      target: role,
      name: role.name,
      permissions: [],
      isDefault: false,
      executor: admin,
    })

    await role.refresh()
    assert.isTrue(role.isDefault)
  })

  test('UpdateRole impede retirar manage_roles do proprio role', async ({ assert }) => {
    const admin = await UserFactory.create()
    const role = await withRole(admin, ROLES.ADMIN)

    await assert.rejects(
      () =>
        roleService.update({
          target: role,
          name: role.name,
          permissions: ALL_PERMISSIONS.filter((p) => p !== PERMISSIONS.usersManageRoles),
          executor: admin,
        }),
      AdminLockoutException
    )
  })

  test('DeleteRole impede apagar o unico role que da manage_roles ao executor', async ({
    assert,
  }) => {
    const admin = await UserFactory.create()
    const role = await withRole(admin, ROLES.ADMIN)

    await assert.rejects(
      () => roleService.delete({ target: role, executor: admin }),
      AdminLockoutException
    )
  })

  test('DeleteRole permite apagar se outro role mantem as permissions', async ({ assert }) => {
    const admin = await UserFactory.create()
    const role = await withRole(admin, ROLES.ADMIN)
    const backup = await Role.create({ name: 'Backup', permissions: ALL_PERMISSIONS })
    await admin.assignRole(backup)

    await roleService.delete({ target: role, executor: admin })

    assert.isNull(await Role.find(role.uuid))
  })
})
