import router from '@adonisjs/core/services/router'

import { controllers } from '#generated/controllers'
import { middleware } from '#start/kernel'

const { api } = controllers.movies
const TitlePageController = () => import('#movies/controllers/web/title_page_controller')

const TITLE = { mediaType: /^(movie|tv)$/, id: router.matchers.number() }

router.get('/api/v1/showcase', [api.Showcase, 'index']).as('api.movies.showcase')

// The public page of a title: the link the app shares (`Partager le lien`).
router
  .get('/titles/:mediaType/:id', [TitlePageController])
  .where('mediaType', TITLE.mediaType)
  .where('id', TITLE.id)
  .as('movies.titles.show')

function jsonRoutes() {
  router.get('/moods', [api.Moods, 'index']).as('moods.index')
  router.get('/tastes', [api.Tastes, 'index']).as('tastes.index')
  router.get('/taste/samples', [api.Tastes, 'samples']).as('tastes.samples')
  router.put('/taste', [api.Tastes, 'update']).as('tastes.update')
  router.delete('/taste', [api.Tastes, 'destroy']).as('tastes.destroy')
  router.get('/taste/providers', [api.Tastes, 'providers']).as('tastes.providers')
  router.put('/taste/providers', [api.Tastes, 'updateProviders']).as('tastes.update_providers')
  router.get('/deck', [api.Deck, 'show']).as('deck.show')
  router.post('/swipes', [api.Swipes, 'store']).as('swipes.store')
  router.delete('/swipes', [api.Swipes, 'destroy']).as('swipes.destroy')
  router.get('/search', [api.Search, 'index']).as('search.index')
  router
    .get('/titles/:mediaType/:id', [api.Titles, 'show'])
    .where('mediaType', TITLE.mediaType)
    .where('id', TITLE.id)
    .as('titles.show')
  router
    .get('/titles/:mediaType/:id/similar', [api.Similar, 'show'])
    .where('mediaType', TITLE.mediaType)
    .where('id', TITLE.id)
    .as('similar.show')
  router.get('/similar', [api.Similar, 'index']).as('similar.index')
  router.post('/imports/letterboxd', [api.Imports, 'letterboxd']).as('imports.letterboxd')
  router
    .post('/imports/letterboxd/profile', [api.Imports, 'letterboxdProfile'])
    .as('imports.letterboxd_profile')
  router.get('/library', [api.Library, 'index']).as('library.index')
  router
    .put('/library/:mediaType/:id', [api.Library, 'update'])
    .where('mediaType', TITLE.mediaType)
    .where('id', TITLE.id)
    .as('library.update')
  router
    .delete('/library/:mediaType/:id', [api.Library, 'destroy'])
    .where('mediaType', TITLE.mediaType)
    .where('id', TITLE.id)
    .as('library.destroy')
  router
    .put('/library/:mediaType/:id/lists', [api.LibraryLists, 'file'])
    .where('mediaType', TITLE.mediaType)
    .where('id', TITLE.id)
    .as('library.file')
  router.get('/lists', [api.LibraryLists, 'index']).as('lists.index')
  router.post('/lists', [api.LibraryLists, 'store']).as('lists.store')
  router
    .patch('/lists/:id', [api.LibraryLists, 'update'])
    .where('id', router.matchers.uuid())
    .as('lists.update')
  router
    .delete('/lists/:id', [api.LibraryLists, 'destroy'])
    .where('id', router.matchers.uuid())
    .as('lists.destroy')
}

router
  .group(jsonRoutes)
  .prefix('/api/v1')
  .as('api.movies')
  .use(middleware.auth({ guards: ['api'] }))
