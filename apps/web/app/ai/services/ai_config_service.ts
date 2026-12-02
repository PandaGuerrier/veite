import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

import AiProvider from '#ai/models/ai_provider'
import {
  AI_CONFIG_VERSION,
  type AiConfig,
  type ImportAiConfigInput,
} from '#ai/types/ai_config_service'

/** Moves the whole AI setup (its providers) between two servers. */
export default class AiConfigService {
  async export(): Promise<AiConfig> {
    const providers = await AiProvider.query().orderBy('created_at', 'asc')

    return {
      version: AI_CONFIG_VERSION,
      exportedAt: DateTime.now().toISO()!,
      providers: providers.map((provider) => ({
        name: provider.name,
        driver: provider.driver,
        model: provider.model,
        apiKey: provider.apiKey,
        apiEndpoint: provider.apiEndpoint,
        reasoningEffort: provider.reasoningEffort,
      })),
    }
  }

  /**
   * Replaces the whole setup with the file's: the models are kept as exported (no API
   * call), errors and "exhausted" flags start from zero.
   */
  async import({ providers }: ImportAiConfigInput): Promise<void> {
    await db.transaction(async (trx) => {
      await AiProvider.query({ client: trx }).delete()

      await AiProvider.createMany(
        providers.map((provider, index) => ({
          ...provider,
          apiEndpoint: provider.apiEndpoint ?? null,
          reasoningEffort: provider.reasoningEffort ?? null,
          isActive: index === 0,
        })),
        { client: trx }
      )
    })
  }
}
