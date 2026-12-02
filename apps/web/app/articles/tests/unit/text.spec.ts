import { test } from '@japa/runner'

import { githubCard, previewImage } from '#articles/services/text'

test.group('previewImage', () => {
  test("lit og:image, quel que soit l'ordre des attributs", ({ assert }) => {
    const html = `<head>
      <meta name="twitter:image" content="https://cdn.example.com/twitter.png">
      <meta content='https://cdn.example.com/og.png?a=1&amp;b=2' property='og:image' />
    </head>`

    assert.equal(
      previewImage(html, 'https://example.com/post'),
      'https://cdn.example.com/og.png?a=1&b=2'
    )
  })

  test('résout une adresse relative et retombe sur twitter:image', ({ assert }) => {
    const html = '<meta name="twitter:image" content="/img/card.jpg">'

    assert.equal(previewImage(html, 'https://example.com/a/b'), 'https://example.com/img/card.jpg')
  })

  test('rien quand la page ne déclare pas d’image', ({ assert }) => {
    assert.isNull(previewImage('<meta property="og:title" content="Hello">', 'https://example.com'))
    assert.isNull(
      previewImage(
        '<meta property="og:image" content="javascript:alert(1)">',
        'https://example.com'
      )
    )
  })
})

test.group('githubCard', () => {
  test('donne la carte du dépôt pour ses pages', ({ assert }) => {
    assert.equal(
      githubCard('https://github.com/facebook/react/releases/tag/v20.0.0'),
      'https://opengraph.githubassets.com/1/facebook/react'
    )
    assert.isNull(githubCard('https://example.com/facebook/react'))
  })
})
