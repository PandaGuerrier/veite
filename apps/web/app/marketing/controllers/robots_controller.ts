import type { HttpContext } from '@adonisjs/core/http'
import { urlFor } from '@adonisjs/core/services/url_builder'

import { appUrl } from '#config/app'

const DISALLOWED_PATHS = [
  '/admin/',
  '/api/',
  '/dashboard',
  '/login',
  '/roles',
  '/settings',
  '/users',
]

export default class RobotsController {
  public async handle({ response }: HttpContext) {
    const sitemaps = [urlFor('marketing.sitemap', {}, { prefixUrl: appUrl })]

    const lines = [
      'User-agent: *',
      'Allow: /',
      ...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`),
      '',
      ...sitemaps.map((url) => `Sitemap: ${url}`),
    ]

    response.header('content-type', 'text/plain; charset=utf-8')
    return response.send(`${lines.join('\n')}\n`)
  }
}
