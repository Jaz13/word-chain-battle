import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../../../shared/types.js';
import { registerLobbyHandlers } from './handlers/lobbyHandlers.js';
import { registerGameHandlers, handleDisconnect } from './handlers/gameHandlers.js';
import { CONFIG } from '../config.js';

export function initializeSocket(httpServer: HttpServer) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: CONFIG.CORS_ORIGIN,
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`Player connected: ${socket.id}`);

    registerLobbyHandlers(io, socket);
    registerGameHandlers(io, socket);

    socket.on('disconnect', () => {
      console.log(`Player disconnected: ${socket.id}`);
      handleDisconnect(io, socket);
    });
  });

  return io;
}
