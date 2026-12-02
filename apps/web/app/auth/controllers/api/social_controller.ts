import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { accessTokenResponse } from '#auth/controllers/api/magic_link_controller'
import AuthService from '#auth/services/auth_service'
import { appleSignInValidator } from '#auth/validators/auth'

export const socialClientKey = 'social_client'

@inject()
export default class SocialController {
  constructor(protected authService: AuthService) {}

  // Opened in the app's auth browser: the shared web callback reads this flag
  // to hand the result back to the app instead of opening a web session.
  async google({ ally, session }: HttpContext) {
    session.put(socialClientKey, 'mobile')
    return ally.use('google').redirect()
  }

  async apple({ i18n, request, response }: HttpContext) {
    const payload = await request.validateUsing(appleSignInValidator)
    const user = await this.authService.authenticateWithApple(payload)

    if (!user) {
      return response.unauthorized({ message: i18n.t('auth.social.error.apple') })
    }

    return accessTokenResponse(user, request)
  }
}
