import { useNavigate } from 'react-router-dom';
import { Button } from '../components/shared/Button';

export function HowToPlayPage() {
  const navigate = useNavigate();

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
      <h1 style={{ fontSize: '2rem', fontWeight: 900 }}>How to Play</h1>

      <Section title="The Basics">
        <p>Word Chain Battle is a fast-paced word game where players take turns typing words.</p>
        <p><strong>The Rule:</strong> Each word must start with the last letter of the previous word.</p>
        <p>Example: <Code>apple</Code> → <Code>elephant</Code> → <Code>tiger</Code> → <Code>rabbit</Code></p>
      </Section>

      <Section title="Gameplay">
        <ul>
          <li>You have a limited time per turn (10, 15, or 20 seconds)</li>
          <li>Words must be real English words</li>
          <li>No repeating words already played in the round</li>
          <li>If your timer runs out, you lose the round</li>
          <li>3 consecutive invalid words = round loss</li>
        </ul>
      </Section>

      <Section title="Scoring">
        <ul>
          <li><strong>Base:</strong> 10 points per word</li>
          <li><strong>Length bonus:</strong> +5 per letter beyond 3</li>
          <li><strong>Speed bonus:</strong> Up to +20 for fast answers</li>
          <li><strong>Streak bonus:</strong> Up to +25 for consecutive correct words</li>
          <li><strong>Category bonus:</strong> +15 during category rounds</li>
        </ul>
      </Section>

      <Section title="Power-Ups">
        <p>Each player gets 1 of each power-up per round:</p>
        <ul>
          <li><strong>+5s:</strong> Add 5 seconds to your timer</li>
          <li><strong>Skip:</strong> Change the required starting letter</li>
          <li><strong>2x:</strong> Double points on your next word</li>
          <li><strong>Freeze:</strong> Remove 3 seconds from opponent's next turn</li>
        </ul>
      </Section>

      <Section title="Categories">
        <p>Random category challenges may appear during the game!</p>
        <p>Categories include: Animals, Countries, Food, and Sports.</p>
        <p>Playing words in the active category earns bonus points.</p>
      </Section>

      <Section title="Winning">
        <p>Matches are best of 3 or 5 rounds. Win the majority to claim victory!</p>
      </Section>

      <Button variant="primary" size="lg" onClick={() => navigate('/')}>
        Let's Play!
      </Button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      width: '100%',
      background: 'var(--bg-card)',
      borderRadius: 'var(--radius)',
      padding: '20px',
    }}>
      <h3 style={{ marginBottom: '10px', fontWeight: 700, color: 'var(--accent-light)' }}>{title}</h3>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        color: 'var(--text-secondary)',
        lineHeight: 1.6,
      }}>
        {children}
      </div>
    </div>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return (
    <span style={{
      fontFamily: 'var(--font-mono)',
      background: 'var(--bg-secondary)',
      padding: '2px 8px',
      borderRadius: '4px',
      fontWeight: 600,
      color: 'var(--accent-light)',
    }}>
      {children}
    </span>
  );
}
