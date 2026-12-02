import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import UserService from '#users/services/user_service'

@inject()
export default class AccountController {
  constructor(protected userService: UserService) {}

  // App Store guideline 5.1.1(v): accounts created in the app must be deletable from it.
  async destroy({ auth, response }: HttpContext) {
    await this.userService.delete({ target: auth.user! })

    return response.noContent()
  }
}
