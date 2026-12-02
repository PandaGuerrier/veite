import type { HttpContext } from '@adonisjs/core/http'

export default class MarketingController {
  public async handle({ auth, inertia, response }: HttpContext) {
    // Signed-in visitors skip the pitch and go straight to the back office.
    if (await auth.use('web').check()) return response.redirect().toRoute('dashboard.show')

    return inertia.render('marketing/show', {})
  }
}
