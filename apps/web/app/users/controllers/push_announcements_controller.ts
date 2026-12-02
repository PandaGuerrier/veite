import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import AppVersionService from '#core/services/app_version_service'
import PushAnnouncementPolicy from '#users/policies/push_announcement_policy'
import PushTokenService from '#users/services/push_token_service'
import { sendAppUpdateValidator } from '#users/validators/push_announcements'

/** "A new version is out": a push to every device, tapping it opens that device's store. */
@inject()
export default class PushAnnouncementsController {
  constructor(
    protected pushTokens: PushTokenService,
    protected appVersion: AppVersionService
  ) {}

  async index({ bouncer, inertia }: HttpContext) {
    await bouncer.with(PushAnnouncementPolicy).authorize('send')

    return inertia.render('users/push_announcements/index', {
      reach: await this.pushTokens.reach(),
      storeUrls: this.appVersion.storeUrls(),
      minVersion: this.appVersion.minimum(),
    })
  }

  async store({ bouncer, request, response, session }: HttpContext) {
    await bouncer.with(PushAnnouncementPolicy).authorize('send')

    const { title, body } = await request.validateUsing(sendAppUpdateValidator)
    const storeUrls = this.appVersion.storeUrls()

    try {
      const { devices, sent } = await this.pushTokens.broadcast((platform) => {
        const url = storeUrls[platform]
        return { title, body, ...(url ? { data: { url } } : {}) }
      })
      session.flash(
        'success',
        `Notification envoyée à ${sent} appareil${sent > 1 ? 's' : ''} sur ${devices}.`
      )
    } catch {
      session.flash(
        'error',
        "Le service de notifications d'Expo n'a pas répondu, réessaie dans un instant."
      )
    }

    return response.redirect().toRoute('push_announcements.index')
  }
}
