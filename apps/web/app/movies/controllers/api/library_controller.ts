import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { apiSerializer } from '#common/services/api_serializer'
import CatalogService, { tmdbLanguage } from '#movies/services/catalog_service'
import LibraryService from '#movies/services/library_service'
import { titleRefFromParams } from '#movies/services/title_ref'
import LibraryEntryTransformer from '#movies/transformers/library_entry_transformer'
import { listEntriesValidator, saveEntryValidator } from '#movies/validators/library'

@inject()
export default class LibraryController {
  constructor(
    protected library: LibraryService,
    protected catalog: CatalogService
  ) {}

  async index({ auth, request }: HttpContext) {
    const { listId, ...filters } = await request.validateUsing(listEntriesValidator)
    const entries = await this.library.list(auth.user!, { ...filters, listUuid: listId })

    return apiSerializer.serialize(
      LibraryEntryTransformer.paginate(entries.all(), entries.getMeta()).useVariant('forList')
    )
  }

  // Adds, moves or rates a title: watched (with a rating) or on the watchlist.
  async update({ auth, i18n, params, request }: HttpContext) {
    const ref = titleRefFromParams(params)
    const payload = await request.validateUsing(saveEntryValidator)
    const title = await this.catalog.details(ref.mediaType, ref.tmdbId, tmdbLanguage(i18n.locale))

    const entry = await this.library.save({ user: auth.user!, title, ...payload })

    return apiSerializer.serialize(LibraryEntryTransformer.transform(entry))
  }

  async destroy({ auth, params, response }: HttpContext) {
    await this.library.remove(auth.user!, titleRefFromParams(params))

    return response.noContent()
  }
}
