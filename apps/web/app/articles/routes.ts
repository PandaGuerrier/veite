import router from '@adonisjs/core/services/router'

import { controllers } from '#generated/controllers'
import { middleware } from '#start/kernel'

const { api } = controllers.articles

router.get('/api/v1/showcase', [api.Showcase, 'index']).as('api.articles.showcase')

function jsonRoutes() {
  router.get('/deck', [api.Deck, 'show']).as('deck.show')
  router.post('/swipes', [api.Swipes, 'store']).as('swipes.store')
  router.delete('/swipes', [api.Swipes, 'destroy']).as('swipes.destroy')
  router.get('/search', [api.Search, 'index']).as('search.index')
  router.get('/articles/filters', [api.Articles, 'filters']).as('articles.filters')
  router
    .get('/articles/:id', [api.Articles, 'show'])
    .where('id', router.matchers.uuid())
    .as('articles.show')
  router.get('/library', [api.Library, 'index']).as('library.index')
  router
    .delete('/library/:id', [api.Library, 'destroy'])
    .where('id', router.matchers.uuid())
    .as('library.destroy')
}

router
  .group(jsonRoutes)
  .prefix('/api/v1')
  .as('api.articles')
  .use(middleware.auth({ guards: ['api'] }))
