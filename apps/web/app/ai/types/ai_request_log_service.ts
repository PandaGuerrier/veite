import type { AiRateLimitHeaders } from '#ai/types/ai_rate_limit_service'
import type { AiUsage } from '#ai/types/ai_service'

export type AiRequestStatus = 'ok' | 'error' | 'fallback'

/** One call to a provider (or a canned fallback), as shown in the dev AI panel. */
export interface AiRequestLogEntry {
  id: number
  /** ISO date. */
  at: string
  status: AiRequestStatus
  purpose: string | null
  player: string | null
  provider: string | null
  model: string | null
  endpoint: string | null
  durationMs: number | null
  usage: AiUsage | null
  prompt: string
  /** Raw text of the model, or the canned line for a fallback. */
  response: string | null
  error: string | null
}

export type AiRequestLogInput = Omit<AiRequestLogEntry, 'id' | 'at'> & {
  /** The provider answered 429, or was skipped while paused after one. */
  rateLimited?: boolean
  /** Answered by a standby provider while the active one is rate limited. */
  standby?: boolean
  /** ms waited for a slot of the pacing queue. */
  queueMs?: number
  /** The `x-ratelimit-*` headers of the answer. */
  quota?: AiRateLimitHeaders | null
}
