import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import { useGame } from '../context/GameContext';
import { Button } from '../components/shared/Button';
import type { Difficulty, RoomSettings } from '../../../shared/types';

const DEFAULT_SETTINGS: RoomSettings = {
  turnDuration: 15,
  totalRounds: 3,
  categoriesEnabled: true,
  powerUpsEnabled: true,
};

export function HomePage() {
  const navigate = useNavigate();
  const { state, dispatch } = useGame();
  const [nickname, setNickname] = useState(state.nickname || '');
  const [joinCode, setJoinCode] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [mode, setMode] = useState<'menu' | 'solo' | 'create' | 'join'>('menu');
  const [settings, setSettings] = useState<RoomSettings>(DEFAULT_SETTINGS);

  const handleSolo = () => {
    if (!nickname.trim()) return;
    dispatch({ type: 'SET_NICKNAME', nickname: nickname.trim() });
    socket.emit('room:startSolo', {
      nickname: nickname.trim(),
      difficulty,
      settings,
    });
    navigate('/game');
  };

  const handleCreate = () => {
    if (!nickname.trim()) return;
    dispatch({ type: 'SET_NICKNAME', nickname: nickname.trim() });
    socket.emit('room:create', {
      nickname: nickname.trim(),
      settings,
    });
    navigate('/lobby');
  };

  const handleJoin = () => {
    if (!nickname.trim() || !joinCode.trim()) return;
    dispatch({ type: 'SET_NICKNAME', nickname: nickname.trim() });
    socket.emit('room:join', {
      nickname: nickname.trim(),
      roomCode: joinCode.trim().toUpperCase(),
    });
    navigate('/lobby');
  };

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      gap: '32px',
      minHeight: '100vh',
    }}>
      {/* Logo / Title */}
      <div style={{ textAlign: 'center' }}>
        <h1 style={{
          fontSize: '3rem',
          fontWeight: 900,
          background: 'linear-gradient(135deg, var(--accent), #a29bfe, var(--success))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          lineHeight: 1.1,
        }}>
          Word Chain
        </h1>
        <h2 style={{
          fontSize: '1.5rem',
          fontWeight: 300,
          color: 'var(--text-secondary)',
          marginTop: '4px',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
        }}>
          Battle
        </h2>
      </div>

      {/* Connection indicator */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '0.8rem',
        color: state.isConnected ? 'var(--success)' : 'var(--danger)',
      }}>
        <div style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: state.isConnected ? 'var(--success)' : 'var(--danger)',
        }} />
        {state.isConnected ? 'Connected' : 'Connecting...'}
      </div>

      {/* Nickname input (always visible) */}
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <input
          type="text"
          value={nickname}
          onChange={e => setNickname(e.target.value)}
          placeholder="Enter your nickname..."
          maxLength={20}
          style={{
            width: '100%',
            textAlign: 'center',
            fontSize: '1.2rem',
            fontWeight: 600,
          }}
        />
      </div>

      {/* Mode selection */}
      {mode === 'menu' && (
        <div className="animate-fadeIn" style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          width: '100%',
          maxWidth: '400px',
        }}>
          <Button size="lg" onClick={() => setMode('solo')} disabled={!nickname.trim()}>
            Play Solo vs AI
          </Button>
          <Button size="lg" variant="secondary" onClick={() => setMode('create')} disabled={!nickname.trim()}>
            Create Room
          </Button>
          <Button size="lg" variant="secondary" onClick={() => setMode('join')} disabled={!nickname.trim()}>
            Join Room
          </Button>
          <Button size="lg" variant="ghost" onClick={() => navigate('/leaderboard')}>
            Leaderboard
          </Button>
          <Button size="lg" variant="ghost" onClick={() => navigate('/how-to-play')}>
            How to Play
          </Button>
        </div>
      )}

      {/* Solo setup */}
      {mode === 'solo' && (
        <div className="animate-fadeIn" style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '100%',
          maxWidth: '400px',
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: 'var(--radius)',
        }}>
          <h3 style={{ color: 'var(--text-primary)', fontWeight: 700 }}>AI Difficulty</h3>
          <div style={{ display: 'flex', gap: '8px' }}>
            {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  background: difficulty === d ? 'var(--accent)' : 'var(--bg-secondary)',
                  color: difficulty === d ? '#fff' : 'var(--text-secondary)',
                  fontWeight: 600,
                  textTransform: 'capitalize',
                  border: `2px solid ${difficulty === d ? 'var(--accent)' : 'var(--border)'}`,
                }}
              >
                {d}
              </button>
            ))}
          </div>

          <SettingsPanel settings={settings} onChange={setSettings} />

          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="ghost" onClick={() => setMode('menu')}>Back</Button>
            <Button size="lg" onClick={handleSolo} style={{ flex: 1 }}>Start Game</Button>
          </div>
        </div>
      )}

      {/* Create room */}
      {mode === 'create' && (
        <div className="animate-fadeIn" style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '100%',
          maxWidth: '400px',
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: 'var(--radius)',
        }}>
          <h3 style={{ color: 'var(--text-primary)', fontWeight: 700 }}>Room Settings</h3>
          <SettingsPanel settings={settings} onChange={setSettings} />
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="ghost" onClick={() => setMode('menu')}>Back</Button>
            <Button size="lg" onClick={handleCreate} style={{ flex: 1 }}>Create Room</Button>
          </div>
        </div>
      )}

      {/* Join room */}
      {mode === 'join' && (
        <div className="animate-fadeIn" style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '100%',
          maxWidth: '400px',
          background: 'var(--bg-card)',
          padding: '24px',
          borderRadius: 'var(--radius)',
        }}>
          <h3 style={{ color: 'var(--text-primary)', fontWeight: 700 }}>Join Room</h3>
          <input
            type="text"
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Enter room code..."
            maxLength={4}
            style={{
              textAlign: 'center',
              fontSize: '1.8rem',
              fontWeight: 800,
              letterSpacing: '0.3em',
              fontFamily: 'var(--font-mono)',
            }}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button variant="ghost" onClick={() => setMode('menu')}>Back</Button>
            <Button size="lg" onClick={handleJoin} disabled={joinCode.length < 4} style={{ flex: 1 }}>
              Join
            </Button>
          </div>
        </div>
      )}

      {/* Error */}
      {state.error && (
        <div className="animate-shake" style={{
          padding: '12px 20px',
          background: 'var(--danger-glow)',
          borderRadius: 'var(--radius-sm)',
          color: 'var(--danger)',
          fontWeight: 500,
        }}>
          {state.error}
        </div>
      )}
    </div>
  );
}

