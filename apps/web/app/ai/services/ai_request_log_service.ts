import { inject } from '@adonisjs/core'
import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'

import AiStatsService from '#ai/services/ai_stats_service'
import type { AiRequestLogEntry, AiRequestLogInput } from '#ai/types/ai_request_log_service'

const MAX_ENTRIES = 100

// Process memory, dev only: a debugging aid, gone on restart and never persisted.
const entries: AiRequestLogEntry[] = []
let nextId = 1

/**
 * The last AI calls, for the dev panel of the desktop (kept in dev only), and the
 * AI stats of the admin (saved in `ai_requests`, every environment).
 */
@inject()
export default class AiRequestLogService {
  constructor(protected stats: AiStatsService) {}

  record(input: AiRequestLogInput): void {
    // Not awaited: a stats write never slows down nor breaks the game.
    this.stats
      .record(input)
      .catch((error) => logger.warn({ err: error }, 'AI stats: call not saved'))
    if (!app.inDev) return
    entries.unshift({ ...input, id: nextId++, at: new Date().toISOString() })
    entries.length = Math.min(entries.length, MAX_ENTRIES)
  }

  /** A canned line was used because no provider answered. */
  recordFallback(input: { purpose?: string; player?: string; prompt: string; text: string }) {
    this.record({
      status: 'fallback',
      purpose: input.purpose ?? null,
      player: input.player ?? null,
      provider: null,
      model: null,
      endpoint: null,
      durationMs: null,
      usage: null,
      prompt: input.prompt,
      response: input.text,
      error: null,
    })
  }

  list(): AiRequestLogEntry[] {
    return entries
  }

  clear(): void {
    entries.length = 0
  }
}
