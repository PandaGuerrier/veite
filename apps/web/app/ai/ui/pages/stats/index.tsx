import { usePoll } from '@inertiajs/react'
import { Badge } from '@workspace/ui/components/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@workspace/ui/components/chart'
import { Progress } from '@workspace/ui/components/progress'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from '@workspace/ui/components/recharts'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'

import AdminLayout from '#common/ui/components/admin_layout'
import Heading from '#common/ui/components/heading'
import { Main } from '#common/ui/components/main'

import { AI_REASONING_EFFORT_LABELS } from '#ai/ui/components/ai_provider_labels'
import type { AiRateLimitHeaders } from '#ai/types/ai_rate_limit_service'
import type {
  AiStatsCounters,
  AiStatsEvent,
  AiStatsGroup,
  AiStatsSnapshot,
} from '#ai/types/ai_stats_service'

import type { InertiaProps } from '#core/ui/types'
import type { Data } from '@generated/data'

type PageProps = InertiaProps<{
  stats: AiStatsSnapshot
  providers: Data.Ai.AiProvider.Variants['forList'][]
}>

const POLL_MS = 2000

const number = new Intl.NumberFormat('fr-FR')
const fmt = (value: number | null | undefined) => (value == null ? '—' : number.format(value))
const pct = (part: number, total: number) =>
  total > 0 ? `${Math.round((part / total) * 100)} %` : '—'
