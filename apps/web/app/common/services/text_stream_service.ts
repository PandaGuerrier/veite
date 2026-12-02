import transmit from '@adonisjs/transmit/services/main'

/**
 * Pushes a text being written (an AI answer) to the tabs of one signed-in user, over
 * Transmit. Their channel is authorized in `#core/routes`.
 */
export default class TextStreamService {
  /** A listener for `AiService`'s `stream.onText`; `undefined` when no stream was asked. */
  to(userId: string, streamId: string | undefined) {
    return streamId
      ? (text: string) => transmit.broadcast(`users/${userId}/streams`, { streamId, text })
      : undefined
  }
}
