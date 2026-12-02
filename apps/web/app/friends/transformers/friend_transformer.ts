import { BaseTransformer } from '@adonisjs/core/transformers'

import { displayName } from '#friends/services/friendship_service'
import type User from '#users/models/user'

// A friend as others see them: never their email.
export default class FriendTransformer extends BaseTransformer<User> {
  toObject() {
    return {
      id: this.resource.uuid,
      name: displayName(this.resource),
      username: this.resource.username,
      avatarUrl: this.resource.avatar?.url ?? null,
    }
  }
}
