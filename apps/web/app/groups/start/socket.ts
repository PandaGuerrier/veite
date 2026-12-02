import app from '@adonisjs/core/services/app'
import server from '@adonisjs/core/services/server'

import GroupRoomService from '#groups/services/group_room_service'
import GroupSocketServer from '#groups/services/group_socket_server'
import FriendshipService from '#friends/services/friendship_service'
import RecommendationService from '#movies/services/recommendation_service'

// Rooms live in memory: one shared instance for the whole process.
app.container.singleton(
  GroupRoomService,
  async (resolver) =>
    new GroupRoomService(
      await resolver.make(RecommendationService),
      await resolver.make(FriendshipService)
    )
)
app.container.singleton(
  GroupSocketServer,
  async (resolver) => new GroupSocketServer(await resolver.make(GroupRoomService))
)

app.ready(async () => {
  // Only the HTTP server process has one; ace commands and the REPL skip this.
  const nodeServer = server.getNodeServer()
  if (!nodeServer) return
  const sockets = await app.container.make(GroupSocketServer)
  sockets.attach(nodeServer as import('node:http').Server)
})

app.terminating(async () => {
  const sockets = await app.container.make(GroupSocketServer)
  sockets.close()
  const rooms = await app.container.make(GroupRoomService)
  rooms.shutdown()
})
