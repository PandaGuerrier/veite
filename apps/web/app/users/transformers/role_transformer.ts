import { BaseTransformer } from '@adonisjs/core/transformers'

import type Role from '#users/models/role'

export default class RoleTransformer extends BaseTransformer<Role> {
  toObject() {
    return {
      id: this.resource.uuid,
      name: this.resource.name,
      isDefault: this.resource.isDefault,
    }
  }

  forList() {
    return {
      ...this.toObject(),
      permissions: this.resource.permissions,
      usersCount: Number(this.resource.$extras.users_count ?? 0),
    }
  }

  forEdit() {
    return {
      ...this.toObject(),
      permissions: this.resource.permissions,
    }
  }
}
