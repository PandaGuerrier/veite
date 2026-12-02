import emitter from '@adonisjs/core/services/emitter'

import mail from '@adonisjs/mail/services/main'

import MagicLinkNotification from '#auth/mails/magic_link_notification'

emitter.on('auth:magic_link_requested', async function ({ email, token, translations, client }) {
  await mail.send(new MagicLinkNotification(email, token, translations, client))
})
