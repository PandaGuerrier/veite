import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import FriendshipException from '#friends/exceptions/friendship_exception'
import FriendsPageService from '#friends/services/friends_page_service'
import FriendshipService from '#friends/services/friendship_service'
import ShareService from '#friends/services/share_service'
import { requestFriendshipValidator } from '#friends/validators/friendships'

@inject()
export default class FriendsController {
  constructor(
    protected page: FriendsPageService,
    protected friendships: FriendshipService,
    protected shares: ShareService
  ) {}

  async index({ auth }: HttpContext) {
    const user = auth.user!
    const [data, unseen] = await Promise.all([
      this.page.forUser(user),
      this.shares.unseenCount(user),
    ])

    return { data: { ...data, unseenShares: unseen } }
  }

  async store({ auth, i18n, request, response }: HttpContext) {
    const { username } = await request.validateUsing(requestFriendshipValidator)

    try {
      const friendship = await this.friendships.request({ user: auth.user!, username })
      return { data: { status: friendship.status } }
    } catch (error) {
      if (!(error instanceof FriendshipException)) throw error
      return response.unprocessableEntity({ message: i18n.t(error.message) })
    }
  }

  async accept({ auth, params, response }: HttpContext) {
    await this.friendships.accept(auth.user!, params.id)

    return response.noContent()
  }

  async destroy({ auth, params, response }: HttpContext) {
    await this.friendships.remove(auth.user!, params.id)

    return response.noContent()
  }

  async markSeen({ auth, response }: HttpContext) {
    await this.shares.markSeen(auth.user!)

    return response.noContent()
  }
}
