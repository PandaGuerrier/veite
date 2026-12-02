import type { HttpContext } from '@adonisjs/core/http'

import UserTransformer from '#users/transformers/user_transformer'

export default class DashboardController {
  async show({ auth, inertia }: HttpContext) {
    const user = auth.use('web').user!
    await user.load('roles')

    return inertia.render('users/dashboard', {
      account: UserTransformer.transform(user).useVariant('forDashboard'),
    })
  }
}
