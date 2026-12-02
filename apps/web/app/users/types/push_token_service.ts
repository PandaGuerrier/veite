import type User from '#users/models/user'

export interface RegisterPushTokenInput {
  user: User
  token: string
  platform: 'ios' | 'android'
}

export interface PushMessage {
  title: string
  body: string
  // Read by the app when the notification is tapped, e.g. `{ url: 'moviess://lease/…' }`.
  data?: Record<string, string>
}

export interface BroadcastResult {
  /** Registered devices targeted. */
  devices: number
  /** Accepted by Expo for delivery. */
  sent: number
}
