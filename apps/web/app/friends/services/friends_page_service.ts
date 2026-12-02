import { inject } from '@adonisjs/core'

import FriendshipService from '#friends/services/friendship_service'
import ShareService from '#friends/services/share_service'
import FriendTransformer from '#friends/transformers/friend_transformer'
import ShareTransformer from '#friends/transformers/share_transformer'
import type { FriendsPageData } from '#friends/types/friends_page'
import LibraryService from '#movies/services/library_service'
import User from '#users/models/user'

/** The "Amis" screen, shared by the web page and the app: one read model, two renderers. */
@inject()
export default class FriendsPageService {
  constructor(
    protected friendships: FriendshipService,
    protected shares: ShareService,
    protected library: LibraryService
  ) {}

  async forUser(user: User): Promise<FriendsPageData> {
    const overview = await this.friendships.overview(user)
    const [inbox, activity] = await Promise.all([
      this.shares.inbox(user),
      this.library.recentlyWatchedBy(overview.friends.map((friend) => friend.user.uuid)),
    ])

    const people = [
      ...overview.friends.map((f) => f.user),
      ...overview.incoming.map((f) => f.user),
      ...overview.outgoing.map((f) => f.user),
      ...inbox.map((share) => share.sender),
      ...activity.map((entry) => entry.user),
    ]
    await User.preComputeUrls(people)

    const friend = (user: User) => new FriendTransformer(user).toObject()

    return {
      friends: overview.friends.map((f) => ({ friendshipId: f.friendshipUuid, since: f.since, ...friend(f.user) })),
      incoming: overview.incoming.map((f) => ({ friendshipId: f.friendshipUuid, ...friend(f.user) })),
      outgoing: overview.outgoing.map((f) => ({ friendshipId: f.friendshipUuid, ...friend(f.user) })),
      inbox: inbox.map((share) => new ShareTransformer(share).forInbox()),
      activity: activity.map((entry) => ({
        id: entry.uuid,
        tmdbId: entry.tmdbId,
        mediaType: entry.mediaType,
        title: entry.title,
        posterPath: entry.posterPath,
        releaseYear: entry.releaseYear,
        rating: entry.rating,
        watchedAt: entry.watchedAt?.toISO() ?? null,
        friend: friend(entry.user),
      })),
    }
  }
}
