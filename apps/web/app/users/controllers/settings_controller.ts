import type { HttpContext } from '@adonisjs/core/http'

import UserTransformer from '#users/transformers/user_transformer'

export default class SettingsController {
  async show({ auth, inertia }: HttpContext) {
    return inertia.render('users/settings', {
      profile: UserTransformer.transform(auth.user!).useVariant('forProfile'),
    })
  }
}
