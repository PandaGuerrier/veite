import type { HttpContext } from '@adonisjs/core/http'

import { afterAuthRedirectRoute } from '#config/auth'

import User from '#users/models/user'
import ImpersonatePolicy from '#users/policies/impersonate_policy'
import { inject } from '@adonisjs/core'
import UserService from '#users/services/user_service'

@inject()
export default class ImpersonatesController {
  constructor(protected userService: UserService) {}

  async store({ session, bouncer, params, response, auth }: HttpContext) {
    const impersonatedUser = await User.findOrFail(params.id)

    await bouncer.with(ImpersonatePolicy).authorize('create', impersonatedUser)

    await this.userService.impersonate({
      impersonated: impersonatedUser,
      originalUserId: auth.user!.uuid,
      session,
      auth,
    })

    return response.redirect().toRoute(afterAuthRedirectRoute)
  }
}
