import type { HttpContext } from '@adonisjs/core/http'
import router from '@adonisjs/core/services/router'
import transmit from '@adonisjs/transmit/services/main'

import { controllers } from '#generated/controllers'

transmit.registerRoutes()

// A user's text streams (AI answers being written) are theirs alone.
transmit.authorize<{ userId: string }>(
  'users/:userId/streams',
  async (ctx: HttpContext, params) => {
    await ctx.auth.use('web').check()
    return ctx.auth.use('web').user?.uuid === params.userId
  }
)

// Read by the mobile app at launch, before sign-in: the minimum version and the store pages.
router.get('/api/v1/app-config', [controllers.core.api.AppConfig, 'show']).as('api.core.app_config')
