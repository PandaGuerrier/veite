import logger from '@adonisjs/core/services/logger'
import { DateTime } from 'luxon'

import DevtoDriver from '#articles/drivers/devto_driver'
import GithubAdvisoriesDriver from '#articles/drivers/github_advisories_driver'
import GithubTrendingDriver from '#articles/drivers/github_trending_driver'
import HackerNewsDriver from '#articles/drivers/hacker_news_driver'
import NvdDriver from '#articles/drivers/nvd_driver'
import RssDriver from '#articles/drivers/rss_driver'
import { SOURCE_CATALOG } from '#articles/enums/source_catalog'
import { isTopic, topicsOf } from '#articles/enums/topic'
import Article from '#articles/models/article'
import Source from '#articles/models/source'
import FeedClient from '#articles/services/feed_client'
import { githubCard, httpUrl, previewImage, truncate } from '#articles/services/text'
import type { SourceDriver } from '#articles/enums/source_driver'
import type {
  CatalogSource,
  FeedDrivers,
  IngestedArticle,
  IngestionReport,
} from '#articles/types/ingestion_service'
import { inject } from '@adonisjs/core'

const DRIVERS: FeedDrivers = {
  rss: new RssDriver(),
  nvd: new NvdDriver(),
  github_advisories: new GithubAdvisoriesDriver(),
  github_trending: new GithubTrendingDriver(),
  hacker_news: new HackerNewsDriver(),
  devto: new DevtoDriver(),
}

/** Feeds fetched at once: enough to finish quickly, few enough to stay polite. */
const CONCURRENCY = 6
const TITLE_MAX = 300
const SUMMARY_MAX = 600
/** A feed's back catalogue is not news. */
const MAX_AGE_DAYS = 30
const MAX_TOPICS = 6
/** Pages asked for their picture per feed and per run: a first run catches up over a few. */
const IMAGES_PER_RUN = 25
const IMAGE_CONCURRENCY = 5
/** Their pages carry the same site-wide picture for every entry: a generated cover reads better. */
const NO_PAGE_IMAGE: SourceDriver[] = ['nvd', 'github_advisories']

@inject()
export default class IngestionService {
  constructor(protected client: FeedClient) {}

  /** Brings the `sources` table in line with the catalog; the feeds' fetch state is kept. */
  async syncCatalog(catalog: CatalogSource[] = SOURCE_CATALOG) {
    const keys = catalog.map((source) => source.key)
    for (const { key, topics = [], ...attributes } of catalog) {
      await Source.updateOrCreate({ key }, { ...attributes, topics, isActive: true })
    }
    await Source.query().whereNotIn('key', keys).update({ is_active: false })
  }

  /** Fetches every active feed; one failing never stops the others. */
  async run(): Promise<IngestionReport> {
    await this.syncCatalog()
    const sources = await Source.query().where('is_active', true).orderBy('key')
    const report: IngestionReport = { sources: sources.length, failed: [], created: 0 }

    const queue = [...sources]
    const worker = async () => {
      for (let source = queue.shift(); source; source = queue.shift()) {
        try {
          report.created += await this.ingest(source)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          report.failed.push({ key: source.key, error: message })
          logger.warn({ source: source.key, err: error }, 'feed ingestion failed')
          await source.merge({ lastError: truncate(message, 500) }).save()
        }
      }
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker))
    return report
  }

  /** Stores what one feed publishes now; returns how many articles are new. */
  async ingest(source: Source) {
    const fetched = await DRIVERS[source.driver].fetch(source, this.client)
    const oldest = DateTime.now().minus({ days: MAX_AGE_DAYS })
    const now = DateTime.now()

    const rows = new Map<string, Partial<Article>>()
    for (const item of fetched) {
      const row = this.row(source, item)
      if (!row || !item.publishedAt.isValid || item.publishedAt < oldest) continue
      // A date in the future would pin the article at the top of every deck.
      rows.set(row.externalId!, { ...row, publishedAt: DateTime.min(item.publishedAt, now) })
    }

    const externalIds = [...rows.keys()]
    const known = externalIds.length
      ? await Article.query()
          .where('source_uuid', source.uuid)
          .whereIn('external_id', externalIds)
          .select('external_id')
      : []
    await Article.updateOrCreateMany(['sourceUuid', 'externalId'], [...rows.values()])

    await source.merge({ lastFetchedAt: now, lastError: null }).save()
    await this.resolveImages(source)
    return externalIds.length - known.length
  }

  /**
   * Feeds rarely carry a picture: the article's own page is asked for its link preview
   * (`og:image`), once per article. A page that fails or has none leaves the generated cover.
   */
  async resolveImages(source: Source) {
    if (NO_PAGE_IMAGE.includes(source.driver)) return

    const queue = await Article.query()
      .where('source_uuid', source.uuid)
      .whereNull('image_url')
      .whereNull('image_checked_at')
      .orderBy('published_at', 'desc')
      .limit(IMAGES_PER_RUN)

    const worker = async () => {
      for (let article = queue.shift(); article; article = queue.shift()) {
        const imageUrl =
          githubCard(article.url) ??
          (await this.client
            .page(article.url)
            .then((html) => previewImage(html, article!.url))
            .catch(() => null))
        await article.merge({ imageUrl, imageCheckedAt: DateTime.now() }).save()
      }
    }
    await Promise.all(Array.from({ length: IMAGE_CONCURRENCY }, worker))
  }

  private row(source: Source, item: IngestedArticle): Partial<Article> | null {
    const url = httpUrl(item.url)
    const title = item.title.trim()
    if (!url || !title || !item.externalId) return null

    const summary = truncate(item.summary.trim(), SUMMARY_MAX)
    const topics = [
      ...new Set([
        ...source.topics,
        ...(item.topics ?? []).map((topic) => topic.toLowerCase()).filter(isTopic),
        ...topicsOf(`${title} ${summary}`),
      ]),
    ].slice(0, MAX_TOPICS)

    return {
      sourceUuid: source.uuid,
      externalId: item.externalId.slice(0, 512),
      url,
      title: truncate(title, TITLE_MAX),
      summary,
      // Left out when the feed has none: a re-fetch must not erase the one found on the page.
      ...(httpUrl(item.imageUrl) ? { imageUrl: httpUrl(item.imageUrl) } : {}),
      author: item.author?.trim().slice(0, 255) || null,
      category: source.category,
      topics,
      popularity: Math.max(0, Math.round(item.popularity ?? 0)),
      severity: item.severity ?? null,
    }
  }
}
