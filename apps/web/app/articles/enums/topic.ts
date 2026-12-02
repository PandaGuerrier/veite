/**
 * What an article is about. Topics are found by keyword in its title and summary, and are
 * what the recommendations learn from: a swipe votes for or against each of its topics.
 */
export const TOPICS = {
  javascript: ['javascript', 'ecmascript', 'tc39'],
  typescript: ['typescript'],
  node: ['node.js', 'nodejs', 'npm', 'pnpm', 'deno', 'bun'],
  react: ['react', 'next.js', 'nextjs', 'remix'],
  vue: ['vue', 'nuxt'],
  svelte: ['svelte', 'sveltekit'],
  angular: ['angular'],
  css: ['css', 'tailwind'],
  web: ['browser', 'chrome', 'firefox', 'safari', 'webkit', 'html', 'wasm', 'webassembly'],
  python: ['python', 'django', 'fastapi', 'flask', 'pypi'],
  rust: ['rust', 'cargo', 'crates.io'],
  go: ['golang', 'go 1.'],
  java: ['java', 'jvm', 'spring', 'kotlin', 'maven'],
  dotnet: ['.net', 'dotnet', 'c#', 'nuget'],
  php: ['php', 'laravel', 'symfony', 'composer'],
  ruby: ['ruby', 'rails', 'rubygems'],
  cpp: ['c++', 'llvm', 'clang', 'gcc'],
  mobile: ['android', 'ios', 'swift', 'flutter', 'react native', 'expo'],
  database: ['postgres', 'postgresql', 'mysql', 'sqlite', 'mongodb', 'redis', 'database', 'sql'],
  devops: ['docker', 'kubernetes', 'k8s', 'terraform', 'ci/cd', 'github actions', 'helm'],
  cloud: ['aws', 'azure', 'gcp', 'cloudflare', 'serverless', 'vercel'],
  linux: ['linux', 'kernel', 'ubuntu', 'debian', 'systemd'],
  security: ['cve-', 'vulnerability', 'exploit', 'malware', 'ransomware', 'zero-day', 'breach'],
  ai: ['llm', 'openai', 'anthropic', 'claude', 'gpt', 'machine learning', 'neural', 'ai agent'],
  git: ['git', 'github', 'gitlab'],
  editor: ['vscode', 'vs code', 'neovim', 'vim', 'jetbrains', 'zed'],
  opensource: ['open source', 'open-source', 'license'],
  performance: ['performance', 'benchmark', 'faster'],
  testing: ['testing', 'playwright', 'vitest', 'jest', 'cypress'],
  gamedev: ['game engine', 'godot', 'unity', 'unreal'],
} as const satisfies Record<string, readonly string[]>

export type Topic = keyof typeof TOPICS

export const TOPIC_KEYS = Object.keys(TOPICS) as Topic[]

const WORD = /[a-z0-9]/

/** A keyword only counts as a whole word: "go 1." must not match "cargo 1.80". */
function mentions(text: string, keyword: string) {
  let from = 0
  while (true) {
    const index = text.indexOf(keyword, from)
    if (index === -1) return false
    const before = text[index - 1]
    const after = text[index + keyword.length]
    const startsClean = !before || !WORD.test(before)
    const endsClean = !after || !WORD.test(after) || !WORD.test(keyword[keyword.length - 1])
    if (startsClean && endsClean) return true
    from = index + 1
  }
}

export function topicsOf(text: string): Topic[] {
  const haystack = text.toLowerCase()
  return TOPIC_KEYS.filter((topic) => TOPICS[topic].some((keyword) => mentions(haystack, keyword)))
}

export function isTopic(value: string): value is Topic {
  return value in TOPICS
}
