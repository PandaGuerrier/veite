import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { ALL_PERMISSIONS } from '#users/enums/permission'
import Role from '#users/models/role'
import RolePolicy from '#users/policies/role_policy'
import RoleTransformer from '#users/transformers/role_transformer'
import { createRoleValidator, editRoleValidator } from '#users/validators/roles'
import RoleService from '#users/services/role_service'

@inject()
export default class RolesController {
  constructor(protected roleService: RoleService) {}

  public async index({ bouncer, inertia }: HttpContext) {
    await bouncer.with(RolePolicy).authorize('viewList')

    const roles = await this.roleService.list()

    return inertia.render('users/roles/index', {
      roles: RoleTransformer.transform(roles).useVariant('forList'),
    })
  }

  public async create({ bouncer, inertia }: HttpContext) {
    await bouncer.with(RolePolicy).authorize('create')

    return inertia.modal(
      'users/roles/create',
      { permissions: ALL_PERMISSIONS },
      { route: 'roles.index' }
    )
  }

  public async store({ bouncer, request, response }: HttpContext) {
    await bouncer.with(RolePolicy).authorize('create')

    const payload = await request.validateUsing(createRoleValidator)

    await this.roleService.create(payload)

    return response.redirect().toRoute('roles.index')
  }

  public async edit({ bouncer, inertia, params }: HttpContext) {
    await bouncer.with(RolePolicy).authorize('update')

    const role = await Role.findOrFail(params.id)

    return inertia.modal(
      'users/roles/edit',
      {
        role: RoleTransformer.transform(role).useVariant('forEdit'),
        permissions: ALL_PERMISSIONS,
      },
      { route: 'roles.index' }
    )
  }

  public async update({ auth, bouncer, params, request, response }: HttpContext) {
    await bouncer.with(RolePolicy).authorize('update')

    const role = await Role.findOrFail(params.id)
    const payload = await request.validateUsing(editRoleValidator, { meta: { roleId: role.uuid } })

    await this.roleService.update({ target: role, ...payload, executor: auth.user! })

    return response.redirect().toRoute('roles.index')
  }

  public async destroy({ auth, bouncer, params, response }: HttpContext) {
    const role = await Role.findOrFail(params.id)

    await bouncer.with(RolePolicy).authorize('delete', role)

    await this.roleService.delete({ target: role, executor: auth.user! })

    return response.redirect().toRoute('roles.index')
  }
}
