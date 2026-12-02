import { test } from '@japa/runner'

import { arrange, interestProfile, score } from '#articles/services/scoring'
import type { Scorable } from '#articles/types/recommendation_service'

const article = (overrides: Partial<Scorable> = {}): Scorable => ({
  sourceUuid: 'source-a',
  category: 'news',
  topics: [],
  popularity: 0,
  severity: null,
  ageHours: 1,
  ...overrides,
})

const vote = (liked: boolean, topics: string[], sourceUuid = 'source-a') => ({
  liked,
  topics,
  sourceUuid,
  category: 'news',
})

test.group('scoring', () => {
  test('un sujet aimé passe devant un sujet rejeté', ({ assert }) => {
    const profile = interestProfile([
      ...Array.from({ length: 6 }, () => vote(true, ['rust'])),
      ...Array.from({ length: 6 }, () => vote(false, ['php'])),
    ])

    assert.isAbove(profile.topics.get('rust')!, 0)
    assert.isBelow(profile.topics.get('php')!, 0)
    assert.isAbove(
      score(article({ topics: ['rust'] }), profile),
      score(article({ topics: ['php'] }), profile)
    )
  })

  test('quelques swipes restent proches du neutre', ({ assert }) => {
    const few = interestProfile([vote(true, ['rust'])])
    const many = interestProfile(Array.from({ length: 20 }, () => vote(true, ['rust'])))

    assert.isBelow(few.topics.get('rust')!, many.topics.get('rust')!)
  })

  test("à profil vide, le plus récent et le plus remarqué l'emportent", ({ assert }) => {
    const profile = interestProfile([])

    assert.isAbove(
      score(article({ ageHours: 2 }), profile),
      score(article({ ageHours: 72 }), profile)
    )
    assert.isAbove(
      score(article({ popularity: 800 }), profile),
      score(article({ popularity: 3 }), profile)
    )
    assert.isAbove(
      score(article({ severity: 'critical' }), profile),
      score(article({ severity: null }), profile)
    )
  })

  test('arrange évite qu’une seule source remplisse le paquet', ({ assert }) => {
    const profile = interestProfile([])
    const scored = [
      ...Array.from({ length: 5 }, (_, index) => ({
        article: article({ sourceUuid: 'loud', ageHours: index }),
        score: 0.8 - index * 0.01,
      })),
      { article: article({ sourceUuid: 'quiet' }), score: 0.72 },
    ]

    const dealt = arrange(scored, profile, 3)

    assert.include(
      dealt.map((entry) => entry.article.sourceUuid),
      'quiet'
    )
  })

  test('arrange glisse une carte d’un sujet jamais jugé', ({ assert }) => {
    const profile = interestProfile(Array.from({ length: 10 }, () => vote(true, ['rust'])))
    const scored = [
      ...Array.from({ length: 8 }, (_, index) => ({
        article: article({ topics: ['rust'], sourceUuid: `source-${index}` }),
        score: 0.9,
      })),
      { article: article({ topics: ['gamedev'], sourceUuid: 'elsewhere' }), score: 0.4 },
    ]

    const dealt = arrange(scored, profile, 5)

    assert.deepEqual(dealt[4].article.topics, ['gamedev'])
  })
})
