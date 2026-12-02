import { PERMISSIONS } from '#users/enums/permission'
import type User from '#users/models/user'

export type GlobalPermissions = {
  manageUsers: boolean
  manageRoles: boolean
  manageAiProviders: boolean
  viewStats: boolean
  manageSubscriptions: boolean
  sendPushes: boolean
}

export const EMPTY_GLOBAL_PERMISSIONS: GlobalPermissions = {
  manageUsers: false,
  manageRoles: false,
  manageAiProviders: false,
  viewStats: false,
  manageSubscriptions: false,
  sendPushes: false,
}

export async function globalPermissions(user: User | undefined): Promise<GlobalPermissions> {
  if (!user) return EMPTY_GLOBAL_PERMISSIONS
  return {
    manageUsers: await user.hasPermission(PERMISSIONS.usersViewList),
    manageRoles: await user.hasPermission(PERMISSIONS.rolesViewList),
    manageAiProviders: await user.hasPermission(PERMISSIONS.aiProvidersViewList),
    viewStats: await user.hasPermission(PERMISSIONS.statsView),
    manageSubscriptions: await user.hasPermission(PERMISSIONS.subscriptionsManage),
    sendPushes: await user.hasPermission(PERMISSIONS.pushBroadcast),
  }
}
