import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import { useGame } from '../context/GameContext';
import { Timer } from '../components/game/Timer';
import { WordChain } from '../components/game/WordChain';
import { WordInput } from '../components/game/WordInput';
import { ScoreBoard } from '../components/game/ScoreBoard';
import { PowerUpBar } from '../components/game/PowerUpBar';

export function GamePage() {
  const navigate = useNavigate();
  const { state, dispatch } = useGame();
  const gs = state.gameState;

  // Navigate to results when match ends
  useEffect(() => {
    if (gs?.phase === 'MATCH_END') {
      const timer = setTimeout(() => navigate('/results'), 2000);
      return () => clearTimeout(timer);
    }
  }, [gs?.phase, navigate]);

  // Safety: auto-clear countdown after 5 seconds in case server event is missed
  useEffect(() => {
    if (state.countdown !== null && state.countdown > 0) {
      const safety = setTimeout(() => {
        dispatch({ type: 'SET_COUNTDOWN', count: null });
      }, 5000);
      return () => clearTimeout(safety);
    }
  }, [state.countdown, dispatch]);

  // Clear countdown when game phase changes to TURN_ACTIVE
  useEffect(() => {
    if (gs?.phase === 'TURN_ACTIVE' && state.countdown !== null) {
      dispatch({ type: 'SET_COUNTDOWN', count: null });
    }
  }, [gs?.phase, state.countdown, dispatch]);

  if (!gs) {
    return (
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
        minHeight: '100vh',
      }}>
        Loading game...
      </div>
    );
  }

  const myId = socket.id ?? '';
  const isMyTurn = gs.currentTurnPlayerId === myId;
  const myPowerUps = gs.powerUps[myId] || { extraTime: 0, skipLetter: 0, doublePoints: 0, freeze: 0 };

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      minHeight: '100vh',
      maxWidth: '700px',
      margin: '0 auto',
      width: '100%',
      padding: '16px',
      gap: '12px',
      position: 'relative',
    }}>
      {/* Header: Round info */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 0',
      }}>
        <span style={{
          fontSize: '0.85rem',
          color: 'var(--text-muted)',
          fontWeight: 600,
        }}>
          Round {gs.round.number} of {gs.round.totalRounds}
        </span>

        {/* Category banner */}
        {gs.category.active && (
          <div className="animate-fadeIn" style={{
            padding: '4px 12px',
            background: 'var(--warning)',
            color: '#000',
            borderRadius: '20px',
            fontSize: '0.8rem',
            fontWeight: 700,
            textTransform: 'capitalize',
          }}>
            {gs.category.name} ({gs.category.wordsRemaining} left)
          </div>
        )}

        <span style={{
          fontSize: '0.85rem',
          color: isMyTurn ? 'var(--success)' : 'var(--text-muted)',
          fontWeight: 600,
        }}>
          {isMyTurn ? 'Your turn' : "Opponent's turn"}
        </span>
      </div>

      {/* Countdown overlay */}
      {state.countdown !== null && state.countdown > 0 && (
        <div style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.7)',
          zIndex: 100,
        }}>
          <div key={state.countdown} style={{
            fontSize: '8rem',
            fontWeight: 900,
            color: 'var(--accent)',
            animation: 'countdownPop 0.8s ease',
            fontFamily: 'var(--font-mono)',
          }}>
            {state.countdown}
          </div>
        </div>
      )}

      {/* Round end overlay */}
      {gs.phase === 'ROUND_END' && gs.round.results.length > 0 && (
        <div className="animate-fadeIn" style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.7)',
          zIndex: 100,
        }}>
          <div style={{
            background: 'var(--bg-card)',
            padding: '40px',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
          }}>
            <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>
              Round {gs.round.results[gs.round.results.length - 1].roundNumber} Complete
            </h2>
            <p style={{
              fontSize: '1.2rem',
              color: gs.round.results[gs.round.results.length - 1].winnerId === socket.id
                ? 'var(--success)' : 'var(--danger)',
              fontWeight: 700,
            }}>
              {gs.round.results[gs.round.results.length - 1].winnerId === socket.id
                ? 'You won this round!' : 'You lost this round'}
            </p>
            <p style={{ color: 'var(--text-muted)', marginTop: '8px' }}>
              Next round starting...
            </p>
          </div>
        </div>
      )}

      {/* Match end overlay */}
      {gs.phase === 'MATCH_END' && state.matchResult && (
        <div className="animate-fadeIn" style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0,0,0,0.7)',
          zIndex: 100,
        }}>
          <div style={{
            background: 'var(--bg-card)',
            padding: '40px',
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center',
          }}>
            <h2 style={{
              fontSize: '2rem',
              color: state.matchResult.winnerId === socket.id ? 'var(--success)' : 'var(--danger)',
              fontWeight: 900,
            }}>
              {state.matchResult.winnerId === socket.id ? 'VICTORY!' : 'DEFEAT'}
            </h2>
          </div>
        </div>
      )}

      {/* Scoreboard */}
      <ScoreBoard
        players={gs.players}
        scores={gs.round.scores}
        roundResults={gs.round.results}
        currentTurnPlayerId={gs.currentTurnPlayerId}
        opponentTyping={state.opponentTyping}
      />

      {/* Timer + Word chain */}
      <div style={{
        display: 'flex',
        gap: '16px',
        flex: 1,
        minHeight: 0,
      }}>
        {/* Timer */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
        }}>
          <Timer
            duration={gs.timer.duration}
            isActive={gs.phase === 'TURN_ACTIVE'}
          />
        </div>

        {/* Word chain */}
        <WordChain
          words={gs.wordChain}
          currentLetter={gs.currentLetter}
        />
      </div>

      {/* Power-up bar */}
      <PowerUpBar
        inventory={myPowerUps}
        isMyTurn={isMyTurn}
        enabled={gs.settings.powerUpsEnabled}
      />

      {/* Word input */}
      <WordInput
        currentLetter={gs.currentLetter}
        isMyTurn={isMyTurn && gs.phase === 'TURN_ACTIVE'}
        disabled={gs.phase !== 'TURN_ACTIVE'}
        error={state.error}
      />
    </div>
  );
}
