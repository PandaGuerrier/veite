import app from '@adonisjs/core/services/app'
import { test } from '@japa/runner'

import AppVersionService from '#core/services/app_version_service'
import { fakeTmdb } from '#tests/helpers/tmdb'

class MinimumTwo extends AppVersionService {
  minimum() {
    return '2.0.0'
  }
  storeUrls() {
    return { ios: 'https://apps.apple.com/app/id1', android: null }
  }
}

test.group('Mobile app version', (group) => {
  group.each.setup(() => {
    app.container.swap(AppVersionService, () => new MinimumTwo())
    return () => app.container.restore(AppVersionService)
  })
  group.each.setup(() => fakeTmdb([]))

  test('GET /app-config gives the minimum and the store pages', async ({ client }) => {
    const response = await client.get('/api/v1/app-config').header('X-User-Language', 'fr')

    response.assertStatus(200)
    response.assertBodyContains({
      data: { minVersion: '2.0.0', storeUrls: { ios: 'https://apps.apple.com/app/id1' } },
    })
  })

  test('an older build, or one sending no version, is turned away', async ({ client }) => {
    const old = await client
      .get('/api/v1/moods')
      .header('X-User-Language', 'fr')
      .header('X-App-Version', '1.0.0')
    old.assertStatus(426)

    // Builds from before the check: they send the language but no version.
    const legacy = await client.get('/api/v1/moods').header('X-User-Language', 'fr')
    legacy.assertStatus(426)
  })

  test('an up-to-date build and the browser get through', async ({ client }) => {
    // Past the version check, these routes ask for a token: 401, not 426.
    const current = await client
      .get('/api/v1/moods')
      .header('X-User-Language', 'fr')
      .header('X-App-Version', '2.0.0')
    current.assertStatus(401)

    const browser = await client.get('/api/v1/moods')
    browser.assertStatus(401)
  })

  test('the posters stay served, for the update screen', async ({ client }) => {
    const response = await client.get('/api/v1/showcase').header('X-User-Language', 'fr')
    response.assertStatus(200)
  })
})
