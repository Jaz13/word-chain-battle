import type { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../../../../shared/types.js';
import { rooms } from './lobbyHandlers.js';
import { leaderboard } from '../../leaderboard/LeaderboardStore.js';

type GameIO = Server<ClientToServerEvents, ServerToClientEvents>;
type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function registerGameHandlers(io: GameIO, socket: GameSocket): void {
  socket.on('game:submitWord', ({ word }, ack) => {
    const roomCode = (socket as any).roomCode as string;
    const room = rooms.get(roomCode);
    if (!room) {
      ack({ success: false, error: 'Room not found' });
      return;
    }

    const result = room.submitWord(socket.id, word);
    ack(result);
  });

  socket.on('game:typing', ({ isTyping }) => {
    const roomCode = (socket as any).roomCode as string;
    if (!roomCode) return;
    socket.to(roomCode).emit('game:opponentTyping', { isTyping });
  });

  socket.on('game:usePowerUp', ({ type }) => {
    const roomCode = (socket as any).roomCode as string;
    const room = rooms.get(roomCode);
    if (!room) return;
    room.usePowerUp(socket.id, type);
  });

  socket.on('game:playAgain', () => {
    const roomCode = (socket as any).roomCode as string;
    const room = rooms.get(roomCode);
    if (!room) return;
    room.requestPlayAgain(socket.id);
  });

  socket.on('leaderboard:get', (ack) => {
    ack({ entries: leaderboard.getEntries() });
  });
}

export function handleDisconnect(io: GameIO, socket: GameSocket): void {
  const roomCode = (socket as any).roomCode as string;
  if (!roomCode) return;

  const room = rooms.get(roomCode);
  if (!room) return;

  room.handleDisconnect(socket.id);
  socket.to(roomCode).emit('room:playerLeft', { playerId: socket.id });

  // Cleanup empty rooms
  if (room.players.every(p => !p.isConnected || p.isAI)) {
    room.cleanup();
    rooms.delete(roomCode);
  }
}
