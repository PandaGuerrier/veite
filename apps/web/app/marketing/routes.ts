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

const { Marketing, Privacy, Robots, Sitemap } = controllers.marketing

router.get('/', [Marketing]).as('marketing.show')
router.get('/privacy', [Privacy]).as('marketing.privacy')
router.get('/robots.txt', [Robots]).as('marketing.robots')
router.get('/sitemap.xml', [Sitemap]).as('marketing.sitemap')
