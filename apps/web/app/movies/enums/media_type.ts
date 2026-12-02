export const MEDIA_TYPES = ['movie', 'tv'] as const

export type MediaType = (typeof MEDIA_TYPES)[number]
