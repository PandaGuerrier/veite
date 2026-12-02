import { DateTime } from 'luxon'

import env from '#start/env'

import { severityOf } from '#articles/enums/severity'
import type Source from '#articles/models/source'
import type FeedClient from '#articles/services/feed_client'
import type { FeedDriver, IngestedArticle } from '#articles/types/ingestion_service'

/** NVD publishes hundreds of CVEs a day: only the serious ones are worth a card. */
const MIN_SCORE = 7
const WINDOW_DAYS = 3

interface NvdMetric {
  cvssData: { baseScore: number; baseSeverity?: string }
}

interface NvdResponse {
  vulnerabilities: {
    cve: {
      id: string
      published: string
      descriptions: { lang: string; value: string }[]
      metrics?: Record<string, NvdMetric[]>
    }
  }[]
}

export default class NvdDriver implements FeedDriver {
  async fetch(source: Source, client: FeedClient): Promise<IngestedArticle[]> {
    const now = DateTime.utc()
    const url = new URL(source.url)
    url.searchParams.set('pubStartDate', now.minus({ days: WINDOW_DAYS }).toISO()!)
    url.searchParams.set('pubEndDate', now.toISO()!)
    url.searchParams.set('resultsPerPage', '2000')

    const apiKey = env.get('NVD_API_KEY')
    const { vulnerabilities } = await client.json<NvdResponse>(
      url.toString(),
      apiKey ? { apiKey } : {}
    )

    const articles: IngestedArticle[] = []
    for (const { cve } of vulnerabilities) {
      const metric = Object.entries(cve.metrics ?? {})
        // Newest CVSS version first: cvssMetricV40, V31, V30, V2.
        .sort(([a], [b]) => b.localeCompare(a))
        .flatMap(([, metrics]) => metrics)[0]
      const score = metric?.cvssData.baseScore ?? 0
      if (score < MIN_SCORE) continue

      const description =
        cve.descriptions.find((entry) => entry.lang === 'en')?.value ??
        cve.descriptions[0]?.value ??
        ''
      articles.push({
        externalId: cve.id,
        url: `https://nvd.nist.gov/vuln/detail/${cve.id}`,
        title: `${cve.id} · CVSS ${score.toFixed(1)}`,
        summary: description,
        severity: severityOf(metric.cvssData.baseSeverity) ?? (score >= 9 ? 'critical' : 'high'),
        popularity: Math.round(score * 10),
        // NVD dates have no offset and are UTC.
        publishedAt: DateTime.fromISO(cve.published, { zone: 'utc' }),
      })
    }
    return articles
  }
}
