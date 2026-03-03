import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import { useGame } from '../context/GameContext';
import { Button } from '../components/shared/Button';

export function LobbyPage() {
  const navigate = useNavigate();
  const { state } = useGame();
  const gs = state.gameState;

  // Navigate to game when it starts
  useEffect(() => {
    if (gs?.phase === 'COUNTDOWN' || gs?.phase === 'TURN_ACTIVE') {
      navigate('/game');
    }
  }, [gs?.phase, navigate]);

  if (!gs) {
    return (
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
      }}>
        Connecting to room...
      </div>
    );
  }

  const me = gs.players.find(p => p.id === socket.id);
  const isHost = me?.isHost;

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      gap: '24px',
      minHeight: '100vh',
    }}>
      <h2 style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '1.5rem' }}>
        Game Lobby
      </h2>

      {/* Room code */}
      <div style={{
        background: 'var(--bg-card)',
        padding: '16px 32px',
        borderRadius: 'var(--radius)',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
          Room Code
        </div>
        <div style={{
          fontSize: '2.5rem',
          fontWeight: 900,
          letterSpacing: '0.3em',
          fontFamily: 'var(--font-mono)',
          color: 'var(--accent)',
        }}>
          {gs.roomCode}
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
          Share this code with a friend
        </div>
      </div>

      {/* Players */}
      <div style={{
        display: 'flex',
        gap: '16px',
        width: '100%',
        maxWidth: '500px',
      }}>
        {gs.players.map(player => (
          <div key={player.id} style={{
            flex: 1,
            padding: '20px',
            borderRadius: 'var(--radius)',
            background: 'var(--bg-card)',
            border: `2px solid ${player.isReady ? 'var(--success)' : 'var(--border)'}`,
            textAlign: 'center',
          }}>
            <div style={{
              fontSize: '2rem',
              marginBottom: '8px',
            }}>
              {player.id === socket.id ? '👤' : '🎮'}
            </div>
            <div style={{
              fontWeight: 700,
              fontSize: '1.1rem',
              color: 'var(--text-primary)',
            }}>
              {player.nickname}
              {player.isHost && (
                <span style={{ fontSize: '0.7rem', color: 'var(--warning)', marginLeft: '6px' }}>HOST</span>
              )}
            </div>
            <div style={{
              marginTop: '8px',
              fontSize: '0.85rem',
              fontWeight: 600,
              color: player.isReady ? 'var(--success)' : 'var(--text-muted)',
            }}>
              {player.isReady ? 'Ready' : 'Not Ready'}
            </div>
          </div>
        ))}

        {gs.players.length < 2 && (
          <div style={{
            flex: 1,
            padding: '20px',
            borderRadius: 'var(--radius)',
            background: 'var(--bg-secondary)',
            border: '2px dashed var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            fontStyle: 'italic',
          }}>
            Waiting for opponent...
          </div>
        )}
      </div>

      {/* Settings display */}
      <div style={{
        background: 'var(--bg-card)',
        padding: '16px',
        borderRadius: 'var(--radius)',
        width: '100%',
        maxWidth: '500px',
        display: 'flex',
        gap: '16px',
        justifyContent: 'center',
        flexWrap: 'wrap',
      }}>
        <Tag label="Timer" value={`${gs.settings.turnDuration}s`} />
        <Tag label="Rounds" value={`Best of ${gs.settings.totalRounds}`} />
        <Tag label="Categories" value={gs.settings.categoriesEnabled ? 'On' : 'Off'} />
        <Tag label="Power-ups" value={gs.settings.powerUpsEnabled ? 'On' : 'Off'} />
      </div>

      {/* Ready button */}
      <Button
        size="lg"
        variant={me?.isReady ? 'danger' : 'primary'}
        onClick={() => socket.emit('room:ready')}
      >
        {me?.isReady ? 'Cancel Ready' : 'Ready Up'}
      </Button>
    </div>
  );
}

function Tag({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{value}</div>
    </div>
  );
}
