import { Exception } from '@adonisjs/core/exceptions'

export default class FeedException extends Exception {
  static status = 502
  static code = 'E_FEED'
}
