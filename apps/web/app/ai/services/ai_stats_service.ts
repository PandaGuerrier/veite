import { inject } from '@adonisjs/core'
import db from '@adonisjs/lucid/services/db'

import AiRequest from '#ai/models/ai_request'
import AiRateLimitService from '#ai/services/ai_rate_limit_service'
import type { AiRateLimitHeaders } from '#ai/types/ai_rate_limit_service'
import type { AiRequestLogInput } from '#ai/types/ai_request_log_service'
import type {
  AiStatsCounters,
  AiStatsEvent,
  AiStatsGroup,
  AiStatsLatency,
  AiStatsProvider,
  AiStatsSnapshot,
} from '#ai/types/ai_stats_service'
import env from '#start/env'

/** How long a caller may wait for a slot of the pacing queue before a standby provider is tried. */
export const AI_MAX_QUEUE_WAIT_MS = 4000

const MINUTE_MS = 60_000
const MINUTES_KEPT = 60
const DURATIONS_KEPT = 300
const EVENTS_KEPT = 30
const PLAYERS_SHOWN = 15

// float8: Postgres sums bigints as strings.
const COUNTERS = `
  count(*) filter (where status <> 'fallback')::float8 as requests,
  count(*) filter (where status = 'ok')::float8 as ok,
  count(*) filter (where status = 'error')::float8 as errors,
  count(*) filter (where rate_limited)::float8 as rate_limited,
  count(*) filter (where status = 'fallback')::float8 as fallbacks,
  count(*) filter (where standby and status = 'ok')::float8 as standby,
  coalesce(sum(input_tokens), 0)::float8 as input_tokens,
  coalesce(sum(output_tokens), 0)::float8 as output_tokens,
  coalesce(sum(cached_tokens), 0)::float8 as cached_tokens,
  coalesce(sum(reasoning_tokens), 0)::float8 as reasoning_tokens,
  coalesce(sum(duration_ms), 0)::float8 as duration_ms_total,
  coalesce(sum(queue_ms), 0)::float8 as queue_ms_total`

type Row = Record<string, any>

function emptyCounters(): AiStatsCounters {
  return {
    requests: 0,
    ok: 0,
    errors: 0,
    rateLimited: 0,
    fallbacks: 0,
    standby: 0,
    inputTokens: 0,
    outputTokens: 0,
    cachedTokens: 0,
    reasoningTokens: 0,
    durationMsTotal: 0,
    queueMsTotal: 0,
  }
}

function countersOf(row: Row | undefined): AiStatsCounters {
  if (!row) return emptyCounters()
  return {
    requests: Number(row.requests),
    ok: Number(row.ok),
    errors: Number(row.errors),
    rateLimited: Number(row.rate_limited),
    fallbacks: Number(row.fallbacks),
    standby: Number(row.standby),
    inputTokens: Number(row.input_tokens),
    outputTokens: Number(row.output_tokens),
    cachedTokens: Number(row.cached_tokens),
    reasoningTokens: Number(row.reasoning_tokens),
    durationMsTotal: Number(row.duration_ms_total),
    queueMsTotal: Number(row.queue_ms_total),
  }
}

function add(into: AiStatsCounters, from: AiStatsCounters): void {
  for (const key of Object.keys(from) as (keyof AiStatsCounters)[]) into[key] += from[key]
}

function latencyOf(durations: number[]): AiStatsLatency {
  if (!durations.length) return { avgMs: null, p50Ms: null, p95Ms: null, maxMs: null }
  const sorted = [...durations].sort((a, b) => a - b)
  const at = (ratio: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))]
  return {
    avgMs: Math.round(sorted.reduce((sum, ms) => sum + ms, 0) / sorted.length),
    p50Ms: at(0.5),
    p95Ms: at(0.95),
    maxMs: sorted[sorted.length - 1],
  }
}

function iso(value: Date | string): string {
  return new Date(value).toISOString()
}

