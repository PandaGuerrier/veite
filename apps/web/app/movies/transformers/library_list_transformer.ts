import { BaseTransformer } from '@adonisjs/core/transformers'

import type LibraryList from '#movies/models/library_list'

export default class LibraryListTransformer extends BaseTransformer<LibraryList> {
  toObject() {
    return {
      id: this.resource.uuid,
      status: this.resource.status,
      name: this.resource.name,
      count: Number(this.resource.$extras.entries_count ?? 0),
    }
  }

  forList() {
    return this.toObject()
  }
}
