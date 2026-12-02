import Article from '#articles/models/article'
import type {
  ArticleSummary,
  Headline,
  ListLikedInput,
  SearchArticlesInput,
} from '#articles/types/article_service'
import type User from '#users/models/user'

const PER_PAGE = 30

/** `%` and `_` typed by the user are searched for, not interpreted. */
function likePattern(query: string) {
  return `%${query.replace(/[\\%_]/g, '\\$&')}%`
}

export function articleSummary(article: Article): ArticleSummary {
  return {
    id: article.uuid,
    url: article.url,
    title: article.title,
    summary: article.summary,
    imageUrl: article.imageUrl,
    author: article.author,
    category: article.category,
    topics: article.topics,
    popularity: article.popularity,
    severity: article.severity,
    publishedAt: article.publishedAt.toISO()!,
    source: article.source ? { key: article.source.key, name: article.source.name } : null,
    swipe: article.swipes?.[0]?.direction ?? null,
  }
}

export default class ArticleService {
  /**
   * Search over the stored articles: every word must be in the title, the summary or the
   * topics. Without a query, the latest articles, so the screen is never blank.
   */
  async search({
    user,
    query,
    category,
    topic,
    page = 1,
    perPage = PER_PAGE,
  }: SearchArticlesInput) {
    const words = (query ?? '').split(/\s+/).filter(Boolean).slice(0, 6)

    const builder = Article.query()
      .if(category, (articles) => articles.where('category', category!))
      .if(topic, (articles) => articles.whereRaw('? = any(topics)', [topic!]))
      .preload('source')
      .preload('swipes', (swipes) => swipes.where('user_uuid', user.uuid))
      .orderBy('published_at', 'desc')
      .orderBy('uuid', 'desc')

    for (const word of words) {
      builder.where((articles) =>
        articles
          .whereILike('title', likePattern(word))
          .orWhereILike('summary', likePattern(word))
          .orWhereRaw('? = any(topics)', [word.toLowerCase()])
      )
    }
    return builder.paginate(page, perPage)
  }

  /** The articles the user swiped right, latest answer first. */
  async liked({ user, category, page = 1, perPage = PER_PAGE }: ListLikedInput) {
    return Article.query()
      .join('swipes', 'swipes.article_uuid', 'articles.uuid')
      .where('swipes.user_uuid', user.uuid)
      .where('swipes.direction', 'right')
      .if(category, (articles) => articles.where('articles.category', category!))
      .select('articles.*')
      .preload('source')
      .preload('swipes', (swipes) => swipes.where('user_uuid', user.uuid))
      .orderBy('swipes.updated_at', 'desc')
      .orderBy('articles.uuid', 'desc')
      .paginate(page, perPage)
  }

  /** The latest titles, one per feed at most twice, for the public welcome backdrop. */
  async headlines(limit = 40): Promise<Headline[]> {
    const articles = await Article.query()
      .preload('source')
      .orderBy('published_at', 'desc')
      .limit(limit * 4)

    const perSource = new Map<string, number>()
    const headlines: Headline[] = []
    for (const article of articles) {
      const seen = perSource.get(article.sourceUuid) ?? 0
      if (seen >= 2) continue
      perSource.set(article.sourceUuid, seen + 1)
      headlines.push({
        title: article.title,
        source: article.source.name,
        category: article.category,
      })
      if (headlines.length >= limit) break
    }
    return headlines
  }

  async find(user: User, uuid: string) {
    return Article.query()
      .where('uuid', uuid)
      .preload('source')
      .preload('swipes', (swipes) => swipes.where('user_uuid', user.uuid))
      .firstOrFail()
  }
}
