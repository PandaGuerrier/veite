/** Release windows the onboarding offers; `from`/`to` are inclusive years. */
export const ERAS = {
  old: { emoji: '📼', from: null, to: 1999 },
  mid: { emoji: '📀', from: 2000, to: 2015 },
  recent: { emoji: '✨', from: 2016, to: null },
} satisfies Record<string, { emoji: string; from: number | null; to: number | null }>

export type Era = keyof typeof ERAS

export const ERA_KEYS = Object.keys(ERAS) as Era[]

export function eraOf(year: number): Era {
  return ERA_KEYS.find((key) => {
    const { from, to } = ERAS[key]
    return (from === null || year >= from) && (to === null || year <= to)
  })!
}

/** TMDB date bounds for an era, e.g. `{ releaseFrom: '2000-01-01', releaseTo: '2015-12-31' }`. */
export function eraWindow(era: Era) {
  const { from, to } = ERAS[era]
  return {
    releaseFrom: from === null ? undefined : `${from}-01-01`,
    releaseTo: to === null ? undefined : `${to}-12-31`,
  }
}
