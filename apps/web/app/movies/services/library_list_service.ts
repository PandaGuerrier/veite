import { errors } from '@adonisjs/lucid'

import type { LibraryStatus } from '#movies/enums/library_status'
import LibraryEntry from '#movies/models/library_entry'
import LibraryList from '#movies/models/library_list'
import type { CreateListInput, FileEntryInput } from '#movies/types/library_list_service'
import type User from '#users/models/user'

export default class LibraryListService {
  /** The user's lists, oldest first, with how many titles each holds. */
  async list(user: User, status?: LibraryStatus) {
    return LibraryList.query()
      .where('user_uuid', user.uuid)
      .if(status, (query) => query.where('status', status!))
      .withCount('entries', (query) => query.as('entries_count'))
      .orderBy('created_at', 'asc')
  }

  async find(user: User, uuid: string) {
    return LibraryList.query().where('user_uuid', user.uuid).where('uuid', uuid).firstOrFail()
  }

  async create({ user, status, name }: CreateListInput) {
    return LibraryList.create({ userUuid: user.uuid, status, name })
  }

  /** A list by its name in a tab, made if missing (case-insensitive): "Importé" for imports. */
  async findOrCreateByName(user: User, status: LibraryStatus, name: string) {
    const existing = await LibraryList.query()
      .where('user_uuid', user.uuid)
      .where('status', status)
      .whereRaw('lower(name) = lower(?)', [name])
      .orderBy('created_at', 'asc')
      .first()
    return existing ?? this.create({ user, status, name })
  }

  /** Adds titles of the user's library to a list; those already in it stay as they are. */
  async addEntries(list: LibraryList, entryUuids: string[]) {
    if (entryUuids.length === 0) return
    const owned = await LibraryEntry.query()
      .where('user_uuid', list.userUuid)
      .where('status', list.status)
      .whereIn('uuid', [...new Set(entryUuids)])
      .select('uuid')
    await list.related('entries').sync(
      owned.map((entry) => entry.uuid),
      false
    )
  }

  async rename(user: User, uuid: string, name: string) {
    const list = await this.find(user, uuid)
    return list.merge({ name }).save()
  }

  /** Its titles stay in the library, still in "Tous" and their other lists. */
  async remove(user: User, uuid: string) {
    const list = await this.find(user, uuid)
    await list.delete()
  }

  /** Sets the lists a title sits in, among the user's lists of the same status. */
  async file({ user, ref, listUuids }: FileEntryInput) {
    const entry = await LibraryEntry.query()
      .where('user_uuid', user.uuid)
      .where('media_type', ref.mediaType)
      .where('tmdb_id', ref.tmdbId)
      .firstOrFail()

    const wanted = [...new Set(listUuids)]
    const lists = wanted.length
      ? await LibraryList.query()
          .where('user_uuid', user.uuid)
          .where('status', entry.status)
          .whereIn('uuid', wanted)
          .select('uuid')
      : []
    if (lists.length !== wanted.length) {
      // One of them isn't the user's, or belongs to the other tab.
      throw new errors.E_ROW_NOT_FOUND()
    }

    await entry.related('lists').sync(lists.map((list) => list.uuid))
    await entry.load('lists', (query) => query.select('uuid'))
    return entry
  }
}
