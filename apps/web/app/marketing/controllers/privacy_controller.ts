import type { HttpContext } from '@adonisjs/core/http'

export default class PrivacyController {
  public async handle({ inertia }: HttpContext) {
    return inertia.render('marketing/privacy', {})
  }
}
