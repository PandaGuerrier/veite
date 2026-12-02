import { inject } from '@adonisjs/core'
import logger from '@adonisjs/core/services/logger'

import AiService from '#ai/services/ai_service'
import { ERAS, eraOf, eraWindow } from '#movies/enums/era'
import type { MediaType } from '#movies/enums/media_type'
import { MOODS, isNiche, moodAvoidedGenres, moodGenres } from '#movies/enums/mood'
import { PROVIDERS, providersOf, providerTmdbIds } from '#movies/enums/provider'
import { TASTES, tasteDefinition } from '#movies/enums/taste'
import CatalogService, { NICHE_VOTES, tmdbRegion } from '#movies/services/catalog_service'
import LibraryService, { titleKey } from '#movies/services/library_service'
import type { DiscoverInput, TitleSummary } from '#movies/types/catalog_service'
import type { TasteProfile, TitleKey } from '#movies/types/library_service'
import type {
  Deck,
  DeckCard,
  DeckInput,
  GroupDeckInput,
} from '#movies/types/recommendation_service'
import { aiRankingSchema } from '#movies/validators/recommendations'

const DEFAULT_LIMIT = 10
const DEFAULT_GROUP_LIMIT = 15
/** Each member's favorites the group prompt quotes: enough to read the room, short enough to stay cheap. */
const GROUP_FAVORITES_PER_USER = 3
/** TMDB pages fetched per request: 20 titles each, enough left after the exclusions. */
const DISCOVER_PAGES = 3
/** Candidates handed to the AI: more is slower and costlier for little gain. */
const AI_CANDIDATES = 30

type RankedCard = Omit<DeckCard, 'providers'>

function plainCard({ title, score }: { title: TitleSummary; score: number }): RankedCard {
  return { ...title, pitch: null, match: Math.round(score * 100) }
}

function shuffleSeed(seed: string) {
  // Varies the TMDB pages from one session to the next without being random per call.
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return Math.abs(hash)
}

@inject()
export default class RecommendationService {
  constructor(
    protected catalog: CatalogService,
    protected library: LibraryService,
    protected ai: AiService
  ) {}

  /**
   * Cards for the swipe deck: titles matching the moods, never already watched, swiped
   * or listed, ranked by taste. The AI, when a provider is set up, then picks and pitches
   * the best ones; without it (or if it fails) the plain scoring order is kept.
   */
  async deck(deckInput: DeckInput): Promise<Deck> {
    // The 🤓 mood and the older `niche` flag (app 1.2.0) mean the same thing.
    const input = { ...deckInput, niche: deckInput.niche || isNiche(deckInput.moods) }
    const limit = input.limit ?? DEFAULT_LIMIT
    const taste = await this.library.taste(input.user)
    const skip = new Set(input.skip ?? [])

    const candidates = (await this.candidates(input, taste)).filter(
      (title) => !taste.excluded.has(titleKey(title)) && !skip.has(titleKey(title))
    )

    const scored = candidates
      .map((title) => ({ title, score: this.score(title, input, taste) }))
      .sort((a, b) => b.score - a.score)

    const ranked = await this.rankWithAi(input, taste, scored.slice(0, AI_CANDIDATES), limit)
    const cards = ranked ?? scored.slice(0, limit).map(plainCard)
    return { cards: await this.withProviders(cards, taste, input.language), aiRanked: !!ranked }
  }

  /** Tags each card with the platforms streaming it, so the user knows where to watch. */
  private async withProviders(
    cards: RankedCard[],
    taste: TasteProfile,
    language: string
  ): Promise<DeckCard[]> {
    const region = tmdbRegion(language)
    const owned = new Set(taste.providers)
    return Promise.all(
      cards.map(async (card) => {
        const streaming = await this.catalog
          .watchProviders(card.mediaType, card.tmdbId, region)
          .catch(() => [])
        const providers = providersOf(streaming.map((provider) => provider.id))
          .filter((key) => !owned.size || owned.has(key))
          .map((key) => ({
            key,
            name: PROVIDERS[key].name,
            logoPath:
              streaming.find((provider) => PROVIDERS[key].tmdbIds.includes(provider.id))
                ?.logoPath ?? null,
          }))
        return { ...card, providers }
      })
    )
  }

