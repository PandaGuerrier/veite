import app from '@adonisjs/core/services/app'
import emitter from '@adonisjs/core/services/emitter'

import PushTokenService from '#users/services/push_token_service'

emitter.on('groups:invited', async ({ inviterName, code, mediaType, inviteeUuids }) => {
  const push = await app.container.make(PushTokenService)
  const kind = mediaType === 'movie' ? 'un film' : 'une série'
  await Promise.all(
    inviteeUuids.map((uuid) =>
      push.notify(uuid, {
        title: 'Moviess',
        body: `${inviterName} t'invite à choisir ${kind} ensemble`,
        data: { url: `moviess://group/${code}` },
      })
    )
  )
})
