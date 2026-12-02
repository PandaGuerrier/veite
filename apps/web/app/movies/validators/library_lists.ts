import vine from '@vinejs/vine'

import { LIBRARY_STATUSES } from '#movies/enums/library_status'

const name = vine.string().trim().minLength(1).maxLength(40)

export const listListsValidator = vine.create({
  status: vine.enum(LIBRARY_STATUSES).optional(),
})

export const createListValidator = vine.create({
  status: vine.enum(LIBRARY_STATUSES),
  name,
})

export const renameListValidator = vine.create({ name })

export const fileEntryValidator = vine.create({
  // Every list the title sits in; an empty array takes it out of all of them.
  listIds: vine.array(vine.string().uuid()).maxLength(100),
})
