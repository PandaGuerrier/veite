import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import Role from '#users/models/role'
import User from '#users/models/user'
import UserPolicy from '#users/policies/user_policy'
import RoleTransformer from '#users/transformers/role_transformer'
import UserTransformer from '#users/transformers/user_transformer'
import { createUserValidator, editUserValidator, listUserValidator } from '#users/validators/users'
import UserService from '#users/services/user_service'

@inject()
export default class UsersController {
  constructor(protected userService: UserService) {}

  public async index({ bouncer, inertia, request }: HttpContext) {
    await bouncer.with(UserPolicy).authorize('viewList')

    const payload = await request.validateUsing(listUserValidator)

    const users = await this.userService.list(
      { q: payload.q, roles: payload.roles, sort: payload.sort, order: payload.order },
      { page: payload.page ?? 1, perPage: payload.perPage ?? 10 }
    )

    const usersData = users.all()

    return inertia.render('users/index', {
      users: UserTransformer.paginate(usersData, users.getMeta()).useVariant('forList'),
      roles: RoleTransformer.transform(await Role.query().orderBy('name', 'asc')),
      q: payload.q,
      selectedRoles: payload.roles ?? [],
      sort: payload.sort ?? null,
      order: payload.order ?? null,
    })
  }

  public async create({ bouncer, inertia }: HttpContext) {
    await bouncer.with(UserPolicy).authorize('create')

    return inertia.modal(
      'users/create',
      { roles: RoleTransformer.transform(await Role.query().orderBy('name', 'asc')) },
      { route: 'users.index' }
    )
  }

  public async store({ auth, bouncer, request, response }: HttpContext) {
    await bouncer.with(UserPolicy).authorize('create')

    const payload = await request.validateUsing(createUserValidator)

    await this.userService.create({
      fullName: payload.fullName,
      email: payload.email,
      roleIds: payload.roleIds,
      executor: auth.user!,
    })

    return response.redirect().toRoute('users.index')
  }

  public async edit({ bouncer, inertia, params }: HttpContext) {
    const user = await User.findOrFail(params.id)
    await user.load('roles')

    await bouncer.with(UserPolicy).authorize('update', user)

    return inertia.modal(
      'users/edit',
      {
        user: UserTransformer.transform(user).useVariant('forEdit'),
        roles: RoleTransformer.transform(await Role.query().orderBy('name', 'asc')),
      },
      { route: 'users.index' }
    )
  }

  public async update({ auth, bouncer, params, request, response }: HttpContext) {
    const user = await User.findOrFail(params.id)

    await bouncer.with(UserPolicy).authorize('update', user)

    const payload = await request.validateUsing(editUserValidator, { meta: { userId: params.id } })

    await this.userService.update({
      target: user,
      fullName: payload.fullName,
      email: payload.email,
      roleIds: payload.roleIds,
      executor: auth.user!,
    })

    return response.redirect().toRoute('users.index')
  }

  public async destroy({ bouncer, params, response }: HttpContext) {
    const user = await User.findOrFail(params.id)

    await bouncer.with(UserPolicy).authorize('delete', user)

    await this.userService.delete({ target: user })

    return response.redirect().toRoute('users.index')
  }
}