function eventOf(row: Row): AiStatsEvent {
  return {
    at: iso(row.created_at),
    provider: row.provider,
    purpose: row.purpose,
    message: String(row.error).slice(0, 500),
  }
}

// The last rate-limit headers of each provider: live data, not worth a column.
const quotas = new Map<string, { quota: AiRateLimitHeaders; at: string }>()

/**
 * The AI calls  kept in `ai_requests`, one row each, and
 * counted for the admin: tokens, 429s, fallbacks, latency, per minute, provider,
 * purpose and player. Fed by `AiRequestLogService.record`.
 */
@inject()
export default class AiStatsService {
  constructor(protected rateLimit: AiRateLimitService) {}

  async record(input: AiRequestLogInput): Promise<void> {
    const fallback = input.status === 'fallback'
    if (input.provider && input.quota) {
      quotas.set(input.provider, { quota: input.quota, at: new Date().toISOString() })
    }

    await AiRequest.create({
      status: input.status,
      purpose: input.purpose?.slice(0, 191) ?? null,
      player: input.player?.slice(0, 191) ?? null,
      provider: input.provider,
      model: input.model,
      endpoint: input.endpoint,
      rateLimited: !fallback && !!input.rateLimited,
      standby: !fallback && !!input.standby,
      inputTokens: fallback ? 0 : (input.usage?.inputTokens ?? 0),
      outputTokens: fallback ? 0 : (input.usage?.outputTokens ?? 0),
      cachedTokens: fallback ? 0 : (input.usage?.cachedTokens ?? 0),
      reasoningTokens: fallback ? 0 : (input.usage?.reasoningTokens ?? 0),
      durationMs: fallback ? null : input.durationMs,
      queueMs: fallback ? 0 : (input.queueMs ?? 0),
      error: input.error?.slice(0, 2000) ?? null,
    })
  }

