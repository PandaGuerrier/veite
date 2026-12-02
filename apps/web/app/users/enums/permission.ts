export const PERMISSIONS = {
  usersViewList: 'users.view_list',
  usersCreate: 'users.create',
  usersUpdate: 'users.update',
  usersDelete: 'users.delete',
  usersInvite: 'users.invite',
  usersImpersonate: 'users.impersonate',
  usersManageRoles: 'users.manage_roles',
  rolesViewList: 'roles.view_list',
  rolesCreate: 'roles.create',
  rolesUpdate: 'roles.update',
  rolesDelete: 'roles.delete',
  aiProvidersViewList: 'ai_providers.view_list',
  aiProvidersCreate: 'ai_providers.create',
  aiProvidersUpdate: 'ai_providers.update',
  aiProvidersDelete: 'ai_providers.delete',
  aiGenerateFree: 'ai.generate_free',
  statsView: 'stats.view',
  subscriptionsManage: 'subscriptions.manage',
  pushBroadcast: 'push.broadcast',
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

const PERMISSION_VALUES = new Set<string>(Object.values(PERMISSIONS))

export function isPermission(value: string): value is Permission {
  return PERMISSION_VALUES.has(value)
}

export const ALL_PERMISSIONS = Object.values(PERMISSIONS) as Permission[]
