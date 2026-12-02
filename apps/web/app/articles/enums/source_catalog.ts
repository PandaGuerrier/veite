import type { CatalogSource } from '#articles/types/ingestion_service'

const release = (key: string, name: string, repo: string, topics: string[]): CatalogSource => ({
  key: `release-${key}`,
  name: `${name} releases`,
  driver: 'rss',
  url: `https://github.com/${repo}/releases.atom`,
  category: 'release',
  topics,
})

const blog = (key: string, name: string, url: string, topics: string[] = []): CatalogSource => ({
  key: `blog-${key}`,
  name,
  driver: 'rss',
  url,
  category: 'news',
  topics,
})

const reddit = (subreddit: string, topics: string[] = []): CatalogSource => ({
  key: `reddit-${subreddit.toLowerCase()}`,
  name: `r/${subreddit}`,
  driver: 'rss',
  url: `https://www.reddit.com/r/${subreddit}/top/.rss?t=day`,
  category: 'discussion',
  topics,
})

/**
 * The feeds Veite reads out of the box. Synced into the `sources` table on every
 * ingestion: a feed removed from here stops being fetched, its articles stay.
 */
export const SOURCE_CATALOG: CatalogSource[] = [
  // Security
  {
    key: 'nvd',
    name: 'NVD',
    driver: 'nvd',
    url: 'https://services.nvd.nist.gov/rest/json/cves/2.0',
    category: 'security',
    topics: ['security'],
  },
  {
    key: 'github-advisories',
    name: 'GitHub Advisories',
    driver: 'github_advisories',
    url: 'https://api.github.com/advisories',
    category: 'security',
    topics: ['security'],
  },
  {
    key: 'cisa-kev',
    name: 'CISA',
    driver: 'rss',
    url: 'https://www.cisa.gov/cybersecurity-advisories/all.xml',
    category: 'security',
    topics: ['security'],
  },
  {
    key: 'cert-fr',
    name: 'CERT-FR',
    driver: 'rss',
    url: 'https://www.cert.ssi.gouv.fr/alerte/feed/',
    category: 'security',
    topics: ['security'],
  },
  blog('bleepingcomputer', 'BleepingComputer', 'https://www.bleepingcomputer.com/feed/', [
    'security',
  ]),
  blog('hackernews-security', 'The Hacker News', 'https://feeds.feedburner.com/TheHackersNews', [
    'security',
  ]),

  // New frameworks and tools
  {
    key: 'github-trending',
    name: 'GitHub Trending',
    driver: 'github_trending',
    url: 'https://api.github.com/search/repositories',
    category: 'launch',
    topics: ['opensource'],
  },
  {
    key: 'hn-show',
    name: 'Show HN',
    driver: 'hacker_news',
    url: 'https://hn.algolia.com/api/v1/search?tags=show_hn&numericFilters=points>50',
    category: 'launch',
  },
  {
    key: 'producthunt',
    name: 'Product Hunt',
    driver: 'rss',
    url: 'https://www.producthunt.com/feed?category=developer-tools',
    category: 'launch',
  },

  // What the community reads
  {
    key: 'hn-front',
    name: 'Hacker News',
    driver: 'hacker_news',
    url: 'https://hn.algolia.com/api/v1/search?tags=front_page',
    category: 'discussion',
  },
  {
    key: 'lobsters',
    name: 'Lobsters',
    driver: 'rss',
    url: 'https://lobste.rs/rss',
    category: 'discussion',
  },
  {
    key: 'devto',
    name: 'DEV',
    driver: 'devto',
    url: 'https://dev.to/api/articles?top=1&per_page=50',
    category: 'news',
  },
  reddit('programming'),
  reddit('webdev', ['web']),
  reddit('javascript', ['javascript']),
  reddit('rust', ['rust']),
  reddit('golang', ['go']),
  reddit('netsec', ['security']),
  reddit('devops', ['devops']),

  // Releases of what people already use
  release('react', 'React', 'facebook/react', ['react', 'javascript']),
  release('next', 'Next.js', 'vercel/next.js', ['react', 'javascript']),
  release('vue', 'Vue', 'vuejs/core', ['vue', 'javascript']),
  release('svelte', 'Svelte', 'sveltejs/svelte', ['svelte', 'javascript']),
  release('angular', 'Angular', 'angular/angular', ['angular', 'typescript']),
  release('typescript', 'TypeScript', 'microsoft/TypeScript', ['typescript']),
  release('node', 'Node.js', 'nodejs/node', ['node', 'javascript']),
  release('bun', 'Bun', 'oven-sh/bun', ['node', 'javascript']),
  release('deno', 'Deno', 'denoland/deno', ['node', 'javascript']),
  release('vite', 'Vite', 'vitejs/vite', ['javascript', 'web']),
  release('tailwind', 'Tailwind CSS', 'tailwindlabs/tailwindcss', ['css']),
  release('adonis', 'AdonisJS', 'adonisjs/core', ['node', 'typescript']),
  release('expo', 'Expo', 'expo/expo', ['mobile', 'react']),
  release('react-native', 'React Native', 'facebook/react-native', ['mobile', 'react']),
  release('flutter', 'Flutter', 'flutter/flutter', ['mobile']),
  release('rust', 'Rust', 'rust-lang/rust', ['rust']),
  release('go', 'Go', 'golang/go', ['go']),
  release('python', 'CPython', 'python/cpython', ['python']),
  release('django', 'Django', 'django/django', ['python']),
  release('fastapi', 'FastAPI', 'fastapi/fastapi', ['python']),
  release('laravel', 'Laravel', 'laravel/framework', ['php']),
  release('symfony', 'Symfony', 'symfony/symfony', ['php']),
  release('rails', 'Rails', 'rails/rails', ['ruby']),
  release('spring-boot', 'Spring Boot', 'spring-projects/spring-boot', ['java']),
  release('dotnet', '.NET', 'dotnet/core', ['dotnet']),
  release('docker', 'Docker', 'moby/moby', ['devops']),
  release('kubernetes', 'Kubernetes', 'kubernetes/kubernetes', ['devops']),
  release('postgres-pgvector', 'pgvector', 'pgvector/pgvector', ['database']),
  release('redis', 'Redis', 'redis/redis', ['database']),

  // Official blogs
  blog('react', 'React Blog', 'https://react.dev/rss.xml', ['react', 'javascript']),
  blog('vue', 'Vue Blog', 'https://blog.vuejs.org/feed.rss', ['vue', 'javascript']),
  blog('svelte', 'Svelte Blog', 'https://svelte.dev/blog/rss.xml', ['svelte', 'javascript']),
  blog('angular', 'Angular Blog', 'https://blog.angular.dev/feed', ['angular']),
  blog('typescript', 'TypeScript Blog', 'https://devblogs.microsoft.com/typescript/feed/', [
    'typescript',
  ]),
  blog('node', 'Node.js Blog', 'https://nodejs.org/en/feed/blog.xml', ['node']),
  blog('deno', 'Deno Blog', 'https://deno.com/feed', ['node']),
  blog('rust', 'Rust Blog', 'https://blog.rust-lang.org/feed.xml', ['rust']),
  blog('go', 'Go Blog', 'https://go.dev/blog/feed.atom', ['go']),
  blog('python', 'Python Insider', 'https://blog.python.org/feeds/posts/default', ['python']),
  blog('django', 'Django News', 'https://www.djangoproject.com/rss/weblog/', ['python']),
  blog('laravel', 'Laravel News', 'https://feed.laravel-news.com/', ['php']),
  blog('rails', 'Rails Blog', 'https://rubyonrails.org/feed.xml', ['ruby']),
  blog('kotlin', 'Kotlin Blog', 'https://blog.jetbrains.com/kotlin/feed/', ['java']),
  blog('swift', 'Swift Blog', 'https://www.swift.org/atom.xml', ['mobile']),
  blog('android', 'Android Developers', 'https://android-developers.googleblog.com/atom.xml', [
    'mobile',
  ]),
  blog('expo', 'Expo Blog', 'https://expo.dev/changelog/rss.xml', ['mobile']),
  blog('chrome', 'Chrome for Developers', 'https://developer.chrome.com/static/blog/feed.xml', [
    'web',
  ]),
  blog('webkit', 'WebKit Blog', 'https://webkit.org/feed/', ['web']),
  blog('mozilla-hacks', 'Mozilla Hacks', 'https://hacks.mozilla.org/feed/', ['web']),
  blog('github', 'GitHub Blog', 'https://github.blog/feed/', ['git']),
  blog('github-changelog', 'GitHub Changelog', 'https://github.blog/changelog/feed/', ['git']),
  blog('vercel', 'Vercel Blog', 'https://vercel.com/atom', ['cloud']),
  blog('cloudflare', 'Cloudflare Blog', 'https://blog.cloudflare.com/rss/', ['cloud']),
  blog('aws', "AWS What's New", 'https://aws.amazon.com/about-aws/whats-new/recent/feed/', [
    'cloud',
  ]),
  blog('docker', 'Docker Blog', 'https://www.docker.com/blog/feed/', ['devops']),
  blog('kubernetes', 'Kubernetes Blog', 'https://kubernetes.io/feed.xml', ['devops']),
  blog('postgres', 'PostgreSQL News', 'https://www.postgresql.org/news.rss', ['database']),
  blog('css-tricks', 'CSS-Tricks', 'https://css-tricks.com/feed/', ['css', 'web']),
  blog('smashing', 'Smashing Magazine', 'https://www.smashingmagazine.com/feed/', ['web']),
  blog('infoq', 'InfoQ', 'https://feed.infoq.com/'),
  blog('changelog', 'Changelog News', 'https://changelog.com/news/feed'),
  blog('thenewstack', 'The New Stack', 'https://thenewstack.io/feed/'),
  blog('journal-du-hacker', 'Journal du hacker', 'https://www.journalduhacker.net/rss'),
]
