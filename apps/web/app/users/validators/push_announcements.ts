import vine from '@vinejs/vine'

export const sendAppUpdateValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(80),
  body: vine.string().trim().minLength(3).maxLength(180),
})
