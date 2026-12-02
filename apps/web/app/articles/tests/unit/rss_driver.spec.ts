import { test } from '@japa/runner'

import { parseFeed } from '#articles/drivers/rss_driver'

const RSS = `<?xml version="1.0"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Blog</title>
    <item>
      <title>Vite 9 &amp; friends</title>
      <link>https://example.com/vite-9</link>
      <guid>vite-9</guid>
      <dc:creator>Evan</dc:creator>
      <pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>
      <description>&lt;p&gt;Faster &lt;b&gt;builds&lt;/b&gt;.&lt;/p&gt;&lt;img src="https://example.com/cover.png"&gt;</description>
    </item>
    <item>
      <title>No link here</title>
      <pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`

const ATOM = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <entry>
    <id>tag:github.com,2008:Repository/1/v20.0.0</id>
    <updated>2026-12-01T09:30:00Z</updated>
    <link rel="alternate" type="text/html" href="https://github.com/facebook/react/releases/tag/v20.0.0"/>
    <title>v20.0.0</title>
    <content type="html"><![CDATA[<h2>What's new</h2><p>A compiler.</p>]]></content>
    <author><name>react-bot</name></author>
  </entry>
</feed>`

test.group('RssDriver.parseFeed', () => {
  test('lit un flux RSS 2.0 et nettoie le HTML', ({ assert }) => {
    const articles = parseFeed(RSS)

    assert.lengthOf(articles, 1)
    assert.equal(articles[0].title, 'Vite 9 & friends')
    assert.equal(articles[0].url, 'https://example.com/vite-9')
    assert.equal(articles[0].externalId, 'vite-9')
    assert.equal(articles[0].summary, 'Faster builds .')
    assert.equal(articles[0].imageUrl, 'https://example.com/cover.png')
    assert.equal(articles[0].author, 'Evan')
    assert.equal(articles[0].publishedAt.toUTC().toISO(), '2026-12-01T10:00:00.000Z')
  })

  test('lit un flux Atom (releases GitHub)', ({ assert }) => {
    const [release] = parseFeed(ATOM)

    assert.equal(release.title, 'v20.0.0')
    assert.equal(release.url, 'https://github.com/facebook/react/releases/tag/v20.0.0')
    assert.equal(release.summary, "What's new A compiler.")
    assert.equal(release.author, 'react-bot')
  })
})
