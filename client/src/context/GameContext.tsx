import { createContext, useContext, useReducer, type ReactNode } from 'react';
import type { GameState, Player, RoomSettings, ScoreBreakdown, PlayedWord, MatchStats } from '../../../shared/types';

interface UIState {
  nickname: string;
  roomCode: string;
  gameState: GameState | null;
  isConnected: boolean;
  opponentTyping: boolean;
  lastScoreBreakdown: ScoreBreakdown | null;
  countdown: number | null;
  error: string | null;
  matchResult: {
    winnerId: string;
    finalScores: Record<string, number>;
    stats: Record<string, MatchStats>;
  } | null;
}

type Action =
  | { type: 'SET_NICKNAME'; nickname: string }
  | { type: 'SET_ROOM_CODE'; roomCode: string }
  | { type: 'SET_GAME_STATE'; state: GameState }
  | { type: 'SET_CONNECTED'; connected: boolean }
  | { type: 'SET_OPPONENT_TYPING'; typing: boolean }
  | { type: 'SET_COUNTDOWN'; count: number | null }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'WORD_ACCEPTED'; data: { word: string; playerId: string; scoreBreakdown: ScoreBreakdown; chain: PlayedWord[]; scores: Record<string, number>; streak: number } }
  | { type: 'WORD_REJECTED'; data: { word: string; reason: string } }
  | { type: 'TURN_START'; data: { playerId: string; letter: string; duration: number } }
  | { type: 'ROUND_END'; data: { roundNumber: number; winnerId: string; scores: Record<string, number>; reason: string } }
  | { type: 'MATCH_END'; data: { winnerId: string; finalScores: Record<string, number>; stats: Record<string, MatchStats> } }
  | { type: 'PLAYER_JOINED'; player: Player }
  | { type: 'PLAYER_LEFT'; playerId: string }
  | { type: 'READY_CHANGED'; playerId: string; isReady: boolean }
  | { type: 'SETTINGS_UPDATED'; settings: RoomSettings }
  | { type: 'RESET' };

const initialState: UIState = {
  nickname: '',
  roomCode: '',
  gameState: null,
  isConnected: false,
  opponentTyping: false,
  lastScoreBreakdown: null,
  countdown: null,
  error: null,
  matchResult: null,
};

function reducer(state: UIState, action: Action): UIState {
  switch (action.type) {
    case 'SET_NICKNAME':
      return { ...state, nickname: action.nickname };
    case 'SET_ROOM_CODE':
      return { ...state, roomCode: action.roomCode };
    case 'SET_GAME_STATE':
      return { ...state, gameState: action.state, error: null, matchResult: null };
    case 'SET_CONNECTED':
      return { ...state, isConnected: action.connected };
    case 'SET_OPPONENT_TYPING':
      return { ...state, opponentTyping: action.typing };
    case 'SET_COUNTDOWN':
      return { ...state, countdown: action.count };
    case 'SET_ERROR':
      return { ...state, error: action.error };
    case 'WORD_ACCEPTED': {
      if (!state.gameState) return state;
      return {
        ...state,
        lastScoreBreakdown: action.data.scoreBreakdown,
        gameState: {
          ...state.gameState,
          wordChain: action.data.chain,
          currentLetter: action.data.word[action.data.word.length - 1],
          round: { ...state.gameState.round, scores: action.data.scores },
          players: state.gameState.players.map(p =>
            p.id === action.data.playerId ? { ...p, streak: action.data.streak } : p
          ),
        },
      };
    }
    case 'TURN_START': {
      if (!state.gameState) return state;
      return {
        ...state,
        opponentTyping: false,
        gameState: {
          ...state.gameState,
          phase: 'TURN_ACTIVE',
          currentTurnPlayerId: action.data.playerId,
          currentLetter: action.data.letter,
          timer: { duration: action.data.duration, remaining: action.data.duration },
        },
      };
    }
    case 'ROUND_END': {
      if (!state.gameState) return state;
      return {
        ...state,
        gameState: {
          ...state.gameState,
          phase: 'ROUND_END',
          round: {
            ...state.gameState.round,
            scores: action.data.scores,
            results: [...state.gameState.round.results, {
              roundNumber: action.data.roundNumber,
              winnerId: action.data.winnerId,
              scores: action.data.scores,
              reason: action.data.reason as any,
            }],
          },
        },
      };
    }
    case 'MATCH_END':
      return {
        ...state,
        matchResult: action.data,
        gameState: state.gameState ? { ...state.gameState, phase: 'MATCH_END' } : null,
      };
    case 'PLAYER_JOINED': {
      if (!state.gameState) return state;
      return {
        ...state,
        gameState: {
          ...state.gameState,
          players: [...state.gameState.players, action.player],
        },
      };
    }
    case 'PLAYER_LEFT': {
      if (!state.gameState) return state;
      return {
        ...state,
        gameState: {
          ...state.gameState,
          players: state.gameState.players.filter(p => p.id !== action.playerId),
        },
      };
    }
    case 'READY_CHANGED': {
      if (!state.gameState) return state;
      return {
        ...state,
        gameState: {
          ...state.gameState,
          players: state.gameState.players.map(p =>
            p.id === action.playerId ? { ...p, isReady: action.isReady } : p
          ),
        },
      };
    }
    case 'SETTINGS_UPDATED': {
      if (!state.gameState) return state;
      return {
        ...state,
        gameState: { ...state.gameState, settings: action.settings },
      };
    }
    case 'RESET':
      return { ...initialState, nickname: state.nickname };
    default:
      return state;
  }
}

const GameContext = createContext<{
  state: UIState;
  dispatch: React.Dispatch<Action>;
} | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
