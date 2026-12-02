import vine from '@vinejs/vine'

export const sendLinkValidator = vine.create({
  email: vine.string().email().toLowerCase().trim().maxLength(254),
})

export const apiSendLinkValidator = vine.create({
  email: vine.string().email().toLowerCase().trim().maxLength(254),
})

export const appleSignInValidator = vine.create({
  identityToken: vine.string().trim().maxLength(4096),
  firstName: vine.string().trim().maxLength(255).optional(),
  lastName: vine.string().trim().maxLength(255).optional(),
})

export const verifyLinkValidator = vine.create({
  token: vine.string().trim().maxLength(255),
})
