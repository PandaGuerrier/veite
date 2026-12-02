import FeedException from '#articles/exceptions/feed_exception'

const TIMEOUT_MS = 15_000
// Reddit and a few others refuse requests without a descriptive agent.
const USER_AGENT = 'veite/1.0 (tech watch aggregator)'

type Headers = Record<string, string>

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
