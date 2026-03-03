import { io, Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';

// Auto-detect server URL:
// - In production (served by same server), connect to same origin
// - In development, connect to localhost:3001
const SERVER_URL = import.meta.env.PROD
  ? window.location.origin
  : 'http://localhost:3001';

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(SERVER_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
});
