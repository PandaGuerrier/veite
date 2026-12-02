import type Share from '#friends/models/share'

declare module '@adonisjs/core/types' {
  interface EventsList {
    'friends:request_sent': { requesterName: string; addresseeUuid: string }
    'friends:request_accepted': { accepterName: string; requesterUuid: string }
    'friends:share_sent': { share: Share; senderName: string }
  }
}
