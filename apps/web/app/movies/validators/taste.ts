import vine from '@vinejs/vine'

import { ERA_KEYS } from '#movies/enums/era'
import { MEDIA_TYPES } from '#movies/enums/media_type'
import { PROVIDER_KEYS } from '#movies/enums/provider'
import { MAX_TASTES, TASTE_KEYS } from '#movies/enums/taste'

const commaList = (value: unknown) =>
  typeof value === 'string' ? value.split(',').filter(Boolean) : value

const eras = () =>
  vine.array(vine.enum(ERA_KEYS)).minLength(1).maxLength(ERA_KEYS.length).distinct()
const tastes = () => vine.array(vine.enum(TASTE_KEYS)).minLength(1).maxLength(MAX_TASTES).distinct()

// None means every title, whatever the platform.
const providers = () =>
  vine.array(vine.enum(PROVIDER_KEYS)).maxLength(PROVIDER_KEYS.length).distinct()

export const tasteSamplesValidator = vine.create({
  eras: eras().parse(commaList),
  tastes: tastes().parse(commaList),
})

export const saveTasteValidator = vine.create({
  eras: eras(),
  tastes: tastes(),
  providers: providers(),
  samples: vine
    .array(
      vine.object({
        tmdbId: vine.number().withoutDecimals().positive(),
        mediaType: vine.enum(MEDIA_TYPES),
        liked: vine.boolean(),
      })
    )
    .minLength(1)
    .maxLength(10),
})

export const updateProvidersValidator = vine.create({
  providers: providers(),
})
