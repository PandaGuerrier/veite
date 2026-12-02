import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import FriendshipException from '#friends/exceptions/friendship_exception'
import ShareService from '#friends/services/share_service'
import { sendShareValidator } from '#friends/validators/shares'
import CatalogService, { tmdbLanguage } from '#movies/services/catalog_service'

@inject()
export default class SharesController {
  constructor(
    protected shares: ShareService,
    protected catalog: CatalogService
  ) {}

  async store({ auth, i18n, request, response }: HttpContext) {
    const { tmdbId, mediaType, recipients, message } = await request.validateUsing(sendShareValidator)
    const title = await this.catalog.details(mediaType, tmdbId, tmdbLanguage(i18n.locale))

    try {
      const shares = await this.shares.send({
        sender: auth.user!,
        recipientUuids: recipients,
        title,
        message,
      })
      return response.created({ data: { sent: shares.length } })
    } catch (error) {
      if (!(error instanceof FriendshipException)) throw error
      return response.unprocessableEntity({ message: i18n.t(error.message) })
    }
  }
}
