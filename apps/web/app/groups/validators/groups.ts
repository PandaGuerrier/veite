import vine from '@vinejs/vine'

import { MEDIA_TYPES } from '#movies/enums/media_type'
import { MOOD_KEYS } from '#movies/enums/mood'

/** Messages a client sends over the group socket, once authenticated. */
export const clientMessageValidator = vine.create(
  vine.union([
    vine.union.if(
      (value) => vine.helpers.isObject(value) && value.type === 'create',
      vine.object({ type: vine.literal('create'), mediaType: vine.enum(MEDIA_TYPES) })
    ),
    vine.union.if(
      (value) => vine.helpers.isObject(value) && value.type === 'join',
      vine.object({
        type: vine.literal('join'),
        code: vine
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-Z0-9]{6}$/),
      })
    ),
    vine.union.if(
      (value) => vine.helpers.isObject(value) && value.type === 'moods',
      vine.object({
        type: vine.literal('moods'),
        moods: vine.array(vine.enum(MOOD_KEYS)).maxLength(3),
      })
    ),
    vine.union.if(
      (value) => vine.helpers.isObject(value) && value.type === 'invite',
      vine.object({
        type: vine.literal('invite'),
        friendIds: vine.array(vine.string().uuid()).minLength(1).maxLength(10).distinct(),
      })
    ),
    vine.union.if(
      (value) => vine.helpers.isObject(value) && value.type === 'ready',
      vine.object({ type: vine.literal('ready'), ready: vine.boolean({ strict: true }) })
    ),
    vine.union.if(
      (value) => vine.helpers.isObject(value) && value.type === 'media',
      vine.object({ type: vine.literal('media'), mediaType: vine.enum(MEDIA_TYPES) })
    ),
    vine.union.if(
      (value) => vine.helpers.isObject(value) && value.type === 'niche',
      vine.object({ type: vine.literal('niche'), niche: vine.boolean({ strict: true }) })
    ),
    vine.union.if(
      (value) => vine.helpers.isObject(value) && value.type === 'vote',
      vine.object({
        type: vine.literal('vote'),
        key: vine.string().regex(/^(movie|tv):\d+$/),
        like: vine.boolean({ strict: true }),
      })
    ),
    vine.union.if(
      (value) =>
        vine.helpers.isObject(value) &&
        ['start', 'again', 'leave', 'ping'].includes(value.type as string),
      vine.object({ type: vine.enum(['start', 'again', 'leave', 'ping'] as const) })
    ),
  ])
)

export const authMessageValidator = vine.create({
  type: vine.literal('auth'),
  token: vine.string().maxLength(500),
  locale: vine.string().maxLength(10).optional(),
})
