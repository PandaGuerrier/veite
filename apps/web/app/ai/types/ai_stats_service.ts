import type { AiPaceSnapshot, AiRateLimitHeaders } from '#ai/types/ai_rate_limit_service'

/** Counts of AI calls over a period, a provider, a purpose or a player. */
export type AiStatsCounters = {
  /** Calls sent to a provider (canned fallbacks excluded). */
  requests: number
  ok: number
  errors: number
  /** Answered 429, or skipped because the provider was paused after one. */
  rateLimited: number
  /** Canned line used because no provider answered. */
  fallbacks: number
  /** Answered by a standby provider because the active one was rate limited. */
  standby: number
  inputTokens: number
  outputTokens: number
  /** Input tokens the provider served from its prompt cache. */
  cachedTokens: number
  /** Output tokens spent reasoning (counted in the output tokens). */
  reasoningTokens: number
  durationMsTotal: number
  /** Time spent waiting for a slot of the pacing queue. */
  queueMsTotal: number
}

export type AiStatsMinute = AiStatsCounters & {
  /** ISO date of the start of the minute. */
  at: string
}

export type AiStatsLatency = {
  avgMs: number | null
  p50Ms: number | null
  p95Ms: number | null
  maxMs: number | null
}

export type AiStatsProvider = AiStatsCounters & {
  name: string
  model: string | null
  endpoint: string | null
  latency: AiStatsLatency
  /** The `x-ratelimit-*` headers of its last answer. */
  quota: AiRateLimitHeaders | null
  /** ISO date of `quota`. */
  quotaAt: string | null
  lastError: string | null
  lastErrorAt: string | null
}

export type AiStatsGroup = AiStatsCounters & {
  name: string
}

export type AiStatsEvent = {
  at: string
  provider: string | null
  purpose: string | null
  message: string
}

export type AiStatsSnapshot = {
  /** ISO dates: the first call kept in `ai_requests` (`null`: none yet), and now. */
  startedAt: string | null
  now: string
  totals: AiStatsCounters
  latency: AiStatsLatency
  lastMinute: AiStatsCounters
  lastHour: AiStatsCounters
  /** The last 60 minutes, oldest first, empty minutes included. */
  minutes: AiStatsMinute[]
  providers: AiStatsProvider[]
  purposes: AiStatsGroup[]
  players: AiStatsGroup[]
  pacing: AiPaceSnapshot[]
  recentRateLimits: AiStatsEvent[]
  recentErrors: AiStatsEvent[]
  config: { maxRequestsPerMinute: number | null; maxQueueWaitMs: number }
}
