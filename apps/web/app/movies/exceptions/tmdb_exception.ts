import { Exception } from '@adonisjs/core/exceptions'

export default class TmdbException extends Exception {
  static code = 'E_TMDB'
}
