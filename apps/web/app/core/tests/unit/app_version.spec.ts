import { test } from '@japa/runner'

import { compareVersions } from '#core/services/app_version_service'

test.group('compareVersions', () => {
  test('orders semantic versions part by part', ({ assert }) => {
    assert.equal(compareVersions('1.0.0', '2.0.0'), -1)
    assert.equal(compareVersions('1.10.0', '1.9.9'), 1)
    assert.equal(compareVersions('2.0', '2.0.0'), 0)
    assert.equal(compareVersions('1.2.3', '1.2.3'), 0)
  })
})
