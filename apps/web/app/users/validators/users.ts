import vine from '@vinejs/vine'

import { baseSearchValidator } from '#common/validators/search'

import User from '#users/models/user'
import { SORT_DIRECTIONS, USERS_SORT_BY } from '#users/enums/sort'

const roleId = () => vine.string().uuid().exists({ table: 'roles', column: 'uuid' })
const roleIds = () => vine.array(roleId()).minLength(1).distinct()

export const createUserValidator = vine.create({
  fullName: vine.string().trim().minLength(3).maxLength(255),
  email: vine.string().email().toLowerCase().trim().unique({ table: 'users', column: 'email' }),
  roleIds: roleIds(),
})

export const editUserValidator = vine.withMetaData<{ userId: string }>().create({
  fullName: vine.string().trim().minLength(3).maxLength(255),
  email: vine
    .string()
    .email()
    .toLowerCase()
    .trim()
    .unique(async (_, value, field) => {
      const row = await User.query()
        .where('email', value)
        .whereNot('uuid', field.meta.userId)
        .first()
      return row ? false : true
    }),
  roleIds: roleIds(),
})

export const listUserValidator = vine.create({
  ...baseSearchValidator.getProperties(),
  roles: vine.array(vine.string().uuid()).optional(),
  sort: vine.enum(USERS_SORT_BY).optional(),
  order: vine.enum(SORT_DIRECTIONS).optional(),
})

export const inviteUserValidator = vine.create({
  email: vine.string().email().toLowerCase().trim().unique({ table: 'users', column: 'email' }),
  description: vine.string().trim().optional(),
  roleId: roleId(),
})

export const updateProfileValidator = vine.create({
  fullName: vine.string().trim().minLength(3).maxLength(255),
})

/** 3–20 lowercase letters, digits, dots or underscores. */
export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/

export const completeProfileValidator = vine.withMetaData<{ userId: string }>().create({
  username: vine
    .string()
    .trim()
    .toLowerCase()
    .regex(USERNAME_PATTERN)
    .unique(async (_, value, field) => {
      const row = await User.query()
        .where('username', value)
        .whereNot('uuid', field.meta.userId)
        .first()
      return !row
    }),
})

export const updateAvatarValidator = vine.create({
  avatar: vine.file({ extnames: ['jpg', 'jpeg', 'png', 'webp'], size: '5mb' }),
})

export const requestEmailChangeValidator = vine.create({
  email: vine
    .string()
    .email()
    .toLowerCase()
    .trim()
    .maxLength(254)
    .unique({ table: 'users', column: 'email' }),
})

export const verifyEmailChangeValidator = vine.create({
  token: vine.string().trim().maxLength(255),
})
