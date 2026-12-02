// security: CVEs and advisories, release: new versions of existing tools, launch: new
// frameworks and tools, news: blog posts, discussion: what the community is talking about.
export const ARTICLE_CATEGORIES = ['security', 'release', 'launch', 'news', 'discussion'] as const

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number]
