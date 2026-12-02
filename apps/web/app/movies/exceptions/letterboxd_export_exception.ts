import { Exception } from '@adonisjs/core/exceptions'

/** The uploaded file is not a Letterboxd export we can read; the message is an i18n key. */
export default class LetterboxdExportException extends Exception {
  static status = 422
  static code = 'E_LETTERBOXD_EXPORT'
}
