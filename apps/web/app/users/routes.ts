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
import { middleware } from '#start/kernel'

const { Dashboard, Users, Roles, Settings, Profile, Invite, Impersonates, PushAnnouncements, api } =
  controllers.users

router.get('/dashboard', [Dashboard, 'show']).middleware(middleware.auth()).as('dashboard.show')

router.get('/users/invite', [Invite, 'show']).middleware(middleware.auth()).as('users.invite.show')
router
  .post('/users/invite', [Invite, 'handle'])
  .middleware(middleware.auth())
  .as('users.invite.handle')

router
  .post('/users/impersonate/:id', [Impersonates, 'store'])
  .where('id', router.matchers.uuid())
  .middleware(middleware.auth())
  .as('users.impersonate.handle')

router
  .resource('/users', Users)
  .only(['index', 'create', 'store', 'edit', 'update', 'destroy'])
  .where('id', router.matchers.uuid())
  .use('*', middleware.auth())
  .as('users')

router
  .resource('/roles', Roles)
  .only(['index', 'create', 'store', 'edit', 'update', 'destroy'])
  .where('id', router.matchers.uuid())
  .use('*', middleware.auth())
  .as('roles')

router
  .get('/push-announcements', [PushAnnouncements, 'index'])
  .middleware(middleware.auth())
  .as('push_announcements.index')
router
  .post('/push-announcements', [PushAnnouncements, 'store'])
  .middleware(middleware.auth())
  .as('push_announcements.store')

router.get('/settings', [Settings, 'show']).middleware(middleware.auth()).as('settings.index')

router
  .put('/settings/profile', [Profile, 'handle'])
  .middleware(middleware.auth())
  .as('profile.update')

router
  .group(() => {
    router.post('/push-tokens', [api.PushTokens, 'store']).as('push_tokens.store')
    router.delete('/push-tokens', [api.PushTokens, 'destroy']).as('push_tokens.destroy')
    router.delete('/account', [api.Account, 'destroy']).as('account.destroy')
    router.put('/account/avatar', [api.Avatar, 'update']).as('avatar.update')
    router.delete('/account/avatar', [api.Avatar, 'destroy']).as('avatar.destroy')
    router.post('/account/email', [api.EmailChanges, 'store']).as('email_change.store')
    router.post('/account/email/verify', [api.EmailChanges, 'verify']).as('email_change.verify')
  })
  .prefix('/api/v1')
  .as('api')
  .use(middleware.auth({ guards: ['api'] }))

// Opened from the confirmation email in a browser, before the app (and its token) is involved.
router.get('/api/v1/account/email/:token', [api.EmailChanges, 'open']).as('api.email_change.open')