  private async candidates(
    {
      moods,
      mediaType,
      language,
      user,
      niche = false,
    }: Pick<DeckInput, 'moods' | 'mediaType' | 'language' | 'user' | 'niche'>,
    taste: TasteProfile
  ) {
    const genres = moodGenres(moods, mediaType)
    const withoutGenres = moodAvoidedGenres(moods, mediaType)
    // Deeper pages as the user swipes more, so the deck doesn't run dry on the first pages.
    const offset = Math.floor(taste.excluded.size / 40) + (shuffleSeed(user.uuid) % 3)
    // Only what streams on the user's platforms, when they declared some.
    const streaming = taste.providers.length
      ? { providers: providerTmdbIds(taste.providers), region: tmdbRegion(language) }
      : {}

    // Pages spread over the eras the user loves; one more from a cinema they declared
    // (French, Korean…), still within the mood's genres.
    const eras = taste.eras.length ? taste.eras : [null]
    const languages = [
      ...new Set(taste.tastes.flatMap((key) => tasteDefinition(key).originalLanguage ?? [])),
    ]
    const queries: Omit<DiscoverInput, 'mediaType' | 'genres' | 'language'>[] = Array.from(
      { length: DISCOVER_PAGES },
      (_, index) => {
        const era = eras[index % eras.length]
        return { ...(era && eraWindow(era)), page: 1 + offset + Math.floor(index / eras.length) }
      }
    )
    if (languages.length) {
      queries.push({ originalLanguage: languages[offset % languages.length], page: 1 + offset })
    }

    const pages = await Promise.all(
      queries.map((query) =>
        this.catalog
          .discover({ mediaType, genres, withoutGenres, language, niche, ...streaming, ...query })
          .then((page) => page.results)
          .catch(() => [] as TitleSummary[])
      )
    )

    // "More like" the user's favorites of the same kind, kept if they fit the mood. TMDB
    // can't filter those by platform, so they are left out when the user declared some.
    const seeds = taste.providers.length
      ? []
      : taste.favorites.filter((favorite) => favorite.mediaType === mediaType).slice(0, 3)
    const similar = await Promise.all(
      seeds.map((seed) =>
        this.catalog
          .recommendations(mediaType, seed.tmdbId, language)
          .catch(() => [] as TitleSummary[])
      )
    )
    const moodSet = new Set(genres)
    const avoided = new Set(withoutGenres)
    const fitting = similar
      .flat()
      .filter(
        (title) =>
          title.genreIds.some((genre) => moodSet.has(genre)) &&
          !title.genreIds.some((genre) => avoided.has(genre)) &&
          // In niche mode, TMDB's "also liked" lists are mostly hits: only the lesser-known stay.
          (!niche || title.voteCount <= NICHE_VOTES[mediaType].max)
      )

    const unique = new Map<string, TitleSummary>()
    for (const title of [...fitting, ...pages.flat()]) {
      if (title.posterPath && !unique.has(titleKey(title))) unique.set(titleKey(title), title)
    }
    return [...unique.values()]
  }

  /** 0–1: share of the mood's genres it has, the user's genre affinity, its era, and its rating. */
  private score(
    title: TitleSummary,
    { moods, mediaType, niche }: Pick<DeckInput, 'moods' | 'mediaType' | 'niche'>,
    taste: TasteProfile
  ) {
    const wanted = moodGenres(moods, mediaType)
    const moodFit = wanted.length
      ? title.genreIds.filter((genre) => wanted.includes(genre)).length / Math.min(wanted.length, 2)
      : 0

    const affinities = title.genreIds.map((genre) => taste.genreAffinity.get(genre) ?? 0)
    const affinity = affinities.length
      ? affinities.reduce((sum, value) => sum + value, 0) / affinities.length
      : 0

    // Niche titles have few votes by design: only their rating counts, not their fame.
    const quality = niche
      ? Math.min(title.voteAverage / 10, 1)
      : Math.min(title.voteAverage / 10, 1) * Math.min(title.voteCount / 1000, 1)

    // No declared era (or no year) is neutral rather than a penalty.
    const eraFit =
      taste.eras.length && title.releaseYear !== null
        ? Number(taste.eras.includes(eraOf(title.releaseYear)))
        : 0.5

    const raw =
      0.4 * Math.min(moodFit, 1) + 0.25 * ((affinity + 1) / 2) + 0.15 * eraFit + 0.2 * quality
    return Math.max(0, Math.min(1, raw))
  }

