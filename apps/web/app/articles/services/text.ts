const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

function decodeEntities(text: string) {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] !== '#') return ENTITIES[entity.toLowerCase()] ?? match
    const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : +entity.slice(1)
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
  })
}

/** Feed HTML down to one line of plain text. */
export function plainText(html: string) {
  return decodeEntities(
    html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim()
}

/** Cut on a word, with an ellipsis, when it is longer than `max`. */
export function truncate(text: string, max: number) {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

export function firstImage(html: string): string | null {
  const src = /<img[^>]+src=["']([^"']+)["']/i.exec(html)?.[1]
  return src?.startsWith('http') ? decodeEntities(src) : null
}

const META_IMAGES = ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']

/** The picture a page declares for link previews (`og:image`, then Twitter's), absolute. */
export function previewImage(html: string, pageUrl: string): string | null {
  const found = new Map<string, string>()
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attribute = (name: string) =>
      new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')
        .exec(tag)
        ?.slice(1)
        .find((value) => value !== undefined)
    const key = (attribute('property') ?? attribute('name'))?.toLowerCase()
    const content = attribute('content')
    if (key && content && META_IMAGES.includes(key) && !found.has(key)) found.set(key, content)
  }

  for (const key of META_IMAGES) {
    const content = found.get(key)
    if (!content) continue
    try {
      const url = httpUrl(new URL(decodeEntities(content.trim()), pageUrl).toString())
      if (url) return url
    } catch {
      // A malformed address: try the next tag.
    }
  }
  return null
}

const GITHUB_PAGE = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)(?:\/|$)/

/** GitHub draws a social card for every repository: no need to fetch its pages for it. */
export function githubCard(url: string): string | null {
  const match = GITHUB_PAGE.exec(url)
  return match ? `https://opengraph.githubassets.com/1/${match[1]}/${match[2]}` : null
}

export function httpUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}
