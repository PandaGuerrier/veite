import type { InterestProfile, Scorable } from '#articles/types/recommendation_service'

/** Hours after which an article is worth half as much: this is a daily watch. */
const FRESHNESS_HALF_LIFE_HOURS = 36
/** Prior votes at neutral: three swipes on a topic don't make a passion. */
const SMOOTHING = 2
/** A swipe's weight halves every this many swipes back: recent answers count more. */
const VOTE_HALF_LIFE = 150
/** Every Nth card is something the profile says nothing about yet. */
const EXPLORE_EVERY = 5
/** What a card loses for each card of the same source already dealt in the batch. */
const SAME_SOURCE_PENALTY = 0.06

const SEVERITY_BONUS: Record<string, number> = { critical: 0.12, high: 0.05 }

export interface Vote {
  liked: boolean
  sourceUuid: string
  category: string
  topics: string[]
}

/** Builds the profile from the user's swipes, newest first. */
export function interestProfile(votes: Vote[]): InterestProfile {
  const tallies = {
    topics: new Map<string, { sum: number; weight: number }>(),
    sources: new Map<string, { sum: number; weight: number }>(),
    categories: new Map<string, { sum: number; weight: number }>(),
  }
  const add = (
    tally: Map<string, { sum: number; weight: number }>,
    key: string,
    value: number,
    weight: number
  ) => {
    const current = tally.get(key) ?? { sum: 0, weight: 0 }
    tally.set(key, { sum: current.sum + value * weight, weight: current.weight + weight })
  }

  votes.forEach((vote, index) => {
    const weight = 0.5 ** (index / VOTE_HALF_LIFE)
    const value = vote.liked ? 1 : -1
    for (const topic of vote.topics) add(tallies.topics, topic, value, weight)
    add(tallies.sources, vote.sourceUuid, value, weight)
    add(tallies.categories, vote.category, value, weight)
  })

  const settle = (tally: Map<string, { sum: number; weight: number }>) =>
    new Map([...tally].map(([key, { sum, weight }]) => [key, sum / (weight + SMOOTHING)]))

  return {
    topics: settle(tallies.topics),
    sources: settle(tallies.sources),
    categories: settle(tallies.categories),
    swipes: votes.length,
  }
}

const unit = (affinity: number) => (affinity + 1) / 2

/**
 * 0–1. What the user likes (topics first, then the source and the kind of news), how fresh
 * it is and how much noise it made where it comes from. A new user has a flat profile:
 * their deck is simply the freshest and most noticed articles.
 */
export function score(article: Scorable, profile: InterestProfile) {
  const known = article.topics.filter((topic) => profile.topics.has(topic))
  // The strongest opinion leads: one loved topic outweighs two indifferent ones.
  const affinities = known
    .map((topic) => profile.topics.get(topic)!)
    .sort((a, b) => Math.abs(b) - Math.abs(a))
  const topic = affinities.length
    ? affinities.reduce((sum, value, index) => sum + value * 0.5 ** index, 0) /
      affinities.reduce((sum, _, index) => sum + 0.5 ** index, 0)
    : 0

  const source = profile.sources.get(article.sourceUuid) ?? 0
  const category = profile.categories.get(article.category) ?? 0
  const freshness = 0.5 ** (Math.max(article.ageHours, 0) / FRESHNESS_HALF_LIFE_HOURS)
  // Points, stars and reactions span orders of magnitude: 1000 is as good as it gets.
  const popularity = Math.min(Math.log10(1 + article.popularity) / 3, 1)

  const raw =
    0.4 * unit(topic) +
    0.12 * unit(source) +
    0.08 * unit(category) +
    0.28 * freshness +
    0.12 * popularity +
    (SEVERITY_BONUS[article.severity ?? ''] ?? 0)
  return Math.max(0, Math.min(1, raw))
}

/**
 * Orders a batch: best scores first, without one feed filling the deck, and with a card
 * from unjudged territory now and then so the profile keeps learning.
 */
export function arrange<T extends Scorable>(
  scored: { article: T; score: number }[],
  profile: InterestProfile,
  limit: number
) {
  const pool = [...scored].sort((a, b) => b.score - a.score)
  const dealt: { article: T; score: number }[] = []
  const perSource = new Map<string, number>()
  const unjudged = (entry: { article: T }) =>
    entry.article.topics.length > 0 &&
    entry.article.topics.every((topic) => !profile.topics.has(topic))

  while (dealt.length < limit && pool.length) {
    const exploring = profile.swipes > 0 && (dealt.length + 1) % EXPLORE_EVERY === 0
    const candidates = exploring && pool.some(unjudged) ? pool.filter(unjudged) : pool

    let best = candidates[0]
    let bestValue = -Infinity
    for (const entry of candidates) {
      const value =
        entry.score - SAME_SOURCE_PENALTY * (perSource.get(entry.article.sourceUuid) ?? 0)
      if (value > bestValue) {
        best = entry
        bestValue = value
      }
    }

    pool.splice(pool.indexOf(best), 1)
    perSource.set(best.article.sourceUuid, (perSource.get(best.article.sourceUuid) ?? 0) + 1)
    dealt.push(best)
  }
  return dealt
}
