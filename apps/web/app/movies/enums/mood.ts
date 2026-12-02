import type { MediaType } from '#movies/enums/media_type'

/**
 * TMDB genre ids per mood. Movies and series don't share the same genre ids
 * (TV has "Action & Adventure" 10759, "Sci-Fi & Fantasy" 10765…), hence one list each.
 * `avoid` keeps obviously wrong genres out (no horror when you want to feel good).
 */
interface MoodDefinition {
  emoji: string
  genres: Record<MediaType, number[]>
  avoid?: Record<MediaType, number[]>
}

export const MOODS = {
  feel_good: {
    emoji: '😊',
    genres: { movie: [35, 10751, 10749, 16], tv: [35, 10751, 16] },
    avoid: { movie: [27, 53], tv: [9648, 80] },
  },
  // Not a genre but a filter: any genre, lesser-known titles only (see `isNiche`). Second in
  // the list so it sits in the first ring of the mood map, right next to the centre.
  niche: {
    emoji: '🤓',
    genres: { movie: [], tv: [] },
  },
  laugh: {
    emoji: '😂',
    genres: { movie: [35], tv: [35] },
    avoid: { movie: [27], tv: [] },
  },
  thrill: {
    emoji: '😰',
    genres: { movie: [53, 80, 9648], tv: [80, 9648] },
  },
  scared: {
    emoji: '👻',
    genres: { movie: [27], tv: [9648, 10765] },
  },
  cry: {
    emoji: '😢',
    genres: { movie: [18, 10749], tv: [18] },
    avoid: { movie: [35], tv: [35] },
  },
  love: {
    emoji: '💘',
    genres: { movie: [10749], tv: [10749, 18] },
  },
  adrenaline: {
    emoji: '💥',
    genres: { movie: [28, 12], tv: [10759] },
  },
  mind_blown: {
    emoji: '🤯',
    genres: { movie: [878, 9648], tv: [10765, 9648] },
  },
  escape: {
    emoji: '🧙',
    genres: { movie: [14, 12, 16], tv: [10765, 10759, 16] },
  },
  learn: {
    emoji: '🧠',
    genres: { movie: [99, 36], tv: [99, 10768] },
  },
  family: {
    emoji: '👨‍👩‍👧',
    genres: { movie: [10751, 16], tv: [10751, 10762, 16] },
    avoid: { movie: [27, 53], tv: [80] },
  },
  chill: {
    emoji: '🛋️',
    genres: { movie: [35, 10402, 16], tv: [35, 10764] },
    avoid: { movie: [27], tv: [] },
  },
  cozy: {
    emoji: '☕',
    genres: { movie: [10749, 35, 10751], tv: [35, 10751, 18] },
    avoid: { movie: [27, 53], tv: [80] },
  },
  nostalgic: {
    emoji: '📼',
    genres: { movie: [16, 10751, 12], tv: [16, 10751] },
  },
  date_night: {
    emoji: '🍷',
    genres: { movie: [10749, 35], tv: [35, 18] },
    avoid: { movie: [27], tv: [] },
  },
  // Steamy romance, never adult content: TMDB is still queried with include_adult=false.
  caliente: {
    emoji: '🌶️',
    genres: { movie: [10749, 18], tv: [18] },
    avoid: { movie: [16, 10751, 35], tv: [16, 10751, 10762, 35] },
  },
  friends_night: {
    emoji: '🍕',
    genres: { movie: [35, 28], tv: [35, 10759] },
  },
  kids: {
    emoji: '🧸',
    genres: { movie: [16, 10751], tv: [10762, 16] },
    avoid: { movie: [27, 53, 80], tv: [80] },
  },
  sleepy: {
    emoji: '😴',
    genres: { movie: [16, 35, 99], tv: [35, 99, 10764] },
    avoid: { movie: [27, 53, 28], tv: [80, 9648] },
  },
  drama: {
    emoji: '🎭',
    genres: { movie: [18], tv: [18] },
  },
  touching: {
    emoji: '🥹',
    genres: { movie: [18, 10751], tv: [18, 10751] },
    avoid: { movie: [27], tv: [] },
  },
  dark: {
    emoji: '🌑',
    genres: { movie: [18, 80, 53], tv: [18, 80] },
    avoid: { movie: [10751, 16], tv: [10751, 10762] },
  },
  mystery: {
    emoji: '🔮',
    genres: { movie: [9648, 14], tv: [9648, 10765] },
  },
  detective: {
    emoji: '🕵️',
    genres: { movie: [9648, 80], tv: [9648, 80] },
  },
  heist: {
    emoji: '💰',
    genres: { movie: [80, 53], tv: [80] },
  },
  superhero: {
    emoji: '🦸',
    genres: { movie: [28, 878, 14], tv: [10759, 10765] },
  },
  space: {
    emoji: '🚀',
    genres: { movie: [878], tv: [10765] },
  },
  future: {
    emoji: '🤖',
    genres: { movie: [878], tv: [10765] },
  },
  fantasy: {
    emoji: '🐉',
    genres: { movie: [14], tv: [10765] },
  },
  zombies: {
    emoji: '🧟',
    genres: { movie: [27, 878], tv: [10765, 18] },
  },
  weird: {
    emoji: '🤪',
    genres: { movie: [35, 14, 878], tv: [35, 10765] },
  },
  adventure: {
    emoji: '🏴‍☠️',
    genres: { movie: [12], tv: [10759] },
  },
  road_trip: {
    emoji: '🚗',
    genres: { movie: [12, 35], tv: [10759, 35] },
  },
  travel: {
    emoji: '✈️',
    genres: { movie: [12, 10749, 99], tv: [99, 10764] },
    avoid: { movie: [27], tv: [] },
  },
  nature: {
    emoji: '🌿',
    genres: { movie: [99, 12], tv: [99] },
  },
  animals: {
    emoji: '🐾',
    genres: { movie: [10751, 99, 16], tv: [99, 10751] },
    avoid: { movie: [27], tv: [] },
  },
  true_story: {
    emoji: '📰',
    genres: { movie: [99, 36, 18], tv: [99] },
  },
  history: {
    emoji: '🏛️',
    genres: { movie: [36], tv: [10768, 99] },
  },
  war: {
    emoji: '⚔️',
    genres: { movie: [10752, 36], tv: [10768] },
  },
  politics: {
    emoji: '🗳️',
    genres: { movie: [18, 36, 53], tv: [10768] },
  },
  western: {
    emoji: '🤠',
    genres: { movie: [37], tv: [37] },
  },
  music: {
    emoji: '🎸',
    genres: { movie: [10402], tv: [10764, 99] },
  },
  inspired: {
    emoji: '🏆',
    genres: { movie: [18, 36], tv: [18, 99] },
    avoid: { movie: [27], tv: [] },
  },
  animation: {
    emoji: '🎨',
    genres: { movie: [16], tv: [16] },
  },
  reality: {
    emoji: '📺',
    genres: { movie: [99], tv: [10764] },
  },
  angry: {
    emoji: '😤',
    genres: { movie: [28, 80], tv: [10759, 80] },
    avoid: { movie: [10749], tv: [] },
  },
} satisfies Record<string, MoodDefinition>

export type Mood = keyof typeof MOODS

export const MOOD_KEYS = Object.keys(MOODS) as Mood[]

export function isMood(value: string): value is Mood {
  return value in MOODS
}

/** Whether the 🤓 mood is picked: the deck then sticks to lesser-known titles. */
export function isNiche(moods: Mood[]) {
  return moods.includes('niche')
}

export function moodGenres(moods: Mood[], mediaType: MediaType): number[] {
  return [...new Set(moods.flatMap((mood) => MOODS[mood].genres[mediaType]))]
}

export function moodAvoidedGenres(moods: Mood[], mediaType: MediaType): number[] {
  const wanted = new Set(moodGenres(moods, mediaType))
  const avoided = moods.flatMap((mood) => (MOODS[mood] as MoodDefinition).avoid?.[mediaType] ?? [])
  return [...new Set(avoided)].filter((genre) => !wanted.has(genre))
}
