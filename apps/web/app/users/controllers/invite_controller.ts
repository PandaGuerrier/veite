import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import Role from '#users/models/role'
import UserPolicy from '#users/policies/user_policy'
import RoleTransformer from '#users/transformers/role_transformer'
import { inviteUserValidator } from '#users/validators/users'
import UserService from '#users/services/user_service'

@inject()
export default class InviteController {
  constructor(protected userService: UserService) {}

  public async show({ bouncer, inertia }: HttpContext) {
    await bouncer.with(UserPolicy).authorize('invite')

    return inertia.modal(
      'users/invite',
      { roles: RoleTransformer.transform(await Role.query().orderBy('name', 'asc')) },
      { route: 'users.index' }
    )
  }

  public async handle({ auth, i18n, bouncer, request, response }: HttpContext) {
    await bouncer.with(UserPolicy).authorize('invite')

    const payload = await request.validateUsing(inviteUserValidator)

    await this.userService.invite({
      email: payload.email,
      roleId: payload.roleId,
      description: payload.description,
      executor: auth.user!,
      i18n,
    })

    return response.redirect().toRoute('users.index')
  }
}
