import { createPublicKey, randomBytes, verify, type JsonWebKeyInput } from 'node:crypto'
import emitter from '@adonisjs/core/services/emitter'
import { DateTime } from 'luxon'

import MagicLink, { MAGIC_LINK_TTL_MINUTES } from '#auth/models/magic_link'
import type {
  AppleIdentity,
  AuthenticateWithAppleInput,
  AuthenticateWithSocialInput,
  ConsumeMagicLinkInput,
  FindOrCreateUserInput,
  IssueAppLoginTokenInput,
  RequestMagicLinkInput,
} from '#auth/types/auth_service'
import env from '#start/env'
import Role from '#users/models/role'
import User from '#users/models/user'

const APPLE_ISSUER = 'https://appleid.apple.com'

export default class AuthService {
  async authenticateWithSocial(input: AuthenticateWithSocialInput): Promise<User> {
    return this.findOrCreateUser({
      email: input.socialUser.email,
      fullName: input.socialUser.name,
    })
  }

  async authenticateWithApple(input: AuthenticateWithAppleInput): Promise<User | null> {
    const identity = await this.verifyAppleIdentityToken(input.identityToken)
    if (!identity) return null

    return this.findOrCreateUser({
      email: identity.email,
      firstName: input.firstName,
      lastName: input.lastName,
    })
  }

  async verifyAppleIdentityToken(identityToken: string): Promise<AppleIdentity | null> {
    try {
      const [header, payload, signature] = identityToken.split('.')
      if (!signature) return null

      const { alg, kid } = JSON.parse(Buffer.from(header, 'base64url').toString())
      if (alg !== 'RS256') return null

      const key = (await this.fetchAppleKeys()).find((k) => (k as { kid?: string }).kid === kid)
      if (!key) return null

      const signed = verify(
        'RSA-SHA256',
        Buffer.from(`${header}.${payload}`),
        createPublicKey({ key, format: 'jwk' }),
        Buffer.from(signature, 'base64url')
      )
      if (!signed) return null

      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString())
      if (claims.iss !== APPLE_ISSUER) return null
      if (claims.aud !== env.get('APPLE_CLIENT_ID', 'com.pandaguerrier.moviess')) return null
      if (typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()) return null
      if (typeof claims.email !== 'string') return null

      return { email: claims.email.toLowerCase() }
    } catch {
      return null
    }
  }

  async fetchAppleKeys(): Promise<JsonWebKeyInput['key'][]> {
    const response = await fetch(`${APPLE_ISSUER}/auth/keys`)
    const { keys } = (await response.json()) as { keys: JsonWebKeyInput['key'][] }
    return keys
  }

  // One-time token handed to the mobile app at the end of a browser OAuth flow,
  // exchanged through the same endpoint as a magic link.
  async issueAppLoginToken(input: IssueAppLoginTokenInput): Promise<string> {
    return this.createMagicLink(input.email)
  }

  async requestMagicLink(input: RequestMagicLinkInput): Promise<void> {
    const token = await this.createMagicLink(input.email)

    const translations = {
      subject: input.i18n.t('auth.emails.magic_link.subject'),
      title: input.i18n.t('auth.emails.magic_link.title'),
      subtitle: input.i18n.t('auth.emails.magic_link.subtitle', {
        minutes: MAGIC_LINK_TTL_MINUTES,
      }),
      actionBtn: input.i18n.t('auth.emails.magic_link.action_btn'),
      defaultMessage: input.i18n.t('auth.emails.magic_link.default_message'),
    }

    emitter.emit('auth:magic_link_requested', {
      email: input.email,
      token,
      translations,
      client: input.client ?? 'web',
    })
  }

  private async createMagicLink(email: string): Promise<string> {
    const token = randomBytes(32).toString('base64url')

    await MagicLink.query().where('email', email).delete()
    await MagicLink.create({
      email,
      tokenHash: MagicLink.hashToken(token),
      expiresAt: DateTime.now().plus({ minutes: MAGIC_LINK_TTL_MINUTES }),
    })

    return token
  }

  async consumeMagicLink(input: ConsumeMagicLinkInput): Promise<User | null> {
    const link = await MagicLink.findByToken(input.token)
    if (!link) return null

    // Single use: delete before logging in, even when expired.
    await link.delete()
    if (link.isExpired) return null

    return this.findOrCreateUser({ email: link.email })
  }

  async findOrCreateUser(input: FindOrCreateUserInput): Promise<User> {
    const existing = await User.findBy('email', input.email)
    if (existing) return existing

    const user = await User.create({
      email: input.email,
      fullName: input.fullName ?? null,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
    })

    const defaultRoles = await Role.findManyBy('is_default', true)
    if (defaultRoles) await user.assignRoles(defaultRoles)

    return user
  }
}
