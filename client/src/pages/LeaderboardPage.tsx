import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import { Button } from '../components/shared/Button';
import type { LeaderboardEntry } from '../../../shared/types';

export function LeaderboardPage() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    socket.emit('leaderboard:get', (data) => {
      setEntries(data.entries);
      setLoading(false);
    });
  }, []);

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '40px 24px',
      gap: '24px',
      minHeight: '100vh',
      maxWidth: '600px',
      margin: '0 auto',
      width: '100%',
    }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 900 }}>Leaderboard</h1>

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
      ) : entries.length === 0 ? (
        <div style={{
          padding: '40px',
          textAlign: 'center',
          color: 'var(--text-muted)',
        }}>
          <p style={{ fontSize: '3rem', marginBottom: '12px' }}>🏆</p>
          <p>No games played yet. Be the first!</p>
        </div>
      ) : (
        <div style={{
          width: '100%',
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '40px 1fr 80px 80px 80px',
            padding: '12px 16px',
            borderBottom: '2px solid var(--border)',
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
            fontWeight: 700,
          }}>
            <span>#</span>
            <span>Player</span>
            <span style={{ textAlign: 'center' }}>Wins</span>
            <span style={{ textAlign: 'center' }}>Games</span>
            <span style={{ textAlign: 'center' }}>Best</span>
          </div>

          {/* Rows */}
          {entries.map((entry, i) => (
            <div key={entry.nickname} style={{
              display: 'grid',
              gridTemplateColumns: '40px 1fr 80px 80px 80px',
              padding: '12px 16px',
              borderBottom: '1px solid var(--border)',
              alignItems: 'center',
            }}>
              <span style={{
                fontWeight: 700,
                color: i < 3 ? 'var(--warning)' : 'var(--text-muted)',
                fontSize: i < 3 ? '1.1rem' : '0.9rem',
              }}>
                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
              </span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {entry.nickname}
              </span>
              <span style={{ textAlign: 'center', fontWeight: 700, color: 'var(--success)' }}>
                {entry.wins}
              </span>
              <span style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                {entry.gamesPlayed}
              </span>
              <span style={{
                textAlign: 'center',
                fontWeight: 600,
                fontFamily: 'var(--font-mono)',
                color: 'var(--accent-light)',
              }}>
                {entry.bestScore}
              </span>
            </div>
          ))}
        </div>
      )}

      <Button variant="ghost" onClick={() => navigate('/')}>
        Back to Home
      </Button>
    </div>
  );
}