  private async rankWithAi(
    { user, moods, mediaType, niche }: DeckInput,
    taste: TasteProfile,
    scored: { title: TitleSummary; score: number }[],
    limit: number
  ): Promise<RankedCard[] | null> {
    if (scored.length === 0) return []

    const kind = mediaType === 'movie' ? 'films' : 'séries'
    const moodList = moods.map((mood) => `${MOODS[mood].emoji} ${mood}`).join(', ')
    const favorites = taste.favorites.map((favorite) => favorite.title).join(', ')
    const list = scored
      .map(
        ({ title }) =>
          `- id ${title.tmdbId} : ${title.title}${title.releaseYear ? ` (${title.releaseYear})` : ''} — ${title.overview.slice(0, 220)}`
      )
      .join('\n')

    const prompt = [
      `Humeur du moment : ${moodList}.`,
      ...profileLines(taste),
      favorites ? `Titres que l'utilisateur a adorés : ${favorites}.` : null,
      niche ? nicheLine(kind) : null,
      `Voici des ${kind} candidats :\n${list}`,
      `Choisis jusqu'à ${limit} ${kind} de cette liste qui collent le mieux à l'humeur et aux goûts, du meilleur au moins bon.`,
      'Pour chacun, écris une phrase courte (moins de 120 caractères, sans spoiler) qui donne envie de le regarder ce soir, dans cette humeur.',
      'Réponds avec "picks": une liste de { "id": l\'id donné, "pitch": la phrase }.',
    ]
      .filter(Boolean)
      .join('\n\n')

    return this.pickWithAi(prompt, scored, limit, user, 'Recommandations')
  }

  /** Asks the AI to pick and pitch among `scored`; null when it is unavailable or useless. */
  private async pickWithAi(
    prompt: string,
    scored: { title: TitleSummary; score: number }[],
    limit: number,
    user: DeckInput['user'],
    purpose: string
  ): Promise<RankedCard[] | null> {
    try {
      const { picks } = await this.ai.ask(prompt, aiRankingSchema, { purpose, user })

      const byId = new Map(scored.map((entry) => [entry.title.tmdbId, entry]))
      const cards: RankedCard[] = []
      for (const pick of picks) {
        const entry = byId.get(pick.id)
        // The model may invent ids or repeat itself: only known, unseen ones go through.
        if (!entry) continue
        byId.delete(pick.id)
        cards.push({ ...entry.title, pitch: pick.pitch, match: Math.round(entry.score * 100) })
        if (cards.length >= limit) break
      }
      return cards.length ? cards : null
    } catch (error) {
      logger.info({ err: error }, 'AI ranking unavailable, falling back to plain scoring')
      return null
    }
  }

