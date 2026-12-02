import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

import AppVersionService from '#core/services/app_version_service'

/** Never turned away: every build reads its config, and the update screen shows the posters. */
const ALWAYS_SERVED = new Set(['/api/v1/app-config', '/api/v1/showcase'])

/**
 * Turns away mobile builds older than `APP_MIN_VERSION` with a 426 whose message the app
 * shows. Only the mobile client sends `X-User-Language`: the web app and links opened in a
 * browser (magic links, OAuth) are never concerned. Builds made before this check send no
 * `X-App-Version` at all, which is how the ones already installed get the message too.
 */
@inject()
export default class AppVersionMiddleware {
  constructor(protected appVersion: AppVersionService) {}

  async handle({ request, response }: HttpContext, next: NextFn) {
    const fromApp = request.url().startsWith('/api/v1/') && !!request.header('X-User-Language')
    if (
      fromApp &&
      !ALWAYS_SERVED.has(request.url()) &&
      this.appVersion.isOutdated(request.header('X-App-Version'))
    ) {
      return response.status(426).send({
        message:
          'Une nouvelle version de Moviess est disponible : mets à jour l’app pour continuer.',
        minVersion: this.appVersion.minimum(),
      })
    }
    return next()
  }
}
