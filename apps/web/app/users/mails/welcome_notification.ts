import { BaseMail } from '@adonisjs/mail'
import env from '#start/env'
import { urlFor } from '@adonisjs/core/services/url_builder'

import { mailContext } from '#common/services/mail_context'
import type User from '#users/models/user'
import { type MailBasicTranslation } from '#common/models/mail_basic_translation'

export default class WelcomeNotification extends BaseMail {
  from = env.get('EMAIL_FROM')
  subject = 'Welcome!'

  constructor(
    private user: User,
    private translations: MailBasicTranslation,
    private welcomeMessage?: string
  ) {
    super()
    this.subject = this.translations.subject
  }

  /**
   * The "prepare" method is called automatically when
   * the email is sent or queued.
   */
  async prepare() {
    // The invitee signs in with a magic link from the login page.
    const welcomeUrl = urlFor('auth.sign_in.show', {}, { prefixUrl: env.get('APP_URL') })

    const { subject, title, subtitle, actionBtn, defaultMessage } = this.translations

    this.message.to(this.user.email).subject(subject)

    this.message.htmlView('users::emails/welcome', {
      ...mailContext(),
      title,
      subtitle,
      actionBtn,
      defaultMessage,
      welcomeUrl,
      welcomeMessage: this.welcomeMessage,
    })
  }
}
