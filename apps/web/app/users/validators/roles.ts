import vine from '@vinejs/vine'

import { ALL_PERMISSIONS } from '#users/enums/permission'
import Role from '#users/models/role'

const permissions = () => vine.array(vine.enum(ALL_PERMISSIONS)).distinct()

export const createRoleValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(191).unique({ table: 'roles', column: 'name' }),
  permissions: permissions(),
  isDefault: vine.boolean().optional(),
})

export const editRoleValidator = vine.withMetaData<{ roleId: string }>().create({
  name: vine
    .string()
    .trim()
    .minLength(2)
    .maxLength(191)
    .unique(async (_, value, field) => {
      const row = await Role.query()
        .where('name', value)
        .whereNot('uuid', field.meta.roleId)
        .first()
      return row ? false : true
    }),
  permissions: permissions(),
  isDefault: vine.boolean().optional(),
})
