import type { MediaType } from '#movies/enums/media_type'
import type { TitleRef } from '#movies/types/library_service'

/** `:mediaType/:id` route params, already constrained by the route matchers. */
export function titleRefFromParams(params: Record<string, string>): TitleRef {
  return { mediaType: params.mediaType as MediaType, tmdbId: Number(params.id) }
}
