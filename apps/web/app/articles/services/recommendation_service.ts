import { inject } from '@adonisjs/core'
import logger from '@adonisjs/core/services/logger'
import { DateTime } from 'luxon'

import env from '#start/env'

import AiService from '#ai/services/ai_service'
import Article from '#articles/models/article'
import Swipe from '#articles/models/swipe'
import { articleSummary } from '#articles/services/article_service'
import { arrange, interestProfile, score } from '#articles/services/scoring'
import type {
  Deck,
  DeckCard,
  DeckInput,
  InterestProfile,
  Scorable,
} from '#articles/types/recommendation_service'
import { aiRankingSchema } from '#articles/validators/recommendations'
import type User from '#users/models/user'

const DEFAULT_LIMIT = 10
/** Older than this, an article is no longer dealt: it stays reachable by search. */
const MAX_AGE_DAYS = 14
/** Latest unanswered articles scored per request. */
const CANDIDATES = 400
/** Swipes the profile is built from. */
const PROFILE_SWIPES = 600
/** Candidates handed to the AI: more is slower and costlier for little gain. */
const AI_CANDIDATES = 30

type Scored = { article: Article & Scorable; score: number }

function plainCard({ article, score: value }: Scored): DeckCard {
  return { ...articleSummary(article), pitch: null, match: Math.round(value * 100) }
}

@inject()
export default class RecommendationService {
  constructor(protected ai: AiService) {}

  /**
   * Cards for the swipe deck: recent articles never answered, ranked by what the user
   * swiped right before. The AI ranking is off (`AI_RANKING_ENABLED`): the plain scoring
   * answers alone until it is switched on.
   */
  async deck(input: DeckInput): Promise<Deck> {
    const limit = input.limit ?? DEFAULT_LIMIT
    const [profile, candidates] = await Promise.all([
      this.profile(input.user),
      this.candidates(input),
    ])

    const now = DateTime.now()
    const scored: Scored[] = candidates.map((candidate) => {
      const article = Object.assign(candidate, {
        ageHours: now.diff(candidate.publishedAt, 'hours').hours,
      })
      return { article, score: score(article, profile) }
    })

    if (env.get('AI_RANKING_ENABLED', false)) {
      const shortlist = arrange(scored, profile, AI_CANDIDATES)
      const ranked = await this.rankWithAi(input.user, profile, shortlist, limit)
      if (ranked) return { cards: ranked, aiRanked: true }
    }
    return { cards: arrange(scored, profile, limit).map(plainCard), aiRanked: false }
  }

  async profile(user: User): Promise<InterestProfile> {
    const swipes = await Swipe.query()
      .where('user_uuid', user.uuid)
      .preload('article')
      .orderBy('updated_at', 'desc')
      .limit(PROFILE_SWIPES)

    return interestProfile(
      swipes.map((swipe) => ({
        liked: swipe.direction === 'right',
        sourceUuid: swipe.article.sourceUuid,
        category: swipe.article.category,
        topics: swipe.article.topics,
      }))
    )
  }

  private candidates({ user, category, skip = [] }: DeckInput) {
    return Article.query()
      .where('published_at', '>=', DateTime.now().minus({ days: MAX_AGE_DAYS }).toSQL()!)
      .if(category, (articles) => articles.where('category', category!))
      .if(skip.length, (articles) => articles.whereNotIn('uuid', skip))
      .whereNotExists((swipes) =>
        swipes
          .from('swipes')
          .whereColumn('swipes.article_uuid', 'articles.uuid')
          .where('swipes.user_uuid', user.uuid)
      )
      .preload('source')
      .orderBy('published_at', 'desc')
      .limit(CANDIDATES)
  }

  /** Asks the AI to pick and pitch among `scored`; null when it is unavailable or useless. */
  private async rankWithAi(
    user: User,
    profile: InterestProfile,
    scored: Scored[],
    limit: number
  ): Promise<DeckCard[] | null> {
    if (scored.length === 0) return null

    const loved = [...profile.topics]
      .filter(([, affinity]) => affinity > 0.2)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([topic]) => topic)
    const list = scored
      .map(
        ({ article }, index) =>
          `- id ${index + 1} : [${article.category}] ${article.title} — ${article.summary.slice(0, 220)}`
      )
      .join('\n')

    const prompt = [
      loved.length ? `Sujets que le développeur suit de près : ${loved.join(', ')}.` : null,
      `Voici les articles candidats du jour :\n${list}`,
      `Choisis jusqu'à ${limit} articles de cette liste qui méritent le plus son attention, du plus important au moins important.`,
      'Pour chacun, écris une phrase courte (moins de 120 caractères) qui dit pourquoi ça le concerne.',
      'Réponds avec "picks": une liste de { "id": l\'id donné, "pitch": la phrase }.',
    ]
      .filter(Boolean)
      .join('\n\n')

    try {
      const { picks } = await this.ai.ask(prompt, aiRankingSchema, { purpose: 'Veille', user })

      const byId = new Map(scored.map((entry, index) => [index + 1, entry]))
      const cards: DeckCard[] = []
      for (const pick of picks) {
        const entry = byId.get(pick.id)
        // The model may invent ids or repeat itself: only known, unseen ones go through.
        if (!entry) continue
        byId.delete(pick.id)
        cards.push({ ...plainCard(entry), pitch: pick.pitch })
        if (cards.length >= limit) break
      }
      return cards.length ? cards : null
    } catch (error) {
      logger.info({ err: error }, 'AI ranking unavailable, falling back to plain scoring')
      return null
    }
  }
}
