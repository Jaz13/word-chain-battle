import { useNavigate } from 'react-router-dom';
import { socket } from '../socket';
import { useGame } from '../context/GameContext';
import { Button } from '../components/shared/Button';

export function ResultsPage() {
  const navigate = useNavigate();
  const { state, dispatch } = useGame();
  const result = state.matchResult;
  const gs = state.gameState;

  if (!result || !gs) {
    return (
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '16px',
        minHeight: '100vh',
      }}>
        <p style={{ color: 'var(--text-muted)' }}>No match data available</p>
        <Button onClick={() => navigate('/')}>Back to Home</Button>
      </div>
    );
  }

  const myId = socket.id ?? '';
  const isWinner = result.winnerId === myId;
  const me = gs.players.find(p => p.id === myId);
  const opponent = gs.players.find(p => p.id !== myId);
  const myStats = result.stats[myId];
  const opponentStats = opponent ? result.stats[opponent.id] : null;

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
      {/* Result banner */}
      <div className="animate-slideUp" style={{ textAlign: 'center' }}>
        <div style={{
          fontSize: '4rem',
          marginBottom: '8px',
        }}>
          {isWinner ? '🏆' : '💔'}
        </div>
        <h1 style={{
          fontSize: '2.5rem',
          fontWeight: 900,
          color: isWinner ? 'var(--success)' : 'var(--danger)',
        }}>
          {isWinner ? 'VICTORY!' : 'DEFEAT'}
        </h1>
      </div>

      {/* Final scores */}
      <div style={{
        display: 'flex',
        gap: '16px',
        width: '100%',
      }}>
        {[me, opponent].filter(Boolean).map(player => {
          if (!player) return null;
          const isMe = player.id === socket.id;
          const score = result.finalScores[player.id] || 0;
          const wins = gs.round.results.filter(r => r.winnerId === player.id).length;

          return (
            <div key={player.id} style={{
              flex: 1,
              padding: '20px',
              borderRadius: 'var(--radius)',
              background: 'var(--bg-card)',
              textAlign: 'center',
              border: `2px solid ${result.winnerId === player.id ? 'var(--success)' : 'var(--border)'}`,
            }}>
              <div style={{
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '8px',
              }}>
                {player.nickname} {isMe ? '(You)' : ''}
              </div>
              <div style={{
                fontSize: '2.5rem',
                fontWeight: 900,
                fontFamily: 'var(--font-mono)',
                color: result.winnerId === player.id ? 'var(--success)' : 'var(--text-secondary)',
              }}>
                {score}
              </div>
              <div style={{
                fontSize: '0.85rem',
                color: 'var(--text-muted)',
                marginTop: '4px',
              }}>
                {wins} round{wins !== 1 ? 's' : ''} won
              </div>
            </div>
          );
        })}
      </div>

      {/* Round breakdown */}
      <div style={{
        width: '100%',
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius)',
        padding: '20px',
      }}>
        <h3 style={{ marginBottom: '12px', fontWeight: 700, fontSize: '1rem' }}>Round Results</h3>
        {gs.round.results.map((r, i) => (
          <div key={i} style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '8px 0',
            borderBottom: i < gs.round.results.length - 1 ? '1px solid var(--border)' : 'none',
          }}>
            <span style={{ color: 'var(--text-secondary)' }}>Round {r.roundNumber}</span>
            <span style={{
              fontWeight: 600,
              color: r.winnerId === socket.id ? 'var(--success)' : 'var(--danger)',
            }}>
              {r.winnerId === socket.id ? 'Won' : 'Lost'} ({r.reason})
            </span>
          </div>
        ))}
      </div>

      {/* Stats */}
      {myStats && (
        <div style={{
          width: '100%',
          background: 'var(--bg-card)',
          borderRadius: 'var(--radius)',
          padding: '20px',
        }}>
          <h3 style={{ marginBottom: '12px', fontWeight: 700, fontSize: '1rem' }}>Your Stats</h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
          }}>
            <StatItem label="Words Played" value={String(myStats.totalWords)} />
            <StatItem label="Longest Word" value={myStats.longestWord || '-'} />
            <StatItem label="Fastest Word" value={myStats.fastestWord.timeMs < Infinity ? `${(myStats.fastestWord.timeMs / 1000).toFixed(1)}s` : '-'} />
            <StatItem label="Best Score" value={myStats.highestScoringWord.score > 0 ? `${myStats.highestScoringWord.word} (${myStats.highestScoringWord.score})` : '-'} />
            <StatItem label="Best Streak" value={String(myStats.longestStreak)} />
            <StatItem label="Power-ups Used" value={String(myStats.powerUpsUsed)} />
          </div>
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
        <Button
          variant="secondary"
          size="lg"
          onClick={() => {
            dispatch({ type: 'RESET' });
            navigate('/');
          }}
          style={{ flex: 1 }}
        >
          Home
        </Button>
        <Button
          size="lg"
          onClick={() => {
            socket.emit('game:playAgain');
            navigate('/game');
          }}
          style={{ flex: 1 }}
        >
          Play Again
        </Button>
      </div>
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem', marginTop: '2px' }}>{value}</div>
    </div>
  );
}
