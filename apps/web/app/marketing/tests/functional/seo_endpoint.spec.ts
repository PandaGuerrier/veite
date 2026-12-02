import { test } from '@japa/runner'

test.group('Endpoint /robots.txt + /sitemap.xml', () => {
  test('GET /robots.txt bloque les zones privées et liste les sitemaps', async ({
    client,
    assert,
  }) => {
    const response = await client.get('/robots.txt')

    response.assertStatus(200)
    assert.include(response.header('content-type'), 'text/plain')
    assert.include(response.text(), 'Disallow: /admin/')
    assert.match(response.text(), /Sitemap: \S+\/sitemap\.xml/)
  })

  test("GET /sitemap.xml liste la page d'accueil", async ({ client, assert }) => {
    const response = await client.get('/sitemap.xml')

    response.assertStatus(200)
    assert.include(response.header('content-type'), 'application/xml')
    assert.match(response.text(), /<loc>\S+\/<\/loc>/)
  })
})
