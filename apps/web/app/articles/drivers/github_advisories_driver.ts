import { DateTime } from 'luxon'

import { severityOf } from '#articles/enums/severity'
import type Source from '#articles/models/source'
import type FeedClient from '#articles/services/feed_client'
import { githubHeaders } from '#articles/services/github'
import type { FeedDriver, IngestedArticle } from '#articles/types/ingestion_service'

interface Advisory {
  ghsa_id: string
  cve_id: string | null
  html_url: string
  summary: string
  description: string | null
  severity: string
  published_at: string
  cvss: { score: number | null } | null
  vulnerabilities: { package: { ecosystem: string; name: string } | null }[] | null
}

/** GitHub's ecosystems, as the topics of `enums/topic.ts`. */
const ECOSYSTEM_TOPICS: Record<string, string> = {
  npm: 'node',
  pip: 'python',
  rubygems: 'ruby',
  go: 'go',
  maven: 'java',
  nuget: 'dotnet',
  composer: 'php',
  rust: 'rust',
  pub: 'mobile',
  swift: 'mobile',
  actions: 'devops',
}

/** Advisories reviewed by GitHub: vulnerabilities in packages, with the ecosystem they hit. */
export default class GithubAdvisoriesDriver implements FeedDriver {
  async fetch(source: Source, client: FeedClient): Promise<IngestedArticle[]> {
    const url = new URL(source.url)
    url.searchParams.set('type', 'reviewed')
    url.searchParams.set('sort', 'published')
    url.searchParams.set('per_page', '100')

    const advisories = await client.json<Advisory[]>(url.toString(), githubHeaders())
    return advisories.map((advisory) => {
      const packages = (advisory.vulnerabilities ?? []).flatMap((entry) => entry.package ?? [])
      const names = [...new Set(packages.map((entry) => entry.name))].slice(0, 3)
      return {
        externalId: advisory.ghsa_id,
        url: advisory.html_url,
        title: names.length ? `${advisory.summary} (${names.join(', ')})` : advisory.summary,
        summary: advisory.description ?? '',
        severity: severityOf(advisory.severity),
        popularity: Math.round((advisory.cvss?.score ?? 0) * 10),
        topics: [
          ...new Set(
            packages.flatMap((entry) => ECOSYSTEM_TOPICS[entry.ecosystem.toLowerCase()] ?? [])
          ),
        ],
        publishedAt: DateTime.fromISO(advisory.published_at),
      }
    })
  }
}
