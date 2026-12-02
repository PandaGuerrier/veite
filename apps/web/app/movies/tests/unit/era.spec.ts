import { test } from '@japa/runner'

import { eraOf, eraWindow } from '#movies/enums/era'

test.group('Eras', () => {
  test('place a year in its era', ({ assert }) => {
    assert.equal(eraOf(1985), 'old')
    assert.equal(eraOf(1999), 'old')
    assert.equal(eraOf(2000), 'mid')
    assert.equal(eraOf(2015), 'mid')
    assert.equal(eraOf(2016), 'recent')
  })

  test('give TMDB date bounds', ({ assert }) => {
    assert.deepEqual(eraWindow('old'), { releaseFrom: undefined, releaseTo: '1999-12-31' })
    assert.deepEqual(eraWindow('mid'), { releaseFrom: '2000-01-01', releaseTo: '2015-12-31' })
    assert.deepEqual(eraWindow('recent'), { releaseFrom: '2016-01-01', releaseTo: undefined })
  })
})
