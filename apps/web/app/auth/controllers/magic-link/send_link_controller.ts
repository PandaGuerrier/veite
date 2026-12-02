import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { type Limiter } from '@adonisjs/limiter'
import limiter from '@adonisjs/limiter/services/main'

import { afterAuthRedirectRoute } from '#config/auth'

import { MAGIC_LINK_TTL_MINUTES } from '#auth/models/magic_link'
import AuthService from '#auth/services/auth_service'
import { sendLinkValidator } from '#auth/validators/auth'
import env from '#start/env'

const SENT_EMAIL_KEY = 'magicLinkEmail'

@inject()
export default class SendLinkController {
  private sendLimiter: Limiter

  constructor(protected authService: AuthService) {
    this.sendLimiter = limiter.use({
      requests: 3,
      duration: '10 mins',
      blockDuration: '10 mins',
    })
  }

  async handle({ i18n, request, response, session, auth }: HttpContext) {
    const { email } = await request.validateUsing(sendLinkValidator)

    // Development skips the email: sign in (creating the account) straight away, like the app's dev-login.
    if (env.get('NODE_ENV') === 'development') {
      const user = await this.authService.findOrCreateUser({ email })
      await auth.use('web').login(user)
      return response.redirect().toRoute(afterAuthRedirectRoute)
    }

    const sent = await this.sendLimiter.attempt(`magic_link_${request.ip()}_${email}`, async () => {
      await this.authService.requestMagicLink({ email, i18n })
      return true
    })

    if (!sent) {
      session.flash('error', i18n.t('errors.E_TOO_MANY_REQUESTS'))
      return response.redirect().toRoute('auth.sign_in.show')
    }

    session.flash(SENT_EMAIL_KEY, email)
    return response.redirect().toRoute('auth.magic_link.sent')
  }

  async sent({ inertia, response, session }: HttpContext) {
    const email = session.flashMessages.get(SENT_EMAIL_KEY) as string | undefined
    if (!email) return response.redirect().toRoute('auth.sign_in.show')

    // Keep the address across a refresh of the confirmation page.
    session.reflash()

    return inertia.render('auth/magic_link_sent', { email, minutes: MAGIC_LINK_TTL_MINUTES })
  }
}
