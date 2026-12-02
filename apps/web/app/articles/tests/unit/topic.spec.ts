import { test } from '@japa/runner'

import { topicsOf } from '#articles/enums/topic'

test.group('topicsOf', () => {
  test('trouve les sujets cités dans le texte', ({ assert }) => {
    const topics = topicsOf('React 20 ships with a new compiler, written in Rust')
    assert.includeMembers(topics, ['react', 'rust'])
  })

  test('ne confond pas un mot avec un morceau de mot', ({ assert }) => {
    assert.notInclude(topicsOf('A trusted digital identity'), 'rust')
    assert.notInclude(topicsOf('Cargo 1.80 is out'), 'go')
    assert.include(topicsOf('Go 1.26 is released'), 'go')
  })

  test('reconnaît les mots-clés qui finissent par un symbole', ({ assert }) => {
    assert.include(topicsOf('What is new in C++26'), 'cpp')
    assert.include(topicsOf('CVE-2026-1234 in OpenSSL'), 'security')
  })
})
