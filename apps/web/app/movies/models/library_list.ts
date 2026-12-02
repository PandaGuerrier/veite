import { belongsTo, column, manyToMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, ManyToMany } from '@adonisjs/lucid/types/relations'

import BaseModel from '#common/models/base_model'
import type { LibraryStatus } from '#movies/enums/library_status'
import LibraryEntry from '#movies/models/library_entry'
import User from '#users/models/user'

export default class LibraryList extends BaseModel {
  @column()
  declare userUuid: string

  /** The tab the list lives in: only titles of that status are filed in it. */
  @column()
  declare status: LibraryStatus

  @column()
  declare name: string

  @belongsTo(() => User, { foreignKey: 'userUuid' })
  declare user: BelongsTo<typeof User>

  @manyToMany(() => LibraryEntry, {
    pivotTable: 'library_list_entries',
    localKey: 'uuid',
    pivotForeignKey: 'list_uuid',
    relatedKey: 'uuid',
    pivotRelatedForeignKey: 'entry_uuid',
  })
  declare entries: ManyToMany<typeof LibraryEntry>
}
