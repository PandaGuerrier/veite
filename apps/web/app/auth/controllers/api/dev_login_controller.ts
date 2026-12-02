import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { accessTokenResponse } from '#auth/controllers/api/magic_link_controller'
import AuthService from '#auth/services/auth_service'
import { apiSendLinkValidator } from '#auth/validators/auth'

// Development only (the route isn't registered elsewhere): signs the app in by email, no link.
@inject()
export default class DevLoginController {
  constructor(protected authService: AuthService) {}

  async handle({ request }: HttpContext) {
    const { email } = await request.validateUsing(apiSendLinkValidator)
    const user = await this.authService.findOrCreateUser({ email })

    return accessTokenResponse(user, request)
  }
}
