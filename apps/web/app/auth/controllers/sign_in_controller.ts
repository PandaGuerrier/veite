import type { HttpContext } from '@adonisjs/core/http'

export function isSafeInternalPath(path?: string | null): path is string {
  if (!path) return false
  if (!path.startsWith('/') || path.startsWith('//')) return false
  if (path.includes('\\')) return false

  return true
}

export default class SignInController {
  async show({ inertia }: HttpContext) {
    return inertia.render('auth/sign_in', {})
  }
}
