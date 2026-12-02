import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import PushTokenService from '#users/services/push_token_service'
import {
  registerPushTokenValidator,
  unregisterPushTokenValidator,
} from '#users/validators/push_tokens'

@inject()
export default class PushTokensController {
  constructor(protected pushTokenService: PushTokenService) {}

  // Called by the app after sign-in, once the user allowed notifications.
  async store({ auth, request, response }: HttpContext) {
    const payload = await request.validateUsing(registerPushTokenValidator)

    await this.pushTokenService.register({ user: auth.user!, ...payload })

    return response.noContent()
  }

  // Called by the app on sign-out, so the device stops receiving this user's pushes.
  async destroy({ auth, request, response }: HttpContext) {
    const { token } = await request.validateUsing(unregisterPushTokenValidator)

    await this.pushTokenService.unregister(token, auth.user!.uuid)

    return response.noContent()
  }
}
