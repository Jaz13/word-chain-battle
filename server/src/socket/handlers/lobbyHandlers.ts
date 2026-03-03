import type { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../../../../shared/types.js';
import { GameRoom } from '../../game/GameRoom.js';
import { generateRoomCode } from '../../utils/roomCode.js';

type GameIO = Server<ClientToServerEvents, ServerToClientEvents>;
type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

// Global room registry
export const rooms = new Map<string, GameRoom>();

export function registerLobbyHandlers(io: GameIO, socket: GameSocket): void {
  socket.on('room:create', ({ nickname, settings }) => {
    let roomCode = generateRoomCode();
    while (rooms.has(roomCode)) {
      roomCode = generateRoomCode();
    }

    const room = new GameRoom(io, roomCode, settings);
    room.addPlayer(socket.id, nickname, true);
    rooms.set(roomCode, room);

    socket.join(roomCode);
    (socket as any).roomCode = roomCode;
    (socket as any).nickname = nickname;

    socket.emit('room:created', { roomCode, state: room.getClientState() });
  });

  socket.on('room:join', ({ nickname, roomCode }) => {
    const code = roomCode.toUpperCase();
    const room = rooms.get(code);

    if (!room) {
      socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room not found' });
      return;
    }
    if (room.players.length >= 2) {
      socket.emit('error', { code: 'ROOM_FULL', message: 'Room is full' });
      return;
    }
    if (room.phase !== 'WAITING') {
      socket.emit('error', { code: 'GAME_IN_PROGRESS', message: 'Game already in progress' });
      return;
    }

    const player = room.addPlayer(socket.id, nickname, false);
    socket.join(code);
    (socket as any).roomCode = code;
    (socket as any).nickname = nickname;

    socket.emit('room:joined', { state: room.getClientState() });
    socket.to(code).emit('room:playerJoined', { player });

    // Auto-start if both ready
    if (room.canStart()) {
      room.startGame();
    }
  });

  socket.on('room:ready', () => {
    const roomCode = (socket as any).roomCode as string;
    const room = rooms.get(roomCode);
    if (!room) return;

    const isReady = room.setReady(socket.id);
    io.to(roomCode).emit('room:readyChanged', { playerId: socket.id, isReady });

    if (room.canStart()) {
      room.startGame();
    }
  });

  socket.on('room:settings', ({ settings }) => {
    const roomCode = (socket as any).roomCode as string;
    const room = rooms.get(roomCode);
    if (!room) return;

    const player = room.getPlayer(socket.id);
    if (!player?.isHost) return;

    room.updateSettings(settings);
    io.to(roomCode).emit('room:settingsUpdated', { settings });
  });

  socket.on('room:chat', ({ message }) => {
    const roomCode = (socket as any).roomCode as string;
    const nickname = (socket as any).nickname as string;
    if (!roomCode || !nickname) return;

    io.to(roomCode).emit('room:chatMessage', {
      nickname,
      message: message.slice(0, 200),
      timestamp: Date.now(),
    });
  });

  socket.on('room:startSolo', ({ nickname, difficulty, settings }) => {
    let roomCode = generateRoomCode();
    while (rooms.has(roomCode)) {
      roomCode = generateRoomCode();
    }

    const room = new GameRoom(io, roomCode, settings);
    room.addPlayer(socket.id, nickname, true);
    rooms.set(roomCode, room);

    socket.join(roomCode);
    (socket as any).roomCode = roomCode;
    (socket as any).nickname = nickname;

    room.startSolo(difficulty);
  });
}
