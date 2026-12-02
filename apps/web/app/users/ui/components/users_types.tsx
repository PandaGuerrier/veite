import type { Data } from '@generated/data'

export type RoleOption = {
  label: string
  value: string
}

export function roleOptions(roles: Data.Users.Role[]): RoleOption[] {
  return roles.map((role) => ({ label: role.name, value: role.id }))
}

export function defaultRoleId(roles: Data.Users.Role[]): string {
  const role = roles.find((r) => r.isDefault) ?? roles[0]
  return role ? role.id : ''
}

export function defaultRoleIds(roles: Data.Users.Role[]): string[] {
  const id = defaultRoleId(roles)
  return id ? [id] : []
}

export function roleNames(roles: { name: string }[]): string {
  return roles.map((role) => role.name).join(', ')
}
