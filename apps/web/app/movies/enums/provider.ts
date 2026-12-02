/**
 * Streaming platforms offered at onboarding, with their TMDB provider ids. Some
 * platforms have several ids (ad tier, regional variants): any of them counts.
 */
export const PROVIDERS = {
  netflix: { name: 'Netflix', tmdbIds: [8, 1796] },
  prime: { name: 'Prime Video', tmdbIds: [9, 119] },
  disney: { name: 'Disney+', tmdbIds: [337] },
  canal: { name: 'Canal+', tmdbIds: [381] },
  apple: { name: 'Apple TV+', tmdbIds: [350] },
  max: { name: 'Max', tmdbIds: [1899] },
  paramount: { name: 'Paramount+', tmdbIds: [531] },
  crunchyroll: { name: 'Crunchyroll', tmdbIds: [283] },
} satisfies Record<string, { name: string; tmdbIds: number[] }>

export type Provider = keyof typeof PROVIDERS

export const PROVIDER_KEYS = Object.keys(PROVIDERS) as Provider[]

export function providerTmdbIds(providers: Provider[]) {
  return providers.flatMap((provider) => PROVIDERS[provider].tmdbIds)
}

/** The platforms we know among TMDB provider ids, in our order. */
export function providersOf(tmdbIds: number[]): Provider[] {
  const ids = new Set(tmdbIds)
  return PROVIDER_KEYS.filter((key) => PROVIDERS[key].tmdbIds.some((id) => ids.has(id)))
}