const ms = (value: number | null | undefined) =>
  value == null ? '—' : value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${value} ms`
const time = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR')
const tokensOf = (counters: AiStatsCounters) => counters.inputTokens + counters.outputTokens

const tokensChart = {
  inputTokens: { label: 'Entrée', color: 'var(--chart-1)' },
  outputTokens: { label: 'Sortie', color: 'var(--chart-2)' },
} satisfies ChartConfig

const callsChart = {
  ok: { label: 'OK', color: 'var(--chart-2)' },
  rateLimited: { label: '429', color: 'var(--chart-5)' },
  errors: { label: 'Autres erreurs', color: 'var(--destructive)' },
  fallbacks: { label: 'Phrases de secours', color: 'var(--chart-4)' },
} satisfies ChartConfig

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="gap-1 py-4">
      <CardHeader className="px-4">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      {hint && <CardContent className="px-4 text-xs text-muted-foreground">{hint}</CardContent>}
    </Card>
  )
}

function QuotaBar({
  label,
  remaining,
  limit,
  resetMs,
}: {
  label: string
  remaining: number | null
  limit: number | null
  resetMs: number | null
}) {
  if (remaining === null) return null
  const ratio = limit ? (remaining / limit) * 100 : null
  return (
    <div className="flex flex-col gap-1 text-xs">
      <div className="flex justify-between gap-2">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">
          {`${fmt(remaining)}${limit ? ` / ${fmt(limit)}` : ''} restants · reset ${ms(resetMs)}`}
        </span>
      </div>
      {ratio !== null && (
        <Progress
          value={ratio}
          className={ratio < 15 ? '[&>[data-slot=progress-indicator]]:bg-destructive' : undefined}
        />
      )}
    </div>
  )
}

function Quota({ quota, at }: { quota: AiRateLimitHeaders | null; at: string | null }) {
  if (!quota) {
    return <p className="text-xs text-muted-foreground">Pas encore d'en-têtes de quota reçus.</p>
  }
  return (
    <div className="flex flex-col gap-2">
      <QuotaBar
        label="Tokens (fenêtre du provider)"
        remaining={quota.remainingTokens}
        limit={quota.limitTokens}
        resetMs={quota.resetTokensMs}
      />
      <QuotaBar
        label="Requêtes (fenêtre du provider)"
        remaining={quota.remainingRequests}
        limit={quota.limitRequests}
        resetMs={quota.resetRequestsMs}
      />
      {at && <p className="text-xs text-muted-foreground">{`Lu à ${time(at)}`}</p>}
    </div>
  )
}

function GroupTable({
  title,
  description,
  rows,
}: {
  title: string
  description: string
  rows: AiStatsGroup[]
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead className="text-right">Appels</TableHead>
              <TableHead className="text-right">Tokens entrée</TableHead>
              <TableHead className="text-right">Tokens sortie</TableHead>
              <TableHead className="text-right">Entrée / appel</TableHead>
              <TableHead className="text-right">429</TableHead>
              <TableHead className="text-right">Secours</TableHead>
              <TableHead className="text-right">Part des tokens</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  Aucun appel pour l'instant.
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.name}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell className="text-right tabular-nums">{fmt(row.requests)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmt(row.inputTokens)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmt(row.outputTokens)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {row.requests ? fmt(Math.round(row.inputTokens / row.requests)) : '—'}
                </TableCell>
                <TableCell className="text-right tabular-nums">{fmt(row.rateLimited)}</TableCell>
                <TableCell className="text-right tabular-nums">{fmt(row.fallbacks)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {pct(
                    tokensOf(row),
                    rows.reduce((sum, other) => sum + tokensOf(other), 0)
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function EventList({
  title,
  events,
  empty,
}: {
  title: string
  events: AiStatsEvent[]
  empty: string
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex max-h-80 flex-col gap-2 overflow-y-auto">
        {events.length === 0 && <p className="text-sm text-muted-foreground">{empty}</p>}
        {events.map((event, index) => (
          <div key={`${event.at}-${index}`} className="rounded-md border p-2 text-xs">
            <p className="text-muted-foreground">
              {[time(event.at), event.provider, event.purpose].filter(Boolean).join(' · ')}
            </p>
            <p className="mt-1 font-mono break-words">{event.message}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export default function AiStatsPage({ stats, providers }: PageProps) {
  usePoll(POLL_MS, { only: ['stats', 'providers'] })

  const { totals, lastMinute, lastHour } = stats
  const nameOf = (uuid: string) => providers.find((p) => p.id === uuid)?.name ?? uuid
  const series = stats.minutes.map((minute) => ({
    ...minute,
    label: new Date(minute.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
  }))

  return (
    <AdminLayout breadcrumbs={[{ label: 'Stats IA' }]}>
      <Main>
        <Heading
          title="Stats IA"
          description={`En direct, toutes les ${POLL_MS / 1000} s. ${stats.startedAt ? `Compté depuis le premier appel enregistré (${new Date(stats.startedAt).toLocaleString('fr-FR')}).` : 'Aucun appel enregistré pour l’instant.'}`}
        >
          <Badge variant="outline" className="gap-1.5">
            <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
            {`Live · ${time(stats.now)}`}
          </Badge>
        </Heading>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Stat
            label="Tokens / min"
            value={fmt(tokensOf(lastMinute))}
            hint={`${fmt(lastMinute.inputTokens)} entrée · ${fmt(lastMinute.outputTokens)} sortie`}
          />
          <Stat
            label="Appels / min"
            value={fmt(lastMinute.requests)}
            hint={`${fmt(lastMinute.rateLimited)} en 429 · ${fmt(lastMinute.fallbacks)} secours`}
          />
          <Stat
            label="Tokens (1 h)"
            value={fmt(tokensOf(lastHour))}
            hint={`${fmt(lastHour.requests)} appels`}
          />
          <Stat
            label="Tokens (total)"
            value={fmt(tokensOf(totals))}
            hint={`${fmt(totals.requests)} appels · ${totals.requests ? fmt(Math.round(tokensOf(totals) / totals.requests)) : '—'} / appel`}
          />
          <Stat
            label="429 (total)"
            value={fmt(totals.rateLimited)}
            hint={`${pct(totals.rateLimited, totals.requests)} des appels · ${fmt(lastHour.rateLimited)} sur 1 h`}
          />
          <Stat
            label="Phrases de secours"
            value={fmt(totals.fallbacks)}
            hint={`${pct(totals.fallbacks, totals.requests + totals.fallbacks)} des répliques sans IA`}
          />
          <Stat
            label="Secours par un autre provider"
            value={fmt(totals.standby)}
            hint="Réponses données pendant que l'actif était limité"
          />
          <Stat
            label="Erreurs"
            value={fmt(totals.errors)}
            hint={`${pct(totals.errors, totals.requests)} des appels (429 inclus)`}
          />
          <Stat
            label="Latence"
            value={ms(stats.latency.p50Ms)}
            hint={`médiane · p95 ${ms(stats.latency.p95Ms)} · max ${ms(stats.latency.maxMs)}`}
          />
          <Stat
            label="Attente dans la file"
            value={ms(totals.requests ? Math.round(totals.queueMsTotal / totals.requests) : null)}
            hint={`moyenne · plafond ${ms(stats.config.maxQueueWaitMs)}`}
          />
          <Stat
            label="Tokens de raisonnement"
            value={fmt(totals.reasoningTokens)}
            hint={`${pct(totals.reasoningTokens, totals.outputTokens)} de la sortie`}
          />
          <Stat
            label="Tokens en cache"
            value={fmt(totals.cachedTokens)}
            hint={`${pct(totals.cachedTokens, totals.inputTokens)} de l'entrée`}
          />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Tokens par minute</CardTitle>
              <CardDescription>Les 60 dernières minutes</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={tokensChart} className="aspect-auto h-64 w-full">
                <BarChart data={series}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} width={48} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="inputTokens" stackId="t" fill="var(--color-inputTokens)" />
                  <Bar dataKey="outputTokens" stackId="t" fill="var(--color-outputTokens)" />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Appels par minute</CardTitle>
              <CardDescription>{`Maintenant : ${fmt(lastMinute.requests)} / min`}</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={callsChart} className="aspect-auto h-64 w-full">
                <BarChart data={series}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis tickLine={false} axisLine={false} width={48} allowDecimals={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="ok" stackId="c" fill="var(--color-ok)" />
                  <Bar dataKey="rateLimited" stackId="c" fill="var(--color-rateLimited)" />
                  <Bar dataKey="errors" stackId="c" fill="var(--color-errors)" />
                  <Bar dataKey="fallbacks" stackId="c" fill="var(--color-fallbacks)" />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>

        <h3 className="mt-8 mb-3 text-lg font-semibold">Providers</h3>
        <div className="grid gap-4 lg:grid-cols-2">
          {stats.providers.length === 0 && (
            <p className="text-sm text-muted-foreground">Aucun appel enregistré.</p>
          )}
          {stats.providers.map((provider) => {
            const admin = providers.find((p) => p.name === provider.name)
            return (
              <Card key={provider.name}>
                <CardHeader>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    {provider.name}
                    {admin?.exhausted && <Badge variant="destructive">Épuisé</Badge>}
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">
                    {[
                      provider.model,
                      provider.endpoint,
                      admin?.reasoningEffort &&
                        `réflexion ${AI_REASONING_EFFORT_LABELS[admin.reasoningEffort]}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
                    {[
                      ['Appels', fmt(provider.requests)],
                      ['OK', fmt(provider.ok)],
                      ['429', fmt(provider.rateLimited)],
                      ['Erreurs', fmt(provider.errors)],
                      ['En secours', fmt(provider.standby)],
                      ['Tokens entrée', fmt(provider.inputTokens)],
                      ['Tokens sortie', fmt(provider.outputTokens)],
                      ['Raisonnement', fmt(provider.reasoningTokens)],
                      ['En cache', fmt(provider.cachedTokens)],
                      ['Latence médiane', ms(provider.latency.p50Ms)],
                      ['Latence p95', ms(provider.latency.p95Ms)],
                      ['Latence max', ms(provider.latency.maxMs)],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="tabular-nums">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <Quota quota={provider.quota} at={provider.quotaAt} />
                  {provider.lastError && (
                    <p className="font-mono text-xs break-words text-destructive">
                      {`${provider.lastErrorAt ? `${time(provider.lastErrorAt)} — ` : ''}${provider.lastError}`}
                    </p>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>

        <h3 className="mt-8 mb-3 text-lg font-semibold">File d'attente et pauses</h3>
        <Card>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Provider</TableHead>
                  <TableHead className="text-right">Appels sur 60 s</TableHead>
                  <TableHead className="text-right">Plafond / min</TableHead>
                  <TableHead className="text-right">En cours</TableHead>
                  <TableHead className="text-right">En attente</TableHead>
                  <TableHead className="text-right">429 d'affilée</TableHead>
                  <TableHead>En pause jusqu'à</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.pacing.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground">
                      Aucun appel pour l'instant.
                    </TableCell>
                  </TableRow>
                )}
                {stats.pacing.map((pace) => (
                  <TableRow key={pace.key}>
                    <TableCell className="font-medium">{nameOf(pace.key)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmt(pace.requestsLastMinute)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {pace.maxRequestsPerMinute ? fmt(pace.maxRequestsPerMinute) : 'aucun'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(pace.inFlight)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(pace.waiting)}</TableCell>
                    <TableCell className="text-right tabular-nums">{fmt(pace.strikes)}</TableCell>
                    <TableCell>
                      {pace.blockedUntil ? (
                        <Badge variant="destructive">{time(pace.blockedUntil)}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="mt-8 grid gap-6">
          <GroupTable
            title="Où partent les tokens"
            description="Par usage : recommandations, chat de test…"
            rows={stats.purposes}
          />
          <GroupTable
            title="Par utilisateur"
            description="Les 15 utilisateurs qui consomment le plus"
            rows={stats.players}
          />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <EventList
            title="Derniers 429"
            events={stats.recentRateLimits}
            empty="Aucun 429 enregistré."
          />
          <EventList
            title="Dernières erreurs"
            events={stats.recentErrors}
            empty="Aucune erreur enregistrée."
          />
        </div>
      </Main>
    </AdminLayout>
  )
}
