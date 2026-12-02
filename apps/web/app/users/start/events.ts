import emitter from '@adonisjs/core/services/emitter'

import mail from '@adonisjs/mail/services/main'

import EmailChangeNotification from '#users/mails/email_change_notification'
import WelcomeNotification from '#users/mails/welcome_notification'

emitter.on('user:registered', async function (data) {
  await mail.send(new WelcomeNotification(data.user, data.translations, data.message))
})

emitter.on('user:email_change_requested', async function ({ email, token, translations }) {
  await mail.send(new EmailChangeNotification(email, token, translations))
})
