import vine from '@vinejs/vine'

export const registerPushTokenValidator = vine.create({
  token: vine
    .string()
    .trim()
    .regex(/^Expo(nent)?PushToken\[.+\]$/),
  platform: vine.enum(['ios', 'android'] as const),
})

export const unregisterPushTokenValidator = vine.create({
  token: vine.string().trim(),
})
