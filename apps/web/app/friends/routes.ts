import router from '@adonisjs/core/services/router'

import { controllers } from '#generated/controllers'
import { middleware } from '#start/kernel'

const { api } = controllers.friends

router
  .group(() => {
    router.get('/friends', [api.Friends, 'index']).as('friends.index')
    router.post('/friends', [api.Friends, 'store']).as('friends.store')
    router
      .post('/friends/:id/accept', [api.Friends, 'accept'])
      .where('id', router.matchers.uuid())
      .as('friends.accept')
    router
      .delete('/friends/:id', [api.Friends, 'destroy'])
      .where('id', router.matchers.uuid())
      .as('friends.destroy')
    router.post('/shares', [api.Shares, 'store']).as('shares.store')
    router.post('/shares/seen', [api.Friends, 'markSeen']).as('shares.seen')
  })
  .prefix('/api/v1')
  .as('api')
  .use(middleware.auth({ guards: ['api'] }))
