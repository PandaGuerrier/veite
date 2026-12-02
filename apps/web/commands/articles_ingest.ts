import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'

import IngestionService from '#articles/services/ingestion_service'

/**
 * Fetches every feed once: for a cron, or to fill a fresh database.
 *
 * @example
 *   node ace articles:ingest
 */
export default class ArticlesIngest extends BaseCommand {
  static commandName = 'articles:ingest'
  static description = 'Fetch every active source and store its new articles'
  static options: CommandOptions = { startApp: true }

  async run() {
    const service = await this.app.container.make(IngestionService)
    const report = await service.run()

    this.logger.success(`${report.created} new articles from ${report.sources} sources`)
    for (const { key, error } of report.failed) this.logger.warning(`${key}: ${error}`)
  }
}
