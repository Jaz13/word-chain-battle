import { useEffect } from 'react';
import { socket } from '../socket';
import { useGame } from '../context/GameContext';

export function useSocket() {
  const { dispatch } = useGame();

  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    socket.on('connect', () => {
      dispatch({ type: 'SET_CONNECTED', connected: true });
    });

    socket.on('disconnect', () => {
      dispatch({ type: 'SET_CONNECTED', connected: false });
    });

    socket.on('room:created', ({ roomCode, state }) => {
      dispatch({ type: 'SET_ROOM_CODE', roomCode });
      dispatch({ type: 'SET_GAME_STATE', state });
    });

    socket.on('room:joined', ({ state }) => {
      dispatch({ type: 'SET_ROOM_CODE', roomCode: state.roomCode });
      dispatch({ type: 'SET_GAME_STATE', state });
    });

    socket.on('room:playerJoined', ({ player }) => {
      dispatch({ type: 'PLAYER_JOINED', player });
    });

    socket.on('room:playerLeft', ({ playerId }) => {
      dispatch({ type: 'PLAYER_LEFT', playerId });
    });

    socket.on('room:readyChanged', ({ playerId, isReady }) => {
      dispatch({ type: 'READY_CHANGED', playerId, isReady });
    });

    socket.on('room:settingsUpdated', ({ settings }) => {
      dispatch({ type: 'SETTINGS_UPDATED', settings });
    });

    socket.on('game:countdown', ({ count }) => {
      dispatch({ type: 'SET_COUNTDOWN', count: count > 0 ? count : null });
    });

    socket.on('game:started', ({ state }) => {
      dispatch({ type: 'SET_GAME_STATE', state });
    });

    socket.on('game:turnStart', (data) => {
      dispatch({ type: 'TURN_START', data });
    });

    socket.on('game:wordAccepted', (data) => {
      dispatch({ type: 'WORD_ACCEPTED', data });
    });

    socket.on('game:wordRejected', (data) => {
      dispatch({ type: 'SET_ERROR', error: data.reason });
      setTimeout(() => dispatch({ type: 'SET_ERROR', error: null }), 2000);
    });

    socket.on('game:opponentTyping', ({ isTyping }) => {
      dispatch({ type: 'SET_OPPONENT_TYPING', typing: isTyping });
    });

    socket.on('game:turnTimeout', () => {
      // Handled by roundEnd
    });

    socket.on('game:roundEnd', (data) => {
      dispatch({ type: 'ROUND_END', data });
    });

    socket.on('game:matchEnd', (data) => {
      dispatch({ type: 'MATCH_END', data });
    });

    socket.on('game:stateSync', ({ state }) => {
      dispatch({ type: 'SET_GAME_STATE', state });
    });

    socket.on('error', ({ message }) => {
      dispatch({ type: 'SET_ERROR', error: message });
    });

    return () => {
      socket.removeAllListeners();
    };
  }, [dispatch]);
}
