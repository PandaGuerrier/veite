import { BaseMail } from '@adonisjs/mail'
import env from '#start/env'
import { signedUrlFor } from '@adonisjs/core/services/url_builder'

import { mailContext } from '#common/services/mail_context'
import { type MailBasicTranslation } from '#common/models/mail_basic_translation'
import { EMAIL_CHANGE_TTL_MINUTES } from '#users/models/email_change'

export default class EmailChangeNotification extends BaseMail {
  from = env.get('EMAIL_FROM')
  subject = 'Confirm your new email'

  constructor(
    private email: string,
    private token: string,
    private translations: MailBasicTranslation
  ) {
    super()
    this.subject = this.translations.subject
  }

  async prepare() {
    // Mail clients don't linkify custom schemes, so the link goes through an https redirect.
    const signedUrl = signedUrlFor(
      'api.email_change.open',
      { token: this.token },
      {
        expiresIn: `${EMAIL_CHANGE_TTL_MINUTES}m`,
        prefixUrl: env.get('APP_URL'),
        purpose: 'email_change',
      }
    )

    const { subject, title, subtitle, actionBtn, defaultMessage } = this.translations
    this.message.to(this.email).subject(subject)

    this.message.htmlView('users::emails/email_change', {
      ...mailContext(),
      title,
      subtitle,
      actionBtn,
      defaultMessage,
      signedUrl,
    })
  }
}
