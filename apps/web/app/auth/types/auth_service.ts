import type { I18n } from '@adonisjs/i18n'

export interface SocialUserInfo {
  email: string
  name: string | null
}

export interface AuthenticateWithSocialInput {
  socialUser: SocialUserInfo
}

// Decides where the emailed link lands: the web confirmation page or the mobile app.
export type MagicLinkClient = 'web' | 'mobile'

export interface RequestMagicLinkInput {
  email: string
  i18n: I18n
  client?: MagicLinkClient
}

export interface AuthenticateWithAppleInput {
  identityToken: string
  // Apple only shares the name on the very first authorization, client side.
  firstName?: string | null
  lastName?: string | null
}

export interface AppleIdentity {
  email: string
}

export interface IssueAppLoginTokenInput {
  email: string
}

export interface ConsumeMagicLinkInput {
  token: string
}

export interface FindOrCreateUserInput {
  email: string
  fullName?: string | null
  firstName?: string | null
  lastName?: string | null
}
