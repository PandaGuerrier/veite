import type { HttpContext } from '@adonisjs/core/http'
import type { MultipartFile } from '@adonisjs/core/bodyparser'
import type { I18n } from '@adonisjs/i18n'

import type { SortDirection, UsersSortBy } from '#users/enums/sort'
import type User from '#users/models/user'

export interface ListUsersFilters {
  q?: string
  roles?: string[]
  sort?: UsersSortBy
  order?: SortDirection
}

export interface ListUsersPagination {
  page: number
  perPage: number
}

export interface CreateUserInput {
  fullName: string
  email: string
  roleIds: string[]
  executor: User
}

export interface UpdateUserInput extends CreateUserInput {
  target: User
}

export interface DeleteUserInput {
  target: User
}

export interface InviteUserInput {
  email: string
  roleId: string
  description?: string
  executor: User
  i18n: I18n
}

export interface ImpersonateUserInput {
  impersonated: User
  originalUserId: string
  session: HttpContext['session']
  auth: HttpContext['auth']
}

export interface UpdateProfileInput {
  target: User
  fullName: string
}

export interface CompleteProfileInput {
  target: User
  username: string
}

export interface UpdateAvatarInput {
  target: User
  avatar: MultipartFile
}

export interface RequestEmailChangeInput {
  target: User
  email: string
  i18n: I18n
}

export interface ConfirmEmailChangeInput {
  target: User
  token: string
}

export interface SyncUserRolesInput {
  target: User
  desiredRoleIds: string[]
  executor: User
}