  async snapshot(): Promise<AiStatsSnapshot> {
    const now = Date.now()
    const currentMinute = Math.floor(now / MINUTE_MS) * MINUTE_MS
    const firstMinute = new Date(currentMinute - (MINUTES_KEPT - 1) * MINUTE_MS)

    const rows = (sql: string, bindings: unknown[] = []) =>
      db.rawQuery(sql, bindings as any[]).then((result) => result.rows as Row[])

    const [
      [total],
      minuteRows,
      providerRows,
      purposeRows,
      playerRows,
      providerInfos,
      providerErrors,
      durationRows,
      providerDurations,
      rateLimitRows,
      errorRows,
    ] = await Promise.all([
      rows(`select ${COUNTERS}, min(created_at) as first_at from ai_requests`),
      rows(
        `select date_trunc('minute', created_at) as minute, ${COUNTERS}
         from ai_requests where created_at >= ? group by 1`,
        [firstMinute]
      ),
      rows(
        `select provider as name, ${COUNTERS}
         from ai_requests where provider is not null group by provider`
      ),
      // "Intro appli · Glooble", "Intro appli · #Gram"… are one purpose.
      rows(
        `select split_part(coalesce(purpose, 'Autre'), ' · ', 1) as name, ${COUNTERS}
         from ai_requests group by 1
         order by sum(input_tokens + output_tokens) desc`
      ),
      rows(
        `select player as name, ${COUNTERS}
         from ai_requests where player is not null group by player
         order by sum(input_tokens + output_tokens) desc limit ?`,
        [PLAYERS_SHOWN]
      ),
      rows(
        `select distinct on (provider) provider, model, endpoint
         from ai_requests where provider is not null and model is not null
         order by provider, created_at desc`
      ),
      rows(
        `select distinct on (provider) provider, error, created_at
         from ai_requests where provider is not null and error is not null
         order by provider, created_at desc`
      ),
      rows(
        `select duration_ms from ai_requests
         where status = 'ok' and duration_ms is not null
         order by created_at desc limit ?`,
        [DURATIONS_KEPT]
      ),
      rows(
        `select provider, duration_ms from (
           select provider, duration_ms,
             row_number() over (partition by provider order by created_at desc) as rank
           from ai_requests
           where status = 'ok' and duration_ms is not null and provider is not null
         ) recent where rank <= ?`,
        [DURATIONS_KEPT]
      ),
      rows(
        `select created_at, provider, purpose, error from ai_requests
         where error is not null and rate_limited order by created_at desc limit ?`,
        [EVENTS_KEPT]
      ),
      rows(
        `select created_at, provider, purpose, error from ai_requests
         where error is not null and not rate_limited order by created_at desc limit ?`,
        [EVENTS_KEPT]
      ),
    ])

    const minutes = new Map(
      minuteRows.map((row) => [new Date(row.minute).getTime(), countersOf(row)])
    )
    const lastHour = emptyCounters()
    const series = Array.from({ length: MINUTES_KEPT }, (_, index) => {
      const minute = currentMinute - (MINUTES_KEPT - 1 - index) * MINUTE_MS
      const counters = minutes.get(minute) ?? emptyCounters()
      add(lastHour, counters)
      return { at: new Date(minute).toISOString(), ...counters }
    })

    const groups = (list: Row[]): AiStatsGroup[] =>
      list.map((row) => ({ name: row.name, ...countersOf(row) }))
    const byProvider = <T>(list: Row[], map: (row: Row) => T) =>
      new Map(list.map((row) => [row.provider as string, map(row)]))
    const infos = byProvider(providerInfos, (row) => row)
    const lastErrors = byProvider(providerErrors, (row) => row)
    const durations = new Map<string, number[]>()
    for (const row of providerDurations) {
      durations.set(row.provider, [...(durations.get(row.provider) ?? []), row.duration_ms])
    }

    return {
      startedAt: total.first_at ? iso(total.first_at) : null,
      now: new Date(now).toISOString(),
      totals: countersOf(total),
      latency: latencyOf(durationRows.map((row) => row.duration_ms)),
      // The minute under way plus the one before it, scaled: a stable per-minute rate.
      lastMinute: this.lastMinute(now, currentMinute, minutes),
      lastHour,
      minutes: series,
      providers: providerRows.map((row): AiStatsProvider => {
        const name = row.name as string
        const lastError = lastErrors.get(name)
        return {
          name,
          ...countersOf(row),
          model: infos.get(name)?.model ?? null,
          endpoint: infos.get(name)?.endpoint ?? null,
          latency: latencyOf(durations.get(name) ?? []),
          quota: quotas.get(name)?.quota ?? null,
          quotaAt: quotas.get(name)?.at ?? null,
          lastError: lastError?.error ?? null,
          lastErrorAt: lastError ? iso(lastError.created_at) : null,
        }
      }),
      purposes: groups(purposeRows),
      players: groups(playerRows),
      pacing: this.rateLimit.snapshot(),
      recentRateLimits: rateLimitRows.map(eventOf),
      recentErrors: errorRows.map(eventOf),
      config: {
        maxRequestsPerMinute: env.get('AI_MAX_REQUESTS_PER_MINUTE') || null,
        maxQueueWaitMs: AI_MAX_QUEUE_WAIT_MS,
      },
    }
  }

  private lastMinute(
    now: number,
    currentMinute: number,
    minutes: Map<number, AiStatsCounters>
  ): AiStatsCounters {
    const elapsed = (now - currentMinute) / MINUTE_MS
    const current = minutes.get(currentMinute) ?? emptyCounters()
    const previous = minutes.get(currentMinute - MINUTE_MS) ?? emptyCounters()
    const result = emptyCounters()
    for (const key of Object.keys(result) as (keyof AiStatsCounters)[]) {
      result[key] = Math.round(current[key] + previous[key] * (1 - elapsed))
    }
    return result
  }
}
