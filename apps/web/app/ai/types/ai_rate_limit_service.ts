/** What a provider told us of its quota in the `x-ratelimit-*` headers of its last answer. */
export type AiRateLimitHeaders = {
  limitRequests: number | null
  remainingRequests: number | null
  /** ms until the request quota is full again. */
  resetRequestsMs: number | null
  limitTokens: number | null
  remainingTokens: number | null
  /** ms until the token quota is full again. */
  resetTokensMs: number | null
}

/** Where a provider's pacing stands right now, for the admin stats. */
export type AiPaceSnapshot = {
  key: string
  /** Requests started in the last 60 s. */
  requestsLastMinute: number
  /** `AI_MAX_REQUESTS_PER_MINUTE`, `null` when unset. */
  maxRequestsPerMinute: number | null
  inFlight: number
  /** Callers waiting for a slot. */
  waiting: number
  /** ISO date until which it is paused after a 429, `null` when not paused. */
  blockedUntil: string | null
  /** 429s in a row (the backoff doubles with each one). */
  strikes: number
}
