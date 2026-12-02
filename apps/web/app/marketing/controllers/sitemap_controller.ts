import type { HttpContext } from '@adonisjs/core/http'
import { urlFor } from '@adonisjs/core/services/url_builder'

import { appUrl } from '#config/app'

export default class SitemapController {
  public async handle({ response }: HttpContext) {
    const home = urlFor('marketing.show', {}, { prefixUrl: appUrl })

    response.header('content-type', 'application/xml; charset=utf-8')
    return response.send(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        `  <url><loc>${home}</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
        '</urlset>',
        '',
      ].join('\n')
    )
  }
}
