import logger from '@adonisjs/core/services/logger'

import PushToken from '#users/models/push_token'
import type {
  BroadcastResult,
  PushMessage,
  RegisterPushTokenInput,
} from '#users/types/push_token_service'

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send'
/** Expo takes at most 100 messages per request. */
const EXPO_BATCH = 100

type ExpoTicket = { status: 'ok' } | { status: 'error'; details?: { error?: string } }

export default class PushTokenService {
  async register(input: RegisterPushTokenInput): Promise<PushToken> {
    return PushToken.updateOrCreate(
      { token: input.token },
      { userUuid: input.user.uuid, platform: input.platform }
    )
  }

  async unregister(token: string, userUuid: string): Promise<void> {
    await PushToken.query().where('token', token).where('user_uuid', userUuid).delete()
  }

  /**
   * Sends to every device of the user through Expo's push service. Never throws: a push is a
   * nicety on top of the mail. Tokens Expo reports gone are forgotten.
   */
  async notify(userUuid: string, message: PushMessage): Promise<void> {
    const tokens = await PushToken.query().where('user_uuid', userUuid)
    try {
      await this.send(tokens, () => message)
    } catch (error) {
      logger.warn({ err: error, user: userUuid }, 'Push notification not sent')
    }
  }

  /** Devices that would receive a broadcast, per platform. */
  async reach() {
    const rows = await PushToken.query().select('platform').count('* as total').groupBy('platform')
    const reach = { ios: 0, android: 0 }
    for (const row of rows) reach[row.platform] = Number(row.$extras.total)
    return reach
  }

  /**
   * Sends to every registered device, the message built per platform (each opens its own
   * store, say). Unlike `notify`, failures surface: someone is waiting on the result.
   */
  async broadcast(
    messageFor: (platform: PushToken['platform']) => PushMessage
  ): Promise<BroadcastResult> {
    const tokens = await PushToken.query()
    let sent = 0
    for (let start = 0; start < tokens.length; start += EXPO_BATCH) {
      sent += await this.send(tokens.slice(start, start + EXPO_BATCH), messageFor)
    }
    return { devices: tokens.length, sent }
  }

  /** One Expo request; returns how many were accepted. */
  private async send(
    tokens: PushToken[],
    messageFor: (platform: PushToken['platform']) => PushMessage
  ): Promise<number> {
    if (tokens.length === 0) return 0

    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(
        tokens.map(({ token, platform }) => ({
          to: token,
          sound: 'default',
          ...messageFor(platform),
        }))
      ),
    })
    if (!response.ok) throw new Error(`Expo push answered ${response.status}`)

    const { data } = (await response.json()) as { data: ExpoTicket[] }
    const gone = tokens.filter((_, index) => {
      const ticket = data[index]
      return ticket?.status === 'error' && ticket.details?.error === 'DeviceNotRegistered'
    })
    if (gone.length > 0) {
      await PushToken.query()
        .whereIn(
          'uuid',
          gone.map((token) => token.uuid)
        )
        .delete()
    }
    return data.filter((ticket) => ticket.status === 'ok').length
  }
}
