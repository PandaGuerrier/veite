import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { afterAuthRedirectRoute } from '#config/auth'
import { appCallbackUrl } from '#auth/controllers/api/magic_link_controller'
import { socialClientKey } from '#auth/controllers/api/social_controller'
import AuthService from '#auth/services/auth_service'

@inject()
export default class SocialController {
  constructor(protected authService: AuthService) {}

  async redirect({ ally, params }: HttpContext) {
    return ally.use(params.provider).redirect()
  }

  async callback({ ally, auth, i18n, params, response, session }: HttpContext) {
    const social = ally.use(params.provider)
    const isMobile = session.pull(socialClientKey, null) === 'mobile'

    const fail = (error: string, translationKey: string) => {
      if (isMobile) return response.redirect(appCallbackUrl({ error }))

      session.flash('error', i18n.t(translationKey))
      return response.redirect().toRoute('auth.sign_in.show')
    }

    if (social.accessDenied()) return fail('access_denied', 'auth.social.error.access_denied')
    if (social.stateMisMatch()) return fail('state_mismatch', 'auth.social.error.state_mismatch')
    if (social.hasError()) return fail('unknown', 'auth.social.error.uknown')

    const socialUser = await social.user()

    const user = await this.authService.authenticateWithSocial({
      socialUser: {
        email: socialUser.email,
        name: socialUser.name,
      },
    })

    if (isMobile) {
      const token = await this.authService.issueAppLoginToken({ email: user.email })
      return response.redirect(appCallbackUrl({ token }))
    }

    session.regenerate()
    await auth.use('web').login(user)

    return response.redirect().toRoute(afterAuthRedirectRoute)
  }
}
