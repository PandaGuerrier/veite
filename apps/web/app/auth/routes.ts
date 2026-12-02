/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/
import router from '@adonisjs/core/services/router'

import { controllers } from '#generated/controllers'
import env from '#start/env'
import { middleware } from '#start/kernel'

const { SignIn, SignOut, Social, magicLink, api } = controllers.auth

router.get('/login', [SignIn, 'show']).use(middleware.guest()).as('auth.sign_in.show')
router
  .post('/login', [magicLink.SendLink, 'handle'])
  .use(middleware.guest())
  .as('auth.magic_link.send')
router
  .get('/login/check-email', [magicLink.SendLink, 'sent'])
  .use(middleware.guest())
  .as('auth.magic_link.sent')
router
  .get('/login/link/:token', [magicLink.HandleLink, 'show'])
  .use(middleware.guest())
  .as('auth.magic_link.show')
router
  .post('/login/link/:token', [magicLink.HandleLink, 'handle'])
  .use(middleware.guest())
  .as('auth.magic_link.handle')

router.post('/logout', [SignOut]).as('auth.sign_out.handle')

router
  .get('/:provider/redirect', [Social, 'redirect'])
  .where('provider', /google/)
  .as('social.create')
router.get('/:provider/callback', [Social, 'callback']).where('provider', /google/)
router
  .group(() => {
    router.post('/magic-link', [api.MagicLink, 'send']).as('magic_link.send')
    router.get('/magic-link/:token', [api.MagicLink, 'open']).as('magic_link.open')
    router.post('/magic-link/verify', [api.MagicLink, 'verify']).as('magic_link.verify')
    router.get('/google/redirect', [api.Social, 'google']).as('social.google')
    router.post('/apple', [api.Social, 'apple']).as('social.apple')
    // Lets the app skip the magic link in development; absent in test and production.
    if (env.get('NODE_ENV') === 'development') {
      router.post('/dev-login', [api.DevLogin]).as('dev_login')
    }

    router
      .group(() => {
        router.get('/me', [api.Session, 'show']).as('session.show')
        router.put('/me', [api.Session, 'update']).as('session.update')
        router.delete('/session', [api.Session, 'destroy']).as('session.destroy')
      })
      .use(middleware.auth({ guards: ['api'] }))
  })
  .prefix('/api/v1/auth')
  .as('api.auth')

router
  .post('/switch/:locale', () => {})
  .use(middleware.switchLocale())
  .as('locale.switch')
