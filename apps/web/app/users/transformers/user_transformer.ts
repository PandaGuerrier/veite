import { BaseTransformer } from '@adonisjs/core/transformers'

import type User from '#users/models/user'

export default class UserTransformer extends BaseTransformer<User> {
  toObject() {
    return {
      id: this.resource.uuid,
      fullName: this.resource.fullName,
      username: this.resource.username,
      email: this.resource.email,
    }
  }

  forSharedProps() {
    return this.toObject()
  }

  forList() {
    return {
      ...this.toObject(),
      roles: this.roleRefs(),
      createdAt: this.resource.createdAt.toISO()!,
    }
  }

  forEdit() {
    return {
      ...this.toObject(),
      roles: this.roleRefs(),
    }
  }

  forDashboard() {
    return {
      ...this.toObject(),
      roles: this.roleRefs(),
      createdAt: this.resource.createdAt.toISO()!,
    }
  }

  forProfile() {
    return this.toObject()
  }

  forAccount() {
    return {
      ...this.toObject(),
      firstName: this.resource.firstName,
      lastName: this.resource.lastName,
      companyName: this.resource.companyName,
      avatarUrl: this.resource.avatar?.url ?? null,
      profileCompleted: !!this.resource.username,
      tasteCompleted: !!this.resource.tasteCompletedAt,
    }
  }

  private roleRefs() {
    return this.resource.preloadedRoles.map((role) => ({ id: role.uuid, name: role.name }))
  }
}