  /**
   * Candidates for a group pick: the members' tastes blended into one profile, nothing any
   * of them already watched, then the AI picks the titles most likely to please everyone.
   */
  async groupDeck(deckInput: GroupDeckInput): Promise<Deck> {
    const input = { ...deckInput, niche: deckInput.niche || isNiche(deckInput.moods) }
    const limit = input.limit ?? DEFAULT_GROUP_LIMIT
    const [host] = input.users
    const tastes = await Promise.all(input.users.map((user) => this.library.taste(user)))
    const watched = await Promise.all(input.users.map((user) => this.library.watchedKeys(user)))
    const taste = blendTastes(tastes, watched)

    const candidates = (await this.candidates({ ...input, user: host }, taste)).filter(
      (title) => !taste.excluded.has(titleKey(title))
    )

    const scored = candidates
      .map((title) => ({ title, score: this.score(title, input, taste) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, AI_CANDIDATES)

    if (scored.length === 0) return { cards: [], aiRanked: false }

    const kind = input.mediaType === 'movie' ? 'films' : 'séries'
    const moodList = input.moods.map((mood) => `${MOODS[mood].emoji} ${mood}`).join(', ')
    const tastesLines = tastes
      .map((profile, index) => {
        const favorites = profile.favorites
          .slice(0, GROUP_FAVORITES_PER_USER)
          .map((favorite) => favorite.title)
        return favorites.length ? `- Personne ${index + 1} a adoré : ${favorites.join(', ')}` : null
      })
      .filter(Boolean)
      .join('\n')
    const list = scored
      .map(
        ({ title }) =>
          `- id ${title.tmdbId} : ${title.title}${title.releaseYear ? ` (${title.releaseYear})` : ''} — ${title.overview.slice(0, 220)}`
      )
      .join('\n')

    const prompt = [
      `Un groupe de ${input.users.length} personnes cherche ${kind === 'films' ? 'un film' : 'une série'} à regarder ensemble ce soir.`,
      `Humeur du groupe : ${moodList}.`,
      tastesLines ? `Goûts du groupe :\n${tastesLines}` : null,
      ...profileLines(taste),
      input.niche ? nicheLine(kind) : null,
      `Voici des ${kind} candidats :\n${list}`,
      `Choisis jusqu'à ${limit} ${kind} de cette liste qui ont le plus de chances de plaire à tout le groupe à la fois, du meilleur au moins bon. Varie les styles pour que chacun y trouve son compte.`,
      'Pour chacun, écris une phrase courte (moins de 120 caractères, sans spoiler) qui donne envie au groupe de le regarder ensemble.',
      'Réponds avec "picks": une liste de { "id": l\'id donné, "pitch": la phrase }.',
    ]
      .filter(Boolean)
      .join('\n\n')

    const ranked = await this.pickWithAi(prompt, scored, limit, host, 'Choix en groupe')
    const cards = ranked ?? scored.slice(0, limit).map(plainCard)
    return { cards: await this.withProviders(cards, taste, input.language), aiRanked: !!ranked }
  }

  /** Mood list with labels' keys, for the clients' tag pickers. */
  moods(mediaType?: MediaType) {
    return Object.entries(MOODS).map(([key, mood]) => ({
      key,
      emoji: mood.emoji,
      available: mediaType ? key === 'niche' || mood.genres[mediaType].length > 0 : true,
    }))
  }
}

/**
 * One taste for a whole group: genre affinities averaged over everyone (someone who hates a
 * genre pulls it down for all), favorites interleaved so each member seeds "more like this",
 * and only what someone already watched left out: a title a member swiped away alone is
 * still worth a group vote.
 */
function blendTastes(tastes: TasteProfile[], watched: Set<TitleKey>[]): TasteProfile {
  const genreAffinity = new Map<number, number>()
  const genres = new Set(tastes.flatMap((taste) => [...taste.genreAffinity.keys()]))
  for (const genre of genres) {
    const sum = tastes.reduce((total, taste) => total + (taste.genreAffinity.get(genre) ?? 0), 0)
    genreAffinity.set(genre, sum / tastes.length)
  }

  const favorites: TasteProfile['favorites'] = []
  const longest = Math.max(0, ...tastes.map((taste) => taste.favorites.length))
  for (let rank = 0; rank < longest; rank++) {
    for (const taste of tastes) {
      const favorite = taste.favorites[rank]
      if (favorite) favorites.push(favorite)
    }
  }

  const excluded = new Set<TitleKey>(watched.flatMap((keys) => [...keys]))
  const eras = [...new Set(tastes.flatMap((taste) => taste.eras))]
  const declared = [...new Set(tastes.flatMap((taste) => taste.tastes))]
  // Anyone's platform will do for watching together; one member without any lifts the filter.
  const providers = tastes.some((taste) => taste.providers.length === 0)
    ? []
    : [...new Set(tastes.flatMap((taste) => taste.providers))]
  return { genreAffinity, favorites, excluded, eras, tastes: declared, providers }
}

/** Prompt line for niche mode, so the pitches sell the discovery rather than the fame. */
function nicheLine(kind: string) {
  return `Mode niche : on cherche des ${kind} peu connus, loin des grosses productions. Privilégie les pépites méconnues et vends-les comme des découvertes.`
}

/** The onboarding answers, as prompt lines. */
function profileLines({ eras, tastes }: TasteProfile) {
  const eraLabel = (era: keyof typeof ERAS) => {
    const { from, to } = ERAS[era]
    return from === null ? `avant ${to! + 1}` : to === null ? `depuis ${from}` : `${from}–${to}`
  }
  return [
    eras.length ? `Époques préférées : ${eras.map(eraLabel).join(', ')}.` : null,
    tastes.length
      ? `Goûts déclarés : ${tastes.map((key) => `${TASTES[key].emoji} ${key}`).join(', ')}.`
      : null,
  ]
}
