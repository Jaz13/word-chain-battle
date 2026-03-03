import { useEffect, useRef } from 'react';
import type { PlayedWord } from '../../../../shared/types';
import { socket } from '../../socket';

interface WordChainProps {
  words: PlayedWord[];
  currentLetter: string;
}

export function WordChain({ words, currentLetter }: WordChainProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [words.length]);

  return (
    <div style={{
      background: 'var(--bg-secondary)',
      borderRadius: 'var(--radius)',
      padding: '16px',
      flex: 1,
      minHeight: '200px',
      maxHeight: '400px',
      display: 'flex',
      flexDirection: 'column',
    }}>
      <div style={{
        fontSize: '0.75rem',
        textTransform: 'uppercase',
        letterSpacing: '0.1em',
        color: 'var(--text-muted)',
        marginBottom: '12px',
        fontWeight: 600,
      }}>
        Word Chain
      </div>

      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        {words.length === 0 ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: 'var(--text-muted)',
            fontStyle: 'italic',
          }}>
            Waiting for the first word...
          </div>
        ) : (
          words.map((pw, i) => (
            <div
              key={`${pw.word}-${i}`}
              className="animate-fadeIn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 12px',
                borderRadius: 'var(--radius-sm)',
                background: pw.playerId === socket.id ? 'rgba(108, 92, 231, 0.1)' : 'rgba(255,255,255,0.03)',
                borderLeft: `3px solid ${pw.playerId === socket.id ? 'var(--accent)' : 'var(--text-muted)'}`,
              }}
            >
              <span style={{
                fontWeight: 700,
                fontSize: '1.1rem',
                fontFamily: 'var(--font-mono)',
                letterSpacing: '0.05em',
              }}>
                {pw.word.split('').map((char, ci) => (
                  <span
                    key={ci}
                    style={{
                      color: ci === 0 || ci === pw.word.length - 1
                        ? 'var(--accent-light)'
                        : 'var(--text-primary)',
                    }}
                  >
                    {char}
                  </span>
                ))}
              </span>
              <span style={{
                marginLeft: 'auto',
                fontSize: '0.85rem',
                color: 'var(--success)',
                fontWeight: 600,
              }}>
                +{pw.score}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Next letter indicator */}
      <div style={{
        marginTop: '12px',
        padding: '10px',
        borderRadius: 'var(--radius-sm)',
        background: 'var(--bg-card)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
      }}>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Next word starts with
        </span>
        <span style={{
          fontSize: '1.5rem',
          fontWeight: 800,
          color: 'var(--accent)',
          fontFamily: 'var(--font-mono)',
          textTransform: 'uppercase',
          background: 'var(--accent-glow)',
          padding: '2px 12px',
          borderRadius: 'var(--radius-sm)',
        }}>
          {currentLetter}
        </span>
      </div>
    </div>
  );
}
