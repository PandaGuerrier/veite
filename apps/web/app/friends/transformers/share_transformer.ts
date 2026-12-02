import { BaseTransformer } from '@adonisjs/core/transformers'

import FriendTransformer from '#friends/transformers/friend_transformer'
import type Share from '#friends/models/share'

export default class ShareTransformer extends BaseTransformer<Share> {
  toObject() {
    return {
      id: this.resource.uuid,
      tmdbId: this.resource.tmdbId,
      mediaType: this.resource.mediaType,
      title: this.resource.title,
      posterPath: this.resource.posterPath,
      releaseYear: this.resource.releaseYear,
      rating: this.resource.rating,
      message: this.resource.message,
      seen: this.resource.seenAt !== null,
      createdAt: this.resource.createdAt.toISO()!,
    }
  }

  forInbox() {
    return {
      ...this.toObject(),
      sender: new FriendTransformer(this.resource.sender).toObject(),
    }
  }
}
