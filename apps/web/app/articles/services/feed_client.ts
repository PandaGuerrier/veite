import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

import FeedException from '#articles/exceptions/feed_exception'

const TIMEOUT_MS = 15_000
// Reddit and a few others refuse requests without a descriptive agent.
const USER_AGENT = 'veite/1.0 (tech watch aggregator)'

type Headers = Record<string, string>

const PAGE_TIMEOUT_MS = 8_000
/** The `<head>` is all that is read of a page: its meta tags sit in the first kilobytes. */
const PAGE_MAX_BYTES = 256 * 1024
const PAGE_MAX_REDIRECTS = 3

function isPrivateAddress(address: string) {
  if (isIP(address) === 6) {
    const lower = address.toLowerCase()
    if (lower.startsWith('::ffff:')) return isPrivateAddress(lower.slice(7))
    return lower === '::' || lower === '::1' || /^f[cd]/.test(lower) || /^fe[89ab]/.test(lower)
  }
  const [a, b] = address.split('.').map(Number)
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  )
}

/**
 * Article links come from anyone (a Hacker News submission…): the server must never be
 * talked into fetching its own network.
 */
async function assertPublic(url: URL) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new FeedException(`${url.protocol} links are not fetched`)
  }
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const addresses = isIP(host)
    ? [host]
    : (await lookup(host, { all: true })).map((entry) => entry.address)
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new FeedException(`${url.hostname} is not a public host`)
  }
}

/** The one door to the outside for the feed drivers: swapped for canned answers in tests. */
export default class FeedClient {
  async text(url: string, headers: Headers = {}): Promise<string> {
    const response = await this.request(url, headers)
    return response.text()
  }

  async json<T>(url: string, headers: Headers = {}): Promise<T> {
    const response = await this.request(url, { accept: 'application/json', ...headers })
    return (await response.json()) as T
  }

  /**
   * The start of an article's page, for its meta tags. Unlike the feeds, these URLs are
   * not chosen by Veite: every hop is checked to be a public host.
   */
  async page(url: string): Promise<string> {
    let target = new URL(url)
    for (let hop = 0; hop <= PAGE_MAX_REDIRECTS; hop++) {
      await assertPublic(target)
      const response = await fetch(target, {
        headers: { 'user-agent': USER_AGENT, 'accept': 'text/html' },
        redirect: 'manual',
        signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
      }).catch((error: Error) => {
        throw new FeedException(`${target.host} is unreachable: ${error.message}`)
      })

      const location = response.headers.get('location')
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel()
        target = new URL(location, target)
        continue
      }
      if (!response.ok) throw new FeedException(`${target.host} answered ${response.status}`)
      if (!(response.headers.get('content-type') ?? '').includes('html')) {
        await response.body?.cancel()
        return ''
      }
      return readStart(response)
    }
    throw new FeedException(`${new URL(url).host} redirects too many times`)
  }

  private async request(url: string, headers: Headers) {
    const response = await fetch(url, {
      headers: { 'user-agent': USER_AGENT, ...headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch((error: Error) => {
      throw new FeedException(`${new URL(url).host} is unreachable: ${error.message}`)
    })
    if (!response.ok) {
      throw new FeedException(`${new URL(url).host} answered ${response.status}`)
    }
    return response
  }
}

async function readStart(response: Response) {
  if (!response.body) return ''
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let html = ''
  let bytes = 0
  while (bytes < PAGE_MAX_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    bytes += value.byteLength
    html += decoder.decode(value, { stream: true })
    if (html.includes('</head>')) break
  }
  await reader.cancel().catch(() => {})
  return html
}
