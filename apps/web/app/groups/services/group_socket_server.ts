import type { IncomingMessage, Server } from 'node:http'
import type { Duplex } from 'node:stream'

import { Secret } from '@adonisjs/core/helpers'
import logger from '@adonisjs/core/services/logger'
import { errors as vineErrors } from '@vinejs/vine'
import { WebSocketServer, type WebSocket } from 'ws'

import GroupRoomService, { GroupRoomException } from '#groups/services/group_room_service'
import type { Connection, ServerMessage } from '#groups/types/group_room_service'
import { authMessageValidator, clientMessageValidator } from '#groups/validators/groups'
import User from '#users/models/user'

export const SOCKET_PATH = '/api/v1/groups/socket'
const AUTH_TIMEOUT_MS = 10_000
/** Cloudflare drops a websocket idle for 100 s: a ping well before keeps it open. */
const HEARTBEAT_MS = 30_000
/** Messages one socket may send per second; a swipe session never comes close. */
const RATE_LIMIT = 20

/**
 * The websocket side of group rooms, on the app's own HTTP server. Tokens travel in the
 * first message rather than the URL, so they never end up in proxy logs, and browsers
 * can't set an Authorization header on a websocket anyway.
 */
export default class GroupSocketServer {
  private wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 })
  private heartbeat: NodeJS.Timeout | null = null
  private attached = new WeakSet<Server>()

  constructor(protected rooms: GroupRoomService) {}

  attach(server: Server) {
    if (this.attached.has(server)) return
    this.attached.add(server)
    server.on('upgrade', (request, socket, head) => this.upgrade(request, socket, head))

    this.heartbeat ??= setInterval(() => {
      for (const ws of this.wss.clients) {
        const alive = ws as WebSocket & { alive?: boolean }
        if (alive.alive === false) {
          ws.terminate()
          continue
        }
        alive.alive = false
        ws.ping()
      }
    }, HEARTBEAT_MS)
    this.heartbeat.unref()
  }

  close() {
    if (this.heartbeat) clearInterval(this.heartbeat)
    this.heartbeat = null
    for (const ws of this.wss.clients) ws.terminate()
  }

  private upgrade(request: IncomingMessage, socket: Duplex, head: Buffer) {
    // Other upgrades (Vite HMR in dev) are not ours to answer.
    const path = (request.url ?? '').split('?')[0]
    if (path !== SOCKET_PATH) return
    this.wss.handleUpgrade(request, socket, head, (ws) => this.accept(ws))
  }

  private accept(ws: WebSocket) {
    const tracked = ws as WebSocket & { alive?: boolean }
    tracked.alive = true
    ws.on('pong', () => (tracked.alive = true))

    let connection: Connection | null = null
    let window = { startedAt: Date.now(), count: 0 }
    const send = (message: ServerMessage) => {
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message))
    }
    const fail = (code: string, message: string) => send({ type: 'error', code, message })

    const authTimer = setTimeout(() => {
      if (!connection) ws.close(4001, 'auth timeout')
    }, AUTH_TIMEOUT_MS)

    ws.on('message', async (raw) => {
      const now = Date.now()
      if (now - window.startedAt > 1000) window = { startedAt: now, count: 0 }
      if (++window.count > RATE_LIMIT) return fail('rate_limited', 'Doucement !')

      let data: unknown
      try {
        data = JSON.parse(raw.toString())
      } catch {
        return fail('invalid', 'Message illisible.')
      }

      try {
        if (!connection) {
          const { token, locale } = await authMessageValidator.validate(data)
          const user = await this.authenticate(token)
          if (!user) {
            ws.close(4001, 'unauthorized')
            return
          }
          clearTimeout(authTimer)
          connection = { user, locale, send }
          send({ type: 'ready', me: user.uuid })
          this.rooms.resume(connection)
          return
        }
        await this.handle(connection, data)
      } catch (error) {
        if (error instanceof GroupRoomException) return fail(error.code, error.message)
        if (error instanceof vineErrors.E_VALIDATION_ERROR) {
          return fail('invalid', 'Message invalide.')
        }
        logger.error({ err: error }, 'Group socket message failed')
        fail('server', 'Une erreur est survenue.')
      }
    })

    ws.on('close', () => {
      clearTimeout(authTimer)
      if (connection) this.rooms.disconnect(connection)
    })
    ws.on('error', (error) => logger.debug({ err: error }, 'Group socket error'))
  }

  private async handle(connection: Connection, data: unknown) {
    const message = await clientMessageValidator.validate(data)
    const uuid = connection.user.uuid

    switch (message.type) {
      case 'create':
        this.rooms.create(connection, message.mediaType, connection.locale)
        return
      case 'join':
        this.rooms.join(connection, message.code)
        return
      case 'moods':
        this.rooms.setMoods(uuid, message.moods)
        return
      case 'invite':
        await this.rooms.invite(uuid, message.friendIds)
        return
      case 'ready':
        await this.rooms.setReady(uuid, message.ready)
        return
      case 'media':
        this.rooms.setMediaType(uuid, message.mediaType)
        return
      case 'niche':
        this.rooms.setNiche(uuid, message.niche)
        return
      case 'start':
        await this.rooms.start(uuid)
        return
      case 'vote':
        this.rooms.vote(uuid, message.key, message.like)
        return
      case 'again':
        this.rooms.again(uuid)
        return
      case 'leave':
        this.rooms.leave(uuid)
        return
      case 'ping':
        return
    }
  }

  private async authenticate(token: string) {
    const accessToken = await User.accessTokens.verify(new Secret(token))
    if (!accessToken) return null
    const user = await User.find(accessToken.tokenableId)
    if (user) await User.preComputeUrls(user)
    return user
  }
}
