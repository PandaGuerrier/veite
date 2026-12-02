import { type MagicLinkClient } from '#auth/types/auth_service'
import { type MailBasicTranslation } from '#common/models/mail_basic_translation'

declare module '@adonisjs/core/types' {
  interface EventsList {
    'auth:magic_link_requested': {
      email: string
      token: string
      client: MagicLinkClient
      translations: MailBasicTranslation
    }
  }
}
