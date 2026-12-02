import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

import { ArticleFactory, SourceFactory } from '#articles/database/factories/article'
import Article from '#articles/models/article'
import Source from '#articles/models/source'
import Swipe from '#articles/models/swipe'
import IngestionService from '#articles/services/ingestion_service'
import { fakeFeeds } from '#tests/helpers/feeds'
import { UserFactory } from '#users/database/factories/user'
import User from '#users/models/user'

async function bearer(user: User) {
  const token = await User.accessTokens.create(user)
  return token.value!.release()
}

async function seed() {
  const source = await SourceFactory.create()
  const [rust, php, old] = await ArticleFactory.merge([
    { sourceUuid: source.uuid, title: 'Rust 2.0 is out', topics: ['rust'] },
    { sourceUuid: source.uuid, title: 'PHP 9 released', topics: ['php'] },
    {
      sourceUuid: source.uuid,
      title: 'An old Rust story',
      topics: ['rust'],
      publishedAt: DateTime.now().minus({ days: 20 }),
    },
  ]).createMany(3)
  return { source, rust, php, old }
}

test.group('API /api/v1 articles (mobile)', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('les routes exigent un token', async ({ client }) => {
    const response = await client.get('/api/v1/deck')
    response.assertStatus(401)
  })

  test('GET /deck propose les articles récents jamais swipés', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const { rust, php, old } = await seed()
    await Swipe.create({ userUuid: user.uuid, articleUuid: php.uuid, direction: 'left' })

    const response = await client.get('/api/v1/deck').bearerToken(await bearer(user))

    response.assertStatus(200)
    const ids = response.body().data.cards.map((card: { id: string }) => card.id)
    assert.deepEqual(ids, [rust.uuid])
    assert.notInclude(ids, old.uuid)
    // The AI ranking is off: the plain scoring answers.
    assert.isFalse(response.body().data.aiRanked)
    assert.isNull(response.body().data.cards[0].pitch)
  })

  test('GET /deck classe selon les swipes passés', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const { source, rust, php } = await seed()
    const history = await ArticleFactory.merge([
      { sourceUuid: source.uuid, topics: ['rust'] },
      { sourceUuid: source.uuid, topics: ['rust'] },
      { sourceUuid: source.uuid, topics: ['rust'] },
      { sourceUuid: source.uuid, topics: ['php'] },
      { sourceUuid: source.uuid, topics: ['php'] },
      { sourceUuid: source.uuid, topics: ['php'] },
    ]).createMany(6)
    await Swipe.createMany(
      history.map((article) => ({
        userUuid: user.uuid,
        articleUuid: article.uuid,
        direction: article.topics.includes('rust') ? ('right' as const) : ('left' as const),
      }))
    )

    const response = await client.get('/api/v1/deck').bearerToken(await bearer(user))

    const cards = response.body().data.cards as { id: string; match: number }[]
    assert.deepEqual(
      cards.map((card) => card.id),
      [rust.uuid, php.uuid]
    )
    assert.isAbove(cards[0].match, cards[1].match)
  })

  test('POST /swipes à droite range l’article dans la liste', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const { rust, php } = await seed()
    const token = await bearer(user)

    const liked = await client
      .post('/api/v1/swipes')
      .json({ articleId: rust.uuid, direction: 'right' })
      .bearerToken(token)
    await client
      .post('/api/v1/swipes')
      .json({ articleId: php.uuid, direction: 'left' })
      .bearerToken(token)

    liked.assertStatus(204)
    const library = await client.get('/api/v1/library').bearerToken(token)
    library.assertStatus(200)
    assert.deepEqual(
      library.body().data.map((article: { id: string }) => article.id),
      [rust.uuid]
    )
    assert.equal(library.body().data[0].swipe, 'right')
  })

  test('DELETE /library/:id retire un article de la liste', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const { rust } = await seed()
    await Swipe.create({ userUuid: user.uuid, articleUuid: rust.uuid, direction: 'right' })

    const response = await client
      .delete(`/api/v1/library/${rust.uuid}`)
      .bearerToken(await bearer(user))

    response.assertStatus(204)
    assert.isNull(await Swipe.findBy({ userUuid: user.uuid, articleUuid: rust.uuid }))
  })

  test('DELETE /swipes oublie les passes mais garde la liste', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const { rust, php } = await seed()
    await Swipe.createMany([
      { userUuid: user.uuid, articleUuid: rust.uuid, direction: 'right' },
      { userUuid: user.uuid, articleUuid: php.uuid, direction: 'left' },
    ])

    const response = await client.delete('/api/v1/swipes').bearerToken(await bearer(user))

    response.assertStatus(204)
    const left = await Swipe.query().where('user_uuid', user.uuid)
    assert.deepEqual(
      left.map((swipe) => swipe.articleUuid),
      [rust.uuid]
    )
  })

  test('GET /search cherche dans les articles en base', async ({ client, assert }) => {
    const user = await UserFactory.create()
    const { rust, old } = await seed()

    const response = await client
      .get('/api/v1/search')
      .qs({ q: 'rust' })
      .bearerToken(await bearer(user))

    response.assertStatus(200)
    // Search reaches further back than the deck, latest first.
    assert.deepEqual(
      response.body().data.map((article: { id: string }) => article.id),
      [rust.uuid, old.uuid]
    )
    assert.equal(response.body().metadata.total, 2)
  })

  test('GET /search sans requête liste les derniers articles', async ({ client, assert }) => {
    const user = await UserFactory.create()
    await seed()

    const response = await client.get('/api/v1/search').bearerToken(await bearer(user))

    assert.lengthOf(response.body().data, 3)
  })
})

