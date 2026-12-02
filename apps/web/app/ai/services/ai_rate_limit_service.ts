import { setTimeout as sleep } from 'node:timers/promises'

import type { AiPaceSnapshot, AiRateLimitHeaders } from '#ai/types/ai_rate_limit_service'
import env from '#start/env'

const WINDOW_MS = 60_000
const BACKOFF_BASE_MS = 1000
const BACKOFF_MAX_MS = 60_000

interface Pace {
  /** Start times of the requests of the last minute, oldest first. */
  starts: number[]
  inFlight: number
  waiting: number
  blockedUntil: number
  strikes: number
}

// Process memory: a restart forgets the pauses, the provider's own 429s set them again.
const paces = new Map<string, Pace>()

function paceOf(key: string): Pace {
  let pace = paces.get(key)
  if (!pace) {
    pace = { starts: [], inFlight: 0, waiting: 0, blockedUntil: 0, strikes: 0 }
    paces.set(key, pace)
  }
  return pace
}

const DURATION_UNITS_MS: Record<string, number> = { h: 3_600_000, m: 60_000, s: 1000, ms: 1 }

/** `"2m59.56s"`, `"7.66s"`, `"120ms"` (Groq, OpenAI) → ms; `null` when unreadable. */
function durationMs(value: string | null): number | null {
  if (!value) return null
  const parts = [...value.matchAll(/(\d+(?:\.\d+)?)(ms|h|m|s)/g)]
  if (!parts.length) return null
  return Math.round(parts.reduce((ms, [, n, unit]) => ms + Number(n) * DURATION_UNITS_MS[unit], 0))
}

/** An RFC 3339 date (Anthropic) → ms from now. */
function untilMs(value: string | null): number | null {
  if (!value) return null
  const at = Date.parse(value)
  return Number.isNaN(at) ? null : Math.max(0, at - Date.now())
}

function numberOf(value: string | null): number | null {
  if (value === null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

/** The quota a provider sent with its answer: `x-ratelimit-*` (OpenAI, Groq…) or `anthropic-ratelimit-*`. */
export function quotaFromHeaders(headers: Headers): AiRateLimitHeaders | null {
  const quota: AiRateLimitHeaders =
    headers.has('x-ratelimit-remaining-requests') || headers.has('x-ratelimit-remaining-tokens')
      ? {
          limitRequests: numberOf(headers.get('x-ratelimit-limit-requests')),
          remainingRequests: numberOf(headers.get('x-ratelimit-remaining-requests')),
          resetRequestsMs: durationMs(headers.get('x-ratelimit-reset-requests')),
          limitTokens: numberOf(headers.get('x-ratelimit-limit-tokens')),
          remainingTokens: numberOf(headers.get('x-ratelimit-remaining-tokens')),
          resetTokensMs: durationMs(headers.get('x-ratelimit-reset-tokens')),
        }
      : {
          limitRequests: numberOf(headers.get('anthropic-ratelimit-requests-limit')),
          remainingRequests: numberOf(headers.get('anthropic-ratelimit-requests-remaining')),
          resetRequestsMs: untilMs(headers.get('anthropic-ratelimit-requests-reset')),
          limitTokens: numberOf(headers.get('anthropic-ratelimit-tokens-limit')),
          remainingTokens: numberOf(headers.get('anthropic-ratelimit-tokens-remaining')),
          resetTokensMs: untilMs(headers.get('anthropic-ratelimit-tokens-reset')),
        }
  return Object.values(quota).some((value) => value !== null) ? quota : null
}

/**
 * How long a provider asked to wait after a 429: its `retry-after(-ms)` header, else the
 * "try again in 7.5s" of its message (Groq). `null`: it didn't say.
 */
export function retryAfterMs(error: unknown): number | null {
  const headers = (error as { headers?: unknown })?.headers
  if (headers instanceof Headers) {
    const ms = numberOf(headers.get('retry-after-ms'))
    if (ms !== null && ms > 0) return ms
    const seconds = numberOf(headers.get('retry-after'))
    if (seconds !== null && seconds > 0) return seconds * 1000
  }
  const message = error instanceof Error ? error.message : String(error)
  return durationMs(/try again in ([\d.hms]+)/i.exec(message)?.[1] ?? null)
}

function maxPerMinute(): number | null {
  return env.get('AI_MAX_REQUESTS_PER_MINUTE') || null
}

/**
 * Paces the calls to each provider so they stay under its quota: at most
 * `AI_MAX_REQUESTS_PER_MINUTE` starts per sliding minute, and a pause after a 429
 * (the provider's `retry-after`, else an exponential backoff).
 */
export default class AiRateLimitService {
  /**
   * Waits for a free slot of `key` and takes it. `false` when none frees up within
   * `maxWaitMs`: better a standby provider or a canned line than a frozen game.
   */
  async acquire(key: string, maxWaitMs: number): Promise<boolean> {
    const pace = paceOf(key)
    const deadline = Date.now() + maxWaitMs

    pace.waiting++
    try {
      for (;;) {
        const now = Date.now()
        const wait = this.waitOf(pace, now)
        if (wait === 0) {
          pace.starts.push(now)
          pace.inFlight++
          return true
        }
        if (now + wait > deadline) return false
        await sleep(wait)
      }
    } finally {
      pace.waiting--
    }
  }

  /** The call that took a slot is over. */
  release(key: string): void {
    const pace = paceOf(key)
    pace.inFlight = Math.max(0, pace.inFlight - 1)
  }

  /** The provider answered: the backoff starts over. */
  succeeded(key: string): void {
    paceOf(key).strikes = 0
  }

  /** The provider answered 429: no call to it until `waitMs` (or the backoff) is over. */
  limited(key: string, waitMs: number | null): number {
    const pace = paceOf(key)
    pace.strikes++
    const backoff = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** (pace.strikes - 1))
    const delay = waitMs ?? backoff * (0.75 + Math.random() * 0.5)
    pace.blockedUntil = Math.max(pace.blockedUntil, Date.now() + delay)
    return delay
  }

  /** Not paused first, then the fewest calls in the last minute: spreads the load over the keys. */
  leastBusyFirst<T extends { uuid: string }>(providers: T[]): T[] {
    const now = Date.now()
    const load = (provider: T) => {
      const pace = paceOf(provider.uuid)
      this.waitOf(pace, now)
      return [pace.blockedUntil > now ? 1 : 0, pace.starts.length + pace.inFlight]
    }
    return providers
      .map((provider) => ({ provider, load: load(provider) }))
      .sort((a, b) => a.load[0] - b.load[0] || a.load[1] - b.load[1])
      .map(({ provider }) => provider)
  }

  snapshot(): AiPaceSnapshot[] {
    const now = Date.now()
    return [...paces.entries()].map(([key, pace]) => {
      this.waitOf(pace, now)
      return {
        key,
        requestsLastMinute: pace.starts.length,
        maxRequestsPerMinute: maxPerMinute(),
        inFlight: pace.inFlight,
        waiting: pace.waiting,
        blockedUntil: pace.blockedUntil > now ? new Date(pace.blockedUntil).toISOString() : null,
        strikes: pace.strikes,
      }
    })
  }

  private waitOf(pace: Pace, now: number): number {
    while (pace.starts.length && pace.starts[0] <= now - WINDOW_MS) pace.starts.shift()

    const limit = maxPerMinute()
    const windowWait = limit && pace.starts.length >= limit ? pace.starts[0] + WINDOW_MS - now : 0
    return Math.max(0, pace.blockedUntil - now, windowWait)
  }
}
