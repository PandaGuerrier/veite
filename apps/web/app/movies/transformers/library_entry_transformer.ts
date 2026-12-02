import { BaseTransformer } from '@adonisjs/core/transformers'

import type LibraryEntry from '#movies/models/library_entry'

export default class LibraryEntryTransformer extends BaseTransformer<LibraryEntry> {
  toObject() {
    return {
      id: this.resource.uuid,
      tmdbId: this.resource.tmdbId,
      mediaType: this.resource.mediaType,
      status: this.resource.status,
      // Only when the lists were preloaded: the list screens and the title page do.
      listIds: this.resource.lists?.map((list) => list.uuid) ?? [],
      rating: this.resource.rating,
      review: this.resource.review,
      title: this.resource.title,
      posterPath: this.resource.posterPath,
      releaseYear: this.resource.releaseYear,
      genreIds: this.resource.genreIds,
      watchedAt: this.resource.watchedAt?.toISO() ?? null,
      updatedAt: (this.resource.updatedAt ?? this.resource.createdAt).toISO()!,
    }
  }

  forList() {
    return this.toObject()
  }
}
