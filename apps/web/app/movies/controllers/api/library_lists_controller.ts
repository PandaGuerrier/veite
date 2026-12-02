import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import { apiSerializer } from '#common/services/api_serializer'
import LibraryListService from '#movies/services/library_list_service'
import { titleRefFromParams } from '#movies/services/title_ref'
import LibraryEntryTransformer from '#movies/transformers/library_entry_transformer'
import LibraryListTransformer from '#movies/transformers/library_list_transformer'
import {
  createListValidator,
  fileEntryValidator,
  listListsValidator,
  renameListValidator,
} from '#movies/validators/library_lists'

@inject()
export default class LibraryListsController {
  constructor(protected lists: LibraryListService) {}

  async index({ auth, request }: HttpContext) {
    const { status } = await request.validateUsing(listListsValidator)
    const lists = await this.lists.list(auth.user!, status)

    return apiSerializer.serialize(LibraryListTransformer.transform(lists).useVariant('forList'))
  }

  async store({ auth, request }: HttpContext) {
    const payload = await request.validateUsing(createListValidator)
    const list = await this.lists.create({ user: auth.user!, ...payload })

    return apiSerializer.serialize(LibraryListTransformer.transform(list))
  }

  async update({ auth, params, request }: HttpContext) {
    const { name } = await request.validateUsing(renameListValidator)
    const list = await this.lists.rename(auth.user!, params.id, name)

    return apiSerializer.serialize(LibraryListTransformer.transform(list))
  }

  async destroy({ auth, params, response }: HttpContext) {
    await this.lists.remove(auth.user!, params.id)

    return response.noContent()
  }

  /** Sets the lists a title of the library sits in. */
  async file({ auth, params, request }: HttpContext) {
    const { listIds } = await request.validateUsing(fileEntryValidator)
    const entry = await this.lists.file({
      user: auth.user!,
      ref: titleRefFromParams(params),
      listUuids: listIds,
    })

    return apiSerializer.serialize(LibraryEntryTransformer.transform(entry))
  }
}
