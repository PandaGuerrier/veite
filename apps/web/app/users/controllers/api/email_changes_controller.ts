import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { type Limiter } from '@adonisjs/limiter'
import limiter from '@adonisjs/limiter/services/main'

import { apiSerializer } from '#common/services/api_serializer'
import env from '#start/env'
import { EMAIL_CHANGE_TTL_MINUTES } from '#users/models/email_change'
import User from '#users/models/user'
import UserService from '#users/services/user_service'
import UserTransformer from '#users/transformers/user_transformer'
import { requestEmailChangeValidator, verifyEmailChangeValidator } from '#users/validators/users'

function appConfirmUrl(params: { token: string } | { error: string }): string {
  const url = new URL(`${env.get('MOBILE_APP_SCHEME', 'moviess')}://confirm-email`)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  return url.toString()
}

@inject()
export default class EmailChangesController {
  private sendLimiter: Limiter

  constructor(protected userService: UserService) {
    this.sendLimiter = limiter.use({
      requests: 3,
      duration: '10 mins',
      blockDuration: '10 mins',
    })
  }

  async store({ auth, i18n, request, response }: HttpContext) {
    const { email } = await request.validateUsing(requestEmailChangeValidator)

    const sent = await this.sendLimiter.attempt(`email_change_${auth.user!.uuid}`, async () => {
      await this.userService.requestEmailChange({ target: auth.user!, email, i18n })
      return true
    })

    if (!sent) {
      return response.tooManyRequests({ message: i18n.t('errors.E_TOO_MANY_REQUESTS') })
    }

    return response.accepted({ email, minutes: EMAIL_CHANGE_TTL_MINUTES })
  }

  // Bounces the emailed https link into the app; the token is only consumed by `verify`.
  async open({ params, request, response }: HttpContext) {
    return response.redirect(
      request.hasValidSignature('email_change')
        ? appConfirmUrl({ token: params.token })
        : appConfirmUrl({ error: 'invalid_link' })
    )
  }

  async verify({ auth, i18n, request, response }: HttpContext) {
    const { token } = await request.validateUsing(verifyEmailChangeValidator)
    const user = await this.userService.confirmEmailChange({ target: auth.user!, token })

    if (!user) {
      return response.unprocessableEntity({
        message: i18n.t('users.account.email_change.invalid'),
      })
    }

    await User.preComputeUrls(user)
    return apiSerializer.serialize(UserTransformer.transform(user).useVariant('forAccount'))
  }
}
