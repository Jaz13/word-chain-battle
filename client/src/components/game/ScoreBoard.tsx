import type { Player, RoundResult } from '../../../../shared/types';
import { socket } from '../../socket';

interface ScoreBoardProps {
  players: Player[];
  scores: Record<string, number>;
  roundResults: RoundResult[];
  currentTurnPlayerId: string | null;
  opponentTyping: boolean;
}

export function ScoreBoard({ players, scores, roundResults, currentTurnPlayerId, opponentTyping }: ScoreBoardProps) {
  return (
    <div style={{
      display: 'flex',
      gap: '16px',
      width: '100%',
    }}>
      {players.map((player) => {
        const isMe = player.id === socket.id;
        const isActive = player.id === currentTurnPlayerId;
        const wins = roundResults.filter(r => r.winnerId === player.id).length;

        return (
          <div
            key={player.id}
            style={{
              flex: 1,
              padding: '16px',
              borderRadius: 'var(--radius)',
              background: isActive ? 'var(--bg-card)' : 'var(--bg-secondary)',
              border: `2px solid ${isActive ? 'var(--accent)' : 'transparent'}`,
              boxShadow: isActive ? 'var(--shadow-glow)' : 'none',
              transition: 'all 0.3s ease',
            }}
          >
            {/* Name row */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '8px',
            }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: isMe ? 'var(--accent)' : 'var(--danger)',
              }} />
              <span style={{
                fontWeight: 700,
                fontSize: '0.95rem',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}>
                {player.nickname}
                {isMe ? ' (You)' : ''}
              </span>
              {player.isAI && (
                <span style={{
                  fontSize: '0.7rem',
                  padding: '2px 6px',
                  background: 'var(--border)',
                  borderRadius: '4px',
                  color: 'var(--text-muted)',
                }}>
                  AI
                </span>
              )}
            </div>

            {/* Score */}
            <div style={{
              fontSize: '2rem',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              color: isActive ? 'var(--accent-light)' : 'var(--text-primary)',
              lineHeight: 1,
            }}>
              {scores[player.id] || 0}
            </div>

            {/* Round wins */}
            <div style={{
              display: 'flex',
              gap: '4px',
              marginTop: '8px',
            }}>
              {Array.from({ length: Math.max(wins, 0) }).map((_, i) => (
                <div key={i} style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  background: 'var(--success)',
                }} />
              ))}
            </div>

            {/* Streak */}
            {player.streak >= 2 && (
              <div style={{
                marginTop: '6px',
                fontSize: '0.8rem',
                color: 'var(--warning)',
                fontWeight: 600,
              }}>
                {player.streak}x streak
              </div>
            )}

            {/* Typing indicator */}
            {!isMe && opponentTyping && isActive && (
              <div style={{
                marginTop: '6px',
                fontSize: '0.8rem',
                color: 'var(--text-muted)',
                fontStyle: 'italic',
              }}>
                typing...
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
