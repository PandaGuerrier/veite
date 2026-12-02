import { randomBytes } from 'node:crypto'
import { inject } from '@adonisjs/core'
import emitter from '@adonisjs/core/services/emitter'
import type { ModelPaginatorContract } from '@adonisjs/lucid/types/model'
import attachmentManager from '@jrmc/adonis-attachment/services/main'
import { DateTime } from 'luxon'

import { USERS_SORT_COLUMN } from '#users/enums/sort'
import EmailChange, { EMAIL_CHANGE_TTL_MINUTES } from '#users/models/email_change'
import Role from '#users/models/role'
import User from '#users/models/user'
import RoleService from '#users/services/role_service'
import type {
  CompleteProfileInput,
  ConfirmEmailChangeInput,
  CreateUserInput,
  DeleteUserInput,
  ImpersonateUserInput,
  InviteUserInput,
  ListUsersFilters,
  ListUsersPagination,
  RequestEmailChangeInput,
  SyncUserRolesInput,
  UpdateAvatarInput,
  UpdateProfileInput,
  UpdateUserInput,
} from '#users/types/user_service'

@inject()
export default class UserService {
  constructor(protected roleService: RoleService) {}

  async list(
    filters: ListUsersFilters = {},
    pag: ListUsersPagination = { page: 1, perPage: 10 }
  ): Promise<ModelPaginatorContract<User>> {
    const query = User.query().preload('roles')

    if (filters.q) {
      const term = `%${filters.q}%`
      query.where((sub) => {
        sub.where('full_name', 'ilike', term).orWhere('email', 'ilike', term)
      })
    }

    if (filters.roles && filters.roles.length > 0) {
      query.whereHas('roles', (rolesQuery) => rolesQuery.whereIn('roles.uuid', filters.roles!))
    }

    // Tiebreaker: without `uuid asc` a shared sorted value can swap pages between requests.
    if (filters.sort) {
      query.orderBy(USERS_SORT_COLUMN[filters.sort], filters.order ?? 'asc')
    } else {
      query.orderBy('created_at', 'desc')
    }
    query.orderBy('uuid', 'asc')

    return query.paginate(pag.page, pag.perPage)
  }

  /** Every account, for pickers that assign someone (e.g. an event's staff). */
  async listOptions(): Promise<User[]> {
    return User.query().orderBy('full_name', 'asc').orderBy('email', 'asc')
  }

  async create(input: CreateUserInput): Promise<User> {
    await this.roleService.requireManageRolesIfEscalating(input.executor, input.roleIds)

    const user = await User.create({ fullName: input.fullName, email: input.email })

    const roles = await Role.query().whereIn('uuid', input.roleIds)
    await user.assignRoles(roles)

    return user
  }

  async update(input: UpdateUserInput): Promise<User> {
    input.target.merge({ fullName: input.fullName, email: input.email })
    await input.target.save()

    // Self-edits go through here too; only require manage-roles when roles actually change.
    const currentRoleIds = (await input.target.related('roles').query()).map((role) => role.uuid)
    const unchanged =
      currentRoleIds.length === input.roleIds.length &&
      input.roleIds.every((id) => currentRoleIds.includes(id))

    if (!unchanged) {
      await this.syncRoles({
        target: input.target,
        desiredRoleIds: input.roleIds,
        executor: input.executor,
      })
    }

    return input.target
  }

  async delete(input: DeleteUserInput): Promise<void> {
    await input.target.delete()
  }

  async invite(input: InviteUserInput): Promise<User> {
    await this.roleService.requireManageRolesIfEscalating(input.executor, [input.roleId])

    const user = await User.create({ email: input.email })

    const role = await Role.findOrFail(input.roleId)
    await user.assignRole(role)

    const translations = {
      subject: input.i18n.t('users.emails.welcome.subject'),
      title: input.i18n.t('users.emails.welcome.title', {
        full_name: user.fullName ?? user.email,
      }),
      subtitle: input.i18n.t('users.emails.welcome.subtitle'),
      actionBtn: input.i18n.t('users.emails.welcome.action_btn'),
      defaultMessage: input.i18n.t('users.emails.welcome.default_message'),
    }

    emitter.emit('user:registered', {
      user,
      translations,
      message: input.description,
    })

    return user
  }

  async impersonate(input: ImpersonateUserInput): Promise<void> {
    input.session.put('originalUserId', input.originalUserId)
    await input.auth.use('web').login(input.impersonated)
  }

  async updateProfile(input: UpdateProfileInput): Promise<User> {
    input.target.fullName = input.fullName
    await input.target.save()
    return input.target
  }

  async completeProfile(input: CompleteProfileInput): Promise<User> {
    input.target.merge({
      username: input.username,
      // The web UI still reads the single full name.
      fullName: input.target.fullName ?? input.username,
    })
    await input.target.save()
    return input.target
  }

  async updateAvatar(input: UpdateAvatarInput): Promise<User> {
    input.target.avatar = await attachmentManager.createFromFile(input.avatar)
    await input.target.save()
    return input.target
  }

  async removeAvatar(target: User): Promise<User> {
    target.avatar = null
    await target.save()
    return target
  }

  async requestEmailChange(input: RequestEmailChangeInput): Promise<void> {
    const token = randomBytes(32).toString('base64url')

    await EmailChange.query().where('user_uuid', input.target.uuid).delete()
    await EmailChange.create({
      userUuid: input.target.uuid,
      email: input.email,
      tokenHash: EmailChange.hashToken(token),
      expiresAt: DateTime.now().plus({ minutes: EMAIL_CHANGE_TTL_MINUTES }),
    })

    const translations = {
      subject: input.i18n.t('users.emails.email_change.subject'),
      title: input.i18n.t('users.emails.email_change.title'),
      subtitle: input.i18n.t('users.emails.email_change.subtitle', {
        minutes: EMAIL_CHANGE_TTL_MINUTES,
      }),
      actionBtn: input.i18n.t('users.emails.email_change.action_btn'),
      defaultMessage: input.i18n.t('users.emails.email_change.default_message'),
    }

    // Sent to the new address: opening the link is what proves the user owns it.
    emitter.emit('user:email_change_requested', { email: input.email, token, translations })
  }

  async confirmEmailChange(input: ConfirmEmailChangeInput): Promise<User | null> {
    const change = await EmailChange.findByToken(input.token)
    if (!change || change.userUuid !== input.target.uuid) return null

    // Single use: delete before applying, even when expired.
    await change.delete()
    if (change.isExpired) return null

    // Someone may have signed up with that address since the request.
    if (await User.findBy('email', change.email)) return null

    input.target.email = change.email
    await input.target.save()
    return input.target
  }

  async syncRoles({ target, desiredRoleIds, executor }: SyncUserRolesInput): Promise<void> {
    await this.roleService.requireManageRoles(executor)

    const roles = await Role.query().whereIn('uuid', desiredRoleIds)

    if (target.uuid === executor.uuid) await this.roleService.assertNoSelfLockout(executor, roles)

    await target.syncRoles(roles)
  }
}
