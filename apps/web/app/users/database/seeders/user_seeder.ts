import { BaseSeeder } from '@adonisjs/lucid/seeders'

import Role from '#users/models/role'
import User from '#users/models/user'

import { ALL_PERMISSIONS } from '#users/enums/permission'

// Bootstrap data only: roles are managed from /roles afterwards.
export default class UserSeeder extends BaseSeeder {
  async run() {
    const adminRole = await Role.updateOrCreate({ name: 'Admin' }, { permissions: ALL_PERMISSIONS })

    await Role.firstOrCreate({ name: 'Member' }, { permissions: [], isDefault: true })

    const admin = await User.updateOrCreate(
      { email: 'jules.lofficial@efrei.net' },
      { fullName: 'Administrator' }
    )

    await admin.assignRole(adminRole)
  }
}
