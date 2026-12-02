import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'

import env from '#start/env'

import IngestionService from '#articles/services/ingestion_service'

/**
 * Fetches the feeds from inside the web process, so a single container is enough to run
 * Veite. Several instances would each fetch: set `INGEST_INTERVAL_MINUTES=0` on all but
 * one, or on all of them and run `node ace articles:ingest` from a cron instead.
 */
const minutes = env.get('INGEST_INTERVAL_MINUTES', 30)

if (minutes > 0 && !app.inTest) {
  let running = false
  const ingest = async () => {
    if (running) return
    running = true
    try {
      const service = await app.container.make(IngestionService)
      const report = await service.run()
      logger.info(
        { created: report.created, sources: report.sources, failed: report.failed.length },
        'feeds ingested'
      )
    } catch (error) {
      logger.error({ err: error }, 'feed ingestion crashed')
    } finally {
      running = false
    }
  }

  // Shortly after boot, so the first deck of a fresh install is not empty for half an hour.
  const first = setTimeout(ingest, 15_000)
  const timer = setInterval(ingest, minutes * 60_000)
  app.terminating(() => {
    clearTimeout(first)
    clearInterval(timer)
  })
}
