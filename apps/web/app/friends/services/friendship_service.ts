import emitter from '@adonisjs/core/services/emitter'
import { DateTime } from 'luxon'

import FriendshipException from '#friends/exceptions/friendship_exception'
import Friendship from '#friends/models/friendship'
import type { FriendshipsOverview, RequestFriendshipInput } from '#friends/types/friendship_service'
import User from '#users/models/user'

export function displayName(user: User) {
  return user.username ?? user.fullName ?? user.email.split('@')[0]
}

export default class FriendshipService {
  /** Accepted, received and sent requests of `user`, the other side preloaded. */
  async overview(user: User): Promise<FriendshipsOverview> {
    const rows = await Friendship.query()
      .where((query) =>
        query.where('requester_uuid', user.uuid).orWhere('addressee_uuid', user.uuid)
      )
      .preload('requester')
      .preload('addressee')
      .orderBy('updated_at', 'desc')

    const overview: FriendshipsOverview = { friends: [], incoming: [], outgoing: [] }
    for (const row of rows) {
      const other = row.friendOf(user.uuid)
      if (row.status === 'accepted') {
        overview.friends.push({
          friendshipUuid: row.uuid,
          user: other,
          since: (row.acceptedAt ?? row.createdAt).toISO()!,
        })
      } else if (row.addresseeUuid === user.uuid) {
        overview.incoming.push({ friendshipUuid: row.uuid, user: other })
      } else {
        overview.outgoing.push({ friendshipUuid: row.uuid, user: other })
      }
    }
    return overview
  }

  async friendUuids(user: User): Promise<string[]> {
    const rows = await Friendship.query()
      .where('status', 'accepted')
      .where((query) =>
        query.where('requester_uuid', user.uuid).orWhere('addressee_uuid', user.uuid)
      )
    return rows.map((row) =>
      row.requesterUuid === user.uuid ? row.addresseeUuid : row.requesterUuid
    )
  }

  async areFriends(a: string, b: string): Promise<boolean> {
    const row = await Friendship.query()
      .where('status', 'accepted')
      .where((query) =>
        query
          .where((q) => q.where('requester_uuid', a).where('addressee_uuid', b))
          .orWhere((q) => q.where('requester_uuid', b).where('addressee_uuid', a))
      )
      .first()
    return Boolean(row)
  }

  /**
   * Asks the account behind `username` to be friends. If they had already asked us, both
   * requests meet and the friendship is accepted right away.
   */
  async request({ user, username }: RequestFriendshipInput): Promise<Friendship> {
    const addressee = await User.findBy('username', username.trim().toLowerCase().replace(/^@/, ''))
    if (!addressee) throw new FriendshipException('friends.errors.not_found')
    if (addressee.uuid === user.uuid) throw new FriendshipException('friends.errors.self')

    const existing = await Friendship.query()
      .where((query) =>
        query
          .where((q) =>
            q.where('requester_uuid', user.uuid).where('addressee_uuid', addressee.uuid)
          )
          .orWhere((q) =>
            q.where('requester_uuid', addressee.uuid).where('addressee_uuid', user.uuid)
          )
      )
      .first()

    if (existing?.status === 'accepted') throw new FriendshipException('friends.errors.already')
    if (existing && existing.addresseeUuid === user.uuid) return this.accept(user, existing.uuid)
    if (existing) return existing

    const friendship = await Friendship.create({
      requesterUuid: user.uuid,
      addresseeUuid: addressee.uuid,
      status: 'pending',
    })
    emitter.emit('friends:request_sent', {
      requesterName: displayName(user),
      addresseeUuid: addressee.uuid,
    })
    return friendship
  }

  async accept(user: User, friendshipUuid: string): Promise<Friendship> {
    const friendship = await Friendship.query()
      .where('uuid', friendshipUuid)
      .where('addressee_uuid', user.uuid)
      .where('status', 'pending')
      .firstOrFail()

    friendship.merge({ status: 'accepted', acceptedAt: DateTime.now() })
    await friendship.save()
    emitter.emit('friends:request_accepted', {
      accepterName: displayName(user),
      requesterUuid: friendship.requesterUuid,
    })
    return friendship
  }

  /** Declines a request, cancels one sent, or ends a friendship: either side may. */
  async remove(user: User, friendshipUuid: string): Promise<void> {
    await Friendship.query()
      .where('uuid', friendshipUuid)
      .where((query) =>
        query.where('requester_uuid', user.uuid).orWhere('addressee_uuid', user.uuid)
      )
      .delete()
  }
}
