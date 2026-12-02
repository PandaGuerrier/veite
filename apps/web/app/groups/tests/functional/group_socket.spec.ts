import type { Server } from 'node:http'

import app from '@adonisjs/core/services/app'
import server from '@adonisjs/core/services/server'
import testUtils from '@adonisjs/core/services/test_utils'
import env from '#start/env'
import { test } from '@japa/runner'
import WebSocket from 'ws'

import GroupSocketServer, { SOCKET_PATH } from '#groups/services/group_socket_server'
import type { ServerMessage } from '#groups/types/group_room_service'
import User from '#users/models/user'
import { UserFactory } from '#users/database/factories/user'

type Client = {
  ws: WebSocket
  send: (message: object) => void
  next: <T extends ServerMessage['type']>(type: T) => Promise<Extract<ServerMessage, { type: T }>>
  closed: Promise<number>
}

function connect(): Promise<Client> {
  const ws = new WebSocket(`ws://${env.get('HOST')}:${env.get('PORT')}${SOCKET_PATH}`)
  const queue: ServerMessage[] = []
  const waiters: { type: string; resolve: (message: ServerMessage) => void }[] = []
  ws.on('message', (raw) => {
    const message = JSON.parse(raw.toString()) as ServerMessage
    const index = waiters.findIndex((waiter) => waiter.type === message.type)
    if (index >= 0) waiters.splice(index, 1)[0].resolve(message)
    else queue.push(message)
  })
  const closed = new Promise<number>((resolve) => ws.on('close', (code) => resolve(code)))

  return new Promise((resolve, reject) => {
    ws.once('error', reject)
    ws.once('open', () =>
      resolve({
        ws,
        closed,
        send: (message) => ws.send(JSON.stringify(message)),
        next: (type) => {
          const index = queue.findIndex((message) => message.type === type)
          if (index >= 0) return Promise.resolve(queue.splice(index, 1)[0] as never)
          return new Promise((done) => waiters.push({ type, resolve: done as never }))
        },
      })
    )
  })
}

async function token(user: User) {
  return (await User.accessTokens.create(user)).value!.release()
}

test.group('Group socket', (group) => {
  group.setup(async () => {
    const sockets = await app.container.make(GroupSocketServer)
    sockets.attach(server.getNodeServer() as Server)
  })
  group.each.setup(() => testUtils.db().wrapInGlobalTransaction())

  test('un token invalide ferme la connexion', async ({ assert }) => {
    const client = await connect()
    client.send({ type: 'auth', token: 'oat_nope' })
    assert.equal(await client.closed, 4001)
  })

  test('deux membres créent et rejoignent un groupe en temps réel', async ({ assert }) => {
    const [alice, bob] = await UserFactory.createMany(2)
    const a = await connect()
    const b = await connect()
    a.send({ type: 'auth', token: await token(alice) })
    b.send({ type: 'auth', token: await token(bob) })
    assert.equal((await a.next('ready')).me, alice.uuid)
    await b.next('ready')

    a.send({ type: 'create', mediaType: 'movie' })
    const created = await a.next('state')
    assert.match(created.room.code, /^[A-Z0-9]{6}$/)

    b.send({ type: 'join', code: created.room.code.toLowerCase() })
    const joined = await a.next('state')
    assert.lengthOf(joined.room.members, 2)
    assert.isTrue(joined.room.members[0].host)

    b.send({ type: 'start' })
    const refused = await b.next('error')
    assert.equal(refused.code, 'not_host')

    b.send({ type: 'vote', key: 'nope', like: true })
    assert.equal((await b.next('error')).code, 'invalid')

    a.ws.close()
    b.ws.close()
  })
})
