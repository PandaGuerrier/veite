import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { afterAuthRedirectRoute } from '#config/auth'

import { isSafeInternalPath } from '#auth/controllers/sign_in_controller'
import { returnToKey } from '#auth/middleware/auth_middleware'
import MagicLink, { MAGIC_LINK_TTL_MINUTES } from '#auth/models/magic_link'
import AuthService from '#auth/services/auth_service'

@inject()
export default class HandleLinkController {
  constructor(protected authService: AuthService) {}

  // Mail scanners prefetch links, so GET only shows a confirmation page and never consumes the token.
  async show({ inertia, params, request }: HttpContext) {
    const link = request.hasValidSignature('magic_link')
      ? await MagicLink.findByToken(params.token)
      : null

    const valid = !!link && !link.isExpired

    return inertia.render('auth/magic_link', {
      token: valid ? params.token : null,
      email: valid ? link.email : null,
      minutes: MAGIC_LINK_TTL_MINUTES,
    })
  }

  async handle({ auth, i18n, params, response, session }: HttpContext) {
    const user = await this.authService.consumeMagicLink({ token: params.token })

    if (!user) {
      session.flash('error', i18n.t('auth.magic_link.invalid.flash'))
      return response.redirect().toRoute('auth.sign_in.show')
    }

    const returnTo = session.pull(returnToKey, null)

    session.regenerate()
    await auth.use('web').login(user)

    if (isSafeInternalPath(returnTo)) return response.redirect().toPath(returnTo)

    return response.redirect().toRoute(afterAuthRedirectRoute)
  }
}
