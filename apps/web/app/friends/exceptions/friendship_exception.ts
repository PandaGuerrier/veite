import { Exception } from '@adonisjs/core/exceptions'

export default class FriendshipException extends Exception {
  static status = 422
  static code = 'E_FRIENDSHIP'
}
