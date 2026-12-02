import { XMLParser } from 'fast-xml-parser'
import { DateTime } from 'luxon'

import type Source from '#articles/models/source'
import type FeedClient from '#articles/services/feed_client'
import { firstImage, httpUrl, plainText } from '#articles/services/text'
import type { FeedDriver, IngestedArticle } from '#articles/types/ingestion_service'

type Node = Record<string, any>

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  // Entities are decoded once, by `plainText`: a title holding `&lt;script&gt;` stays text.
  processEntities: false,
  htmlEntities: false,
})

function list<T>(value: T | T[] | undefined): T[] {
  if (value === undefined || value === null) return []
  return Array.isArray(value) ? value : [value]
}

function text(value: unknown): string {
  if (value === undefined || value === null) return ''
  if (typeof value === 'object') return text((value as Node)['#text'])
  return String(value)
}

/** Atom has several `<link>`: the page is the `alternate` one (or the one without `rel`). */
function atomLink(entry: Node) {
  const links = list<Node | string>(entry.link)
  const page =
    links.find((link) => typeof link === 'object' && link['@_rel'] === 'alternate') ??
    links.find((link) => typeof link === 'object' && !link['@_rel']) ??
    links[0]
  return typeof page === 'object' ? page?.['@_href'] : page
}

function parseDate(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return null
  const iso = DateTime.fromISO(trimmed, { setZone: true })
  if (iso.isValid) return iso
  const rfc = DateTime.fromRFC2822(trimmed, { setZone: true })
  if (rfc.isValid) return rfc
  const native = DateTime.fromJSDate(new Date(trimmed))
  return native.isValid ? native : null
}

function image(item: Node, html: string) {
  const media = list<Node>(item['media:thumbnail'])[0] ?? list<Node>(item['media:content'])[0]
  const enclosure = list<Node>(item.enclosure).find((entry) =>
    String(entry['@_type'] ?? '').startsWith('image/')
  )
  return httpUrl(media?.['@_url']) ?? httpUrl(enclosure?.['@_url']) ?? firstImage(html)
}

/** RSS 2.0, RSS 1.0 (RDF) and Atom: most blogs, GitHub releases, Reddit, Lobsters… */
export default class RssDriver implements FeedDriver {
  async fetch(source: Source, client: FeedClient): Promise<IngestedArticle[]> {
    const xml = await client.text(source.url, {
      accept: 'application/atom+xml, application/rss+xml, application/xml, text/xml',
    })
    return parseFeed(xml)
  }
}

export function parseFeed(xml: string): IngestedArticle[] {
  const document = parser.parse(xml) as Node
  const atom = list<Node>(document.feed?.entry)
  const rss = [...list<Node>(document.rss?.channel?.item), ...list<Node>(document['rdf:RDF']?.item)]

  const articles: IngestedArticle[] = []
  for (const item of [...atom, ...rss]) {
    const isAtom = atom.includes(item)
    const html = text(item['content:encoded'] ?? item.content ?? item.description ?? item.summary)
    // Feeds without CDATA escape their HTML: decode it once to get real markup back.
    const markup = html.includes('<') ? html : plainText(html)
    const url = httpUrl(isAtom ? atomLink(item) : text(item.link) || text(item.guid))
    const title = plainText(text(item.title))
    const publishedAt = parseDate(
      text(item.pubDate ?? item.published ?? item.updated ?? item['dc:date'])
    )
    // Without a link, a title or a date, there is nothing to open or to rank.
    if (!url || !title || !publishedAt) continue

    articles.push({
      externalId: text(item.guid ?? item.id) || url,
      url,
      title,
      summary: plainText(markup),
      imageUrl: image(item, markup),
      author: plainText(text(item['dc:creator'] ?? item.author?.name ?? item.author)) || null,
      publishedAt,
    })
  }
  return articles
}
