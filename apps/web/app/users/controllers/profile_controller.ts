import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import User from '#users/models/user'
import { updateProfileValidator } from '#users/validators/users'
import UserService from '#users/services/user_service'

@inject()
export default class ProfileController {
  constructor(protected userService: UserService) {}

  public async handle({ auth, request, response }: HttpContext) {
    const payload = await request.validateUsing(updateProfileValidator)

    const user = await User.findOrFail(auth.user!.uuid)

    await this.userService.updateProfile({
      target: user,
      fullName: payload.fullName,
    })

    return response.redirect().toRoute('settings.index')
  }
}
