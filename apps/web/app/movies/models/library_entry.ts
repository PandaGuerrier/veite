import { belongsTo, column, manyToMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, ManyToMany } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'

import BaseModel from '#common/models/base_model'
import type { LibraryStatus } from '#movies/enums/library_status'
import type { MediaType } from '#movies/enums/media_type'
import LibraryList from '#movies/models/library_list'
import User from '#users/models/user'

export default class LibraryEntry extends BaseModel {
  @column()
  declare userUuid: string

  @column()
  declare tmdbId: number

  @column()
  declare mediaType: MediaType

  @column()
  declare status: LibraryStatus

  @column()
  declare rating: number | null

  @column()
  declare review: string | null

  @column()
  declare title: string

  @column()
  declare posterPath: string | null

  @column()
  declare releaseYear: number | null

  @column()
  declare genreIds: number[]

  @column.dateTime()
  declare watchedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'userUuid' })
  declare user: BelongsTo<typeof User>

  /** The user's lists it is filed in, all of the same status as the entry. */
  @manyToMany(() => LibraryList, {
    pivotTable: 'library_list_entries',
    localKey: 'uuid',
    pivotForeignKey: 'entry_uuid',
    relatedKey: 'uuid',
    pivotRelatedForeignKey: 'list_uuid',
  })
  declare lists: ManyToMany<typeof LibraryList>
}
