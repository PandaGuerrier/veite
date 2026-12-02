import { readFile } from 'node:fs/promises'

import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'

import LetterboxdExportException from '#movies/exceptions/letterboxd_export_exception'
import { tmdbLanguage } from '#movies/services/catalog_service'
import { csvFileName, filmsFromExport, readZip } from '#movies/services/letterboxd_export'
import LetterboxdImportService from '#movies/services/letterboxd_import_service'
import {
  letterboxdImportValidator,
  letterboxdProfileImportValidator,
} from '#movies/validators/imports'

@inject()
export default class ImportsController {
  constructor(protected importer: LetterboxdImportService) {}

  async letterboxd({ auth, i18n, request, response }: HttpContext) {
    const { file } = await request.validateUsing(letterboxdImportValidator)

    try {
      const content = await readFile(file.tmpPath!)
      let files: Map<string, string>
      if (file.extname === 'zip') {
        files = readZip(content)
      } else {
        const name = csvFileName(file.clientName)
        if (!name) throw new LetterboxdExportException('movies.import.errors.invalid')
        files = new Map([[name, content.toString('utf8')]])
      }

      const films = filmsFromExport(files)
      if (films.length === 0) throw new LetterboxdExportException('movies.import.errors.empty')

      const result = await this.importer.import({
        user: auth.user!,
        films,
        language: tmdbLanguage(i18n.locale),
      })
      return { data: result }
    } catch (error) {
      if (!(error instanceof LetterboxdExportException)) throw error
      return response.unprocessableEntity({ message: i18n.t(error.message) })
    }
  }

  async letterboxdProfile({ auth, i18n, request, response }: HttpContext) {
    const { username } = await request.validateUsing(letterboxdProfileImportValidator)

    try {
      const result = await this.importer.importProfile({
        user: auth.user!,
        username,
        language: tmdbLanguage(i18n.locale),
      })
      return { data: result }
    } catch (error) {
      if (!(error instanceof LetterboxdExportException)) throw error
      return response.unprocessableEntity({ message: i18n.t(error.message) })
    }
  }
}
