import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { apiSerializer } from '#common/services/api_serializer'
import User from '#users/models/user'
import UserService from '#users/services/user_service'
import UserTransformer from '#users/transformers/user_transformer'
import { updateAvatarValidator } from '#users/validators/users'

@inject()
export default class AvatarController {
  constructor(protected userService: UserService) {}

  async update({ auth, request }: HttpContext) {
    const { avatar } = await request.validateUsing(updateAvatarValidator)
    const user = await this.userService.updateAvatar({ target: auth.user!, avatar })

    await User.preComputeUrls(user)
    return apiSerializer.serialize(UserTransformer.transform(user).useVariant('forAccount'))
  }

  async destroy({ auth }: HttpContext) {
    const user = await this.userService.removeAvatar(auth.user!)

    return apiSerializer.serialize(UserTransformer.transform(user).useVariant('forAccount'))
  }
}