function SettingsPanel({ settings, onChange }: { settings: RoomSettings; onChange: (s: RoomSettings) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Turn duration */}
      <div>
        <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
          Turn Duration
        </label>
        <div style={{ display: 'flex', gap: '6px' }}>
          {([10, 15, 20] as const).map(d => (
            <button
              key={d}
              onClick={() => onChange({ ...settings, turnDuration: d })}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: 'var(--radius-sm)',
                background: settings.turnDuration === d ? 'var(--accent)' : 'var(--bg-input)',
                color: settings.turnDuration === d ? '#fff' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '0.9rem',
                border: 'none',
              }}
            >
              {d}s
            </button>
          ))}
        </div>
      </div>

      {/* Rounds */}
      <div>
        <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
          Best of
        </label>
        <div style={{ display: 'flex', gap: '6px' }}>
          {([3, 5] as const).map(r => (
            <button
              key={r}
              onClick={() => onChange({ ...settings, totalRounds: r })}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: 'var(--radius-sm)',
                background: settings.totalRounds === r ? 'var(--accent)' : 'var(--bg-input)',
                color: settings.totalRounds === r ? '#fff' : 'var(--text-secondary)',
                fontWeight: 600,
                border: 'none',
              }}
            >
              {r} rounds
            </button>
          ))}
        </div>
      </div>

      {/* Toggles */}
      <div style={{ display: 'flex', gap: '12px' }}>
        <label style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.9rem',
          color: 'var(--text-secondary)',
          cursor: 'pointer',
        }}>
          <input
            type="checkbox"
            checked={settings.categoriesEnabled}
            onChange={e => onChange({ ...settings, categoriesEnabled: e.target.checked })}
            style={{ width: '18px', height: '18px', accentColor: 'var(--accent)' }}
          />
          Categories
        </label>
        <label style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.9rem',
          color: 'var(--text-secondary)',
          cursor: 'pointer',
        }}>
          <input
            type="checkbox"
            checked={settings.powerUpsEnabled}
            onChange={e => onChange({ ...settings, powerUpsEnabled: e.target.checked })}
            style={{ width: '18px', height: '18px', accentColor: 'var(--accent)' }}
          />
          Power-ups
        </label>
      </div>
    </div>
  );
}
