import type { Permission } from '#users/enums/permission'
import type Role from '#users/models/role'
import type User from '#users/models/user'

export interface CreateRoleInput {
  name: string
  permissions: Permission[]
  isDefault?: boolean
}

export interface UpdateRoleInput extends CreateRoleInput {
  target: Role
  executor: User
}

export interface DeleteRoleInput {
  target: Role
  executor: User
}
