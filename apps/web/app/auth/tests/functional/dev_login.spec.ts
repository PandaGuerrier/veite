import { test } from '@japa/runner'

test.group('Endpoint POST /api/v1/auth/dev-login', () => {
  test("n'existe qu'en développement", async ({ client }) => {
    const response = await client
      .post('/api/v1/auth/dev-login')
      .accept('json')
      .json({ email: 'dev@example.com' })

    response.assertStatus(404)
  })
})
