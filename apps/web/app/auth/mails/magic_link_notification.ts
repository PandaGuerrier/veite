import { BaseMail } from '@adonisjs/mail'
import env from '#start/env'
import { signedUrlFor } from '@adonisjs/core/services/url_builder'

import { MAGIC_LINK_TTL_MINUTES } from '#auth/models/magic_link'
import { type MagicLinkClient } from '#auth/types/auth_service'
import { mailContext } from '#common/services/mail_context'
import { type MailBasicTranslation } from '#common/models/mail_basic_translation'

export default class MagicLinkNotification extends BaseMail {
  from = env.get('EMAIL_FROM')
  subject = 'Your sign-in link'

  constructor(
    private email: string,
    private token: string,
    private translations: MailBasicTranslation,
    private client: MagicLinkClient = 'web'
  ) {
    super()
    this.subject = this.translations.subject
  }

  async prepare() {
    // Mail clients don't linkify custom schemes, so mobile links go through an https redirect.
    const signedUrl = signedUrlFor(
      this.client === 'mobile' ? 'api.auth.magic_link.open' : 'auth.magic_link.show',
      { token: this.token },
      {
        expiresIn: `${MAGIC_LINK_TTL_MINUTES}m`,
        prefixUrl: env.get('APP_URL'),
        purpose: 'magic_link',
      }
    )

    const { subject, title, subtitle, actionBtn, defaultMessage } = this.translations
    this.message.to(this.email).subject(subject)

    this.message.htmlView('auth::emails/magic_link', {
      ...mailContext(),
      title,
      subtitle,
      actionBtn,
      defaultMessage,
      signedUrl,
    })
  }
}
