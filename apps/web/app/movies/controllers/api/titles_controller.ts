import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { apiSerializer } from '#common/services/api_serializer'
import CatalogService, { tmdbLanguage } from '#movies/services/catalog_service'
import LibraryService from '#movies/services/library_service'
import { titleRefFromParams } from '#movies/services/title_ref'
import LibraryEntryTransformer from '#movies/transformers/library_entry_transformer'

@inject()
export default class TitlesController {
  constructor(
    protected catalog: CatalogService,
    protected library: LibraryService
  ) {}

  // A title's page: TMDB details plus where it stands in the user's library.
  async show({ auth, i18n, params }: HttpContext) {
    const ref = titleRefFromParams(params)
    const [title, entry] = await Promise.all([
      this.catalog.details(ref.mediaType, ref.tmdbId, tmdbLanguage(i18n.locale)),
      this.library.find(auth.user!, ref),
    ])

    const serialized = entry
      ? (await apiSerializer.serialize(LibraryEntryTransformer.transform(entry))).data
      : null

    return { data: { ...title, entry: serialized } }
  }
}
