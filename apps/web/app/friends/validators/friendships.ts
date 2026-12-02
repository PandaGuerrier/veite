import vine from '@vinejs/vine'

import { USERNAME_PATTERN } from '#users/validators/users'

export const requestFriendshipValidator = vine.create({
  // A leading "@" is tolerated: people copy handles as they see them.
  username: vine
    .string()
    .trim()
    .toLowerCase()
    .regex(new RegExp(`^@?${USERNAME_PATTERN.source.slice(1)}`))
    .transform((value) => value.replace(/^@/, '')),
})
