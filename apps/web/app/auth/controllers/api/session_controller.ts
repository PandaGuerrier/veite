import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { apiSerializer } from '#common/services/api_serializer'
import User from '#users/models/user'
import UserService from '#users/services/user_service'
import UserTransformer from '#users/transformers/user_transformer'
import { completeProfileValidator } from '#users/validators/users'

@inject()
export default class SessionController {
  constructor(protected userService: UserService) {}

  async show({ auth }: HttpContext) {
    await User.preComputeUrls(auth.user!)
    return apiSerializer.serialize(UserTransformer.transform(auth.user!).useVariant('forAccount'))
  }

  async update({ auth, request }: HttpContext) {
    const payload = await request.validateUsing(completeProfileValidator, {
      meta: { userId: auth.user!.uuid },
    })
    const user = await this.userService.completeProfile({ target: auth.user!, ...payload })

    await User.preComputeUrls(user)
    return apiSerializer.serialize(UserTransformer.transform(user).useVariant('forAccount'))
  }

  async destroy({ auth, response }: HttpContext) {
    await auth.use('api').invalidateToken()

    return response.noContent()
  }
}
