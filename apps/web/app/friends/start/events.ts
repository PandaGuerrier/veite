import app from '@adonisjs/core/services/app'
import emitter from '@adonisjs/core/services/emitter'

import PushTokenService from '#users/services/push_token_service'

emitter.on('friends:request_sent', async ({ requesterName, addresseeUuid }) => {
  const push = await app.container.make(PushTokenService)
  await push.notify(addresseeUuid, {
    title: 'Moviess',
    body: `${requesterName} veut être ton ami sur Moviess`,
    data: { url: 'moviess://friends' },
  })
})

emitter.on('friends:request_accepted', async ({ accepterName, requesterUuid }) => {
  const push = await app.container.make(PushTokenService)
  await push.notify(requesterUuid, {
    title: 'Moviess',
    body: `${accepterName} a accepté ta demande d'ami`,
    data: { url: 'moviess://friends' },
  })
})

emitter.on('friends:share_sent', async ({ share, senderName }) => {
  const push = await app.container.make(PushTokenService)
  await push.notify(share.recipientUuid, {
    title: senderName,
    body: share.message
      ? `${share.title} — « ${share.message} »`
      : `${senderName} te recommande ${share.title}`,
    data: { url: `moviess://title/${share.mediaType}/${share.tmdbId}` },
  })
})
