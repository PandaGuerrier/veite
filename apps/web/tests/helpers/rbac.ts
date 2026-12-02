import { UserFactory } from '#users/database/factories/user'
import { ALL_PERMISSIONS, type Permission } from '#users/enums/permission'
import Role from '#users/models/role'
import User from '#users/models/user'

// Test fixtures only — roles are data, the app never references them by name.
export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
} as const

type RoleName = (typeof ROLES)[keyof typeof ROLES]

// Call after `wrapInGlobalTransaction` — otherwise the seeded rows leak.
export async function ensureBaseRoles(): Promise<void> {
  const admin = await Role.updateOrCreate({ name: ROLES.ADMIN }, { permissions: ALL_PERMISSIONS })
  await admin.syncPermissions(ALL_PERMISSIONS)
  await Role.updateOrCreate({ name: ROLES.USER }, { permissions: [], isDefault: true })
}

export async function roleId(name: string): Promise<string> {
  const role = await Role.findByOrFail('name', name)
  return role.uuid
}

export async function withRole(user: User, roleName: RoleName): Promise<Role> {
  const role = await Role.firstOrCreate({ name: roleName }, { permissions: [] })
  await user.assignRole(role)
  return role
}

export async function withPermissions(
  user: User,
  roleName: string,
  permissions: Permission[]
): Promise<Role> {
  const role = await Role.firstOrCreate({ name: roleName }, { permissions })
  await role.syncPermissions(permissions)
  await user.assignRole(role)
  return role
}

// Idempotent: reuses the row if a prior run left it behind, overwrites name + role.
export async function ensureUser(input: {
  email: string
  fullName?: string
  role?: RoleName
}): Promise<User> {
  const existing = await User.query().where('email', input.email).first()

  const user = existing
    ? await existing.merge({ fullName: input.fullName ?? existing.fullName }).save()
    : await UserFactory.merge({ email: input.email, fullName: input.fullName }).create()

  if (input.role) await withRole(user, input.role)

  return user
}
