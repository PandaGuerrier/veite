import { Exception } from '@adonisjs/core/exceptions'

export default class AiRequestException extends Exception {
  static status = 502
  static code = 'E_AI_REQUEST'
}
