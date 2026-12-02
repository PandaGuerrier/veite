export const SOURCE_DRIVERS = [
  'rss',
  'nvd',
  'github_advisories',
  'github_trending',
  'hacker_news',
  'devto',
] as const

export type SourceDriver = (typeof SOURCE_DRIVERS)[number]
