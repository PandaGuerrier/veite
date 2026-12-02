import Factory from '@adonisjs/lucid/factories'
import { DateTime } from 'luxon'

import Article from '#articles/models/article'
import Source from '#articles/models/source'

export const SourceFactory = Factory.define(Source, ({ faker }) => {
  return {
    key: faker.string.alphanumeric({ length: 16, casing: 'lower' }),
    name: faker.company.name(),
    driver: 'rss' as const,
    url: faker.internet.url(),
    category: 'news' as const,
    topics: [],
    isActive: true,
  }
}).build()

export const ArticleFactory = Factory.define(Article, ({ faker }) => {
  return {
    externalId: faker.string.uuid(),
    url: faker.internet.url(),
    title: faker.lorem.sentence(),
    summary: faker.lorem.paragraph(),
    category: 'news' as const,
    topics: [],
    popularity: 0,
    publishedAt: DateTime.now().minus({ hours: 2 }),
  }
}).build()
