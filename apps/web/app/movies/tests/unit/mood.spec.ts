import { test } from '@japa/runner'

import { isNiche, moodAvoidedGenres, moodGenres } from '#movies/enums/mood'

test.group('Moods', () => {
  test('les genres de plusieurs humeurs se cumulent sans doublon', ({ assert }) => {
    assert.sameMembers(moodGenres(['laugh', 'love'], 'movie'), [35, 10749])
  })

  test("un genre voulu par une humeur n'est jamais exclu par une autre", ({ assert }) => {
    // "cry" avoids comedy, "laugh" wants it: comedy stays allowed.
    assert.notInclude(moodAvoidedGenres(['cry', 'laugh'], 'movie'), 35)
    assert.include(moodAvoidedGenres(['feel_good'], 'movie'), 27)
  })

  test("l'humeur 🤓 filtre les titres peu connus sans restreindre les genres", ({ assert }) => {
    assert.isTrue(isNiche(['niche', 'laugh']))
    assert.isFalse(isNiche(['laugh']))
    assert.sameMembers(moodGenres(['niche', 'laugh'], 'movie'), [35])
  })
})
