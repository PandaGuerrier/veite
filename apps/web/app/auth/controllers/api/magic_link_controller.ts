import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { type Limiter } from '@adonisjs/limiter'
import limiter from '@adonisjs/limiter/services/main'

import { MAGIC_LINK_TTL_MINUTES } from '#auth/models/magic_link'
import AuthService from '#auth/services/auth_service'
import { apiSerializer } from '#common/services/api_serializer'
import { apiSendLinkValidator, verifyLinkValidator } from '#auth/validators/auth'
import env from '#start/env'
import User from '#users/models/user'
import UserTransformer from '#users/transformers/user_transformer'

export function appCallbackUrl(params: { token: string } | { error: string }): string {
  const url = new URL(`${env.get('MOBILE_APP_SCHEME', 'moviess')}://auth/callback`)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url.toString()
}

export async function accessTokenResponse(user: User, request: HttpContext['request']) {
  const accessToken = await User.accessTokens.create(user, ['*'], {
    name: request.header('user-agent')?.slice(0, 255),
  })

  await User.preComputeUrls(user)
  return apiSerializer.serialize({
    token: accessToken.value!.release(),
    user: UserTransformer.transform(user).useVariant('forAccount'),
  })
}

@inject()
export default class MagicLinkController {
  private sendLimiter: Limiter

  constructor(protected authService: AuthService) {
    this.sendLimiter = limiter.use({
      requests: 3,
      duration: '10 mins',
      blockDuration: '10 mins',
    })
  }

  async send({ i18n, request, response }: HttpContext) {
    const { email } = await request.validateUsing(apiSendLinkValidator)

    const sent = await this.sendLimiter.attempt(`magic_link_${request.ip()}_${email}`, async () => {
      await this.authService.requestMagicLink({ email, i18n, client: 'mobile' })
      return true
    })

    if (!sent) {
      return response.tooManyRequests({ message: i18n.t('errors.E_TOO_MANY_REQUESTS') })
    }

    return response.accepted({ email, minutes: MAGIC_LINK_TTL_MINUTES })
  }

  // Bounces the emailed https link into the app; the token is only consumed by `verify`.
  async open({ params, request, response }: HttpContext) {
    return response.redirect(
      request.hasValidSignature('magic_link')
        ? appCallbackUrl({ token: params.token })
        : appCallbackUrl({ error: 'invalid_link' })
    )
  }

  async verify({ i18n, request, response }: HttpContext) {
    const { token } = await request.validateUsing(verifyLinkValidator)
    const user = await this.authService.consumeMagicLink({ token })

    if (!user) {
      return response.unauthorized({ message: i18n.t('auth.magic_link.invalid.flash') })
    }

    return accessTokenResponse(user, request)
  }
}
