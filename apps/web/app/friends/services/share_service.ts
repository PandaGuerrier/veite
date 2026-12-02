import { inject } from '@adonisjs/core'
import emitter from '@adonisjs/core/services/emitter'
import { DateTime } from 'luxon'

import FriendshipException from '#friends/exceptions/friendship_exception'
import Share from '#friends/models/share'
import FriendshipService, { displayName } from '#friends/services/friendship_service'
import type { SendShareInput } from '#friends/types/share_service'
import LibraryService from '#movies/services/library_service'
import type User from '#users/models/user'

@inject()
export default class ShareService {
  constructor(
    protected friendships: FriendshipService,
    protected library: LibraryService
  ) {}

  /** Sends a title to some friends, with the sender's own rating of it if any. */
  async send({ sender, recipientUuids, title, message }: SendShareInput): Promise<Share[]> {
    const friends = new Set(await this.friendships.friendUuids(sender))
    const recipients = [...new Set(recipientUuids)].filter((uuid) => friends.has(uuid))
    if (recipients.length === 0) throw new FriendshipException('friends.errors.not_friends')

    const entry = await this.library.find(sender, title)
    const shares = await Share.createMany(
      recipients.map((recipientUuid) => ({
        senderUuid: sender.uuid,
        recipientUuid,
        tmdbId: title.tmdbId,
        mediaType: title.mediaType,
        title: title.title,
        posterPath: title.posterPath,
        releaseYear: title.releaseYear,
        rating: entry?.rating ?? null,
        message: message ?? null,
      }))
    )

    for (const share of shares) {
      emitter.emit('friends:share_sent', { share, senderName: displayName(sender) })
    }
    return shares
  }

  async inbox(user: User, limit = 50) {
    return Share.query()
      .where('recipient_uuid', user.uuid)
      .preload('sender')
      .orderBy('created_at', 'desc')
      .limit(limit)
  }

  async unseenCount(user: User): Promise<number> {
    const [row] = await Share.query()
      .where('recipient_uuid', user.uuid)
      .whereNull('seen_at')
      .count('* as total')
    return Number(row?.$extras.total ?? 0)
  }

  async markSeen(user: User) {
    await Share.query()
      .where('recipient_uuid', user.uuid)
      .whereNull('seen_at')
      .update({ seen_at: DateTime.now().toSQL() })
  }
}
