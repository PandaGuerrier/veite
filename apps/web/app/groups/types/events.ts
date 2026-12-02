import type { MediaType } from '#movies/enums/media_type'

declare module '@adonisjs/core/types' {
  interface EventsList {
    'groups:invited': {
      inviterName: string
      code: string
      mediaType: MediaType
      inviteeUuids: string[]
    }
  }
}