test.group('IngestionService', (group) => {
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())
  group.each.setup(() =>
    fakeFeeds({
      'hn.algolia.com': {
        hits: [
          {
            objectID: '1',
            title: 'Show HN: a Postgres extension in Rust',
            url: 'https://example.com/pg',
            author: 'pg',
            points: 420,
            created_at: DateTime.now().minus({ hours: 3 }).toISO(),
          },
          {
            objectID: '2',
            title: 'Too old to matter',
            url: 'https://old.example.com/',
            author: 'pg',
            points: 10,
            created_at: DateTime.now().minus({ days: 90 }).toISO(),
          },
        ],
      },
      'example.com/pg': '<html><head><meta property="og:image" content="/cover.png"></head></html>',
    })
  )

  const hackerNews = () =>
    SourceFactory.merge({
      driver: 'hacker_news',
      url: 'https://hn.algolia.com/api/v1/search?tags=front_page',
      category: 'discussion',
    }).create()

  test('stocke les nouveaux articles avec leurs sujets', async ({ assert }) => {
    const service = await app.container.make(IngestionService)
    const source = await hackerNews()

    const created = await service.ingest(source)

    assert.equal(created, 1)
    const article = await Article.findByOrFail({ sourceUuid: source.uuid, externalId: '1' })
    assert.equal(article.category, 'discussion')
    assert.equal(article.popularity, 420)
    assert.includeMembers(article.topics, ['database', 'rust'])
    assert.equal(article.imageUrl, 'https://example.com/cover.png')
    assert.isNotNull(article.imageCheckedAt)
    assert.isNotNull((await Source.findOrFail(source.uuid)).lastFetchedAt)
  })

  test('un second passage met à jour sans dupliquer', async ({ assert }) => {
    const service = await app.container.make(IngestionService)
    const source = await hackerNews()

    await service.ingest(source)
    const created = await service.ingest(source)

    assert.equal(created, 0)
    // The picture found on the page survives the re-fetch of a feed that has none.
    const [kept] = await Article.query().where('source_uuid', source.uuid)
    assert.equal(kept.imageUrl, 'https://example.com/cover.png')
    const articles = await Article.query().where('source_uuid', source.uuid)
    assert.lengthOf(articles, 1)
  })
})
