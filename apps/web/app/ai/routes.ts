/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/
import app from '@adonisjs/core/services/app'
import router from '@adonisjs/core/services/router'

import { controllers } from '#generated/controllers'
import { middleware } from '#start/kernel'

const {
  AiConfigs,
  AiProviders,
  AiProviderActivations,
  AiProviderErrors,
  AiProviderTestMessages,
  AiRequestLogs,
  AiStats,
} = controllers.ai

router
  .resource('/ai-providers', AiProviders)
  .only(['index', 'create', 'store', 'edit', 'update', 'destroy'])
  .where('id', router.matchers.uuid())
  .use('*', middleware.auth())
  .as('ai_providers')

router
  .get('/ai-providers/export', [AiConfigs, 'show'])
  .middleware(middleware.auth())
  .as('ai_providers.export')

router
  .post('/ai-providers/import', [AiConfigs, 'store'])
  .middleware(middleware.auth())
  .as('ai_providers.import')

router.get('/ai-stats', [AiStats, 'index']).middleware(middleware.auth()).as('ai_stats.index')

router
  .post('/ai-providers/:id/activate', [AiProviderActivations, 'store'])
  .where('id', router.matchers.uuid())
  .middleware(middleware.auth())
  .as('ai_providers.activate')

router
  .delete('/ai-providers/:id/errors', [AiProviderErrors, 'destroy'])
  .where('id', router.matchers.uuid())
  .middleware(middleware.auth())
  .as('ai_providers.errors.destroy')

router
  .post('/ai-providers/:id/test-messages', [AiProviderTestMessages, 'store'])
  .where('id', router.matchers.uuid())
  .middleware(middleware.auth())
  .as('ai_providers.test_messages.store')

// Dev AI panel: the last AI calls (where, which provider, tokens, answer). Never registered in production.
if (app.inDev) {
  router
    .get('/dev/ai-requests', [AiRequestLogs, 'index'])
    .middleware(middleware.auth())
    .as('dev.ai_requests.index')
  router
    .delete('/dev/ai-requests', [AiRequestLogs, 'destroy'])
    .middleware(middleware.auth())
    .as('dev.ai_requests.destroy')
}
