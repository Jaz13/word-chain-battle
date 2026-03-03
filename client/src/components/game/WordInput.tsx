import { useState, useRef, useEffect } from 'react';
import { socket } from '../../socket';

interface WordInputProps {
  currentLetter: string;
  isMyTurn: boolean;
  disabled: boolean;
  error: string | null;
}

export function WordInput({ currentLetter, isMyTurn, disabled, error }: WordInputProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const typingRef = useRef(false);

  useEffect(() => {
    if (isMyTurn && inputRef.current) {
      inputRef.current.focus();
      setValue('');
    }
  }, [isMyTurn]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z]/g, '');
    setValue(val);

    // Typing indicator
    if (val.length > 0 && !typingRef.current) {
      typingRef.current = true;
      socket.emit('game:typing', { isTyping: true });
    } else if (val.length === 0 && typingRef.current) {
      typingRef.current = false;
      socket.emit('game:typing', { isTyping: false });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim() || !isMyTurn || disabled) return;

    socket.emit('game:submitWord', { word: value.trim() }, (res) => {
      if (res.success) {
        setValue('');
        typingRef.current = false;
      }
    });
  };

  const startsCorrectly = value.length === 0 || value[0] === currentLetter.toLowerCase();

  return (
    <form onSubmit={handleSubmit} style={{ width: '100%' }}>
      <div style={{
        display: 'flex',
        gap: '8px',
        alignItems: 'stretch',
      }}>
        {/* Letter prefix */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '52px',
          background: isMyTurn ? 'var(--accent)' : 'var(--border)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '1.4rem',
          fontWeight: 800,
          color: isMyTurn ? '#fff' : 'var(--text-muted)',
          fontFamily: 'var(--font-mono)',
          textTransform: 'uppercase',
          transition: 'all var(--transition)',
        }}>
          {currentLetter}
        </div>

        {/* Input */}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handleChange}
          disabled={!isMyTurn || disabled}
          placeholder={isMyTurn ? `Type a word starting with ${currentLetter.toUpperCase()}...` : 'Opponent\'s turn...'}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          style={{
            flex: 1,
            fontSize: '1.2rem',
            fontWeight: 600,
            letterSpacing: '0.03em',
            borderColor: error ? 'var(--danger)' : !startsCorrectly ? 'var(--warning)' : isMyTurn ? 'var(--accent)' : 'var(--border)',
            animation: error ? 'shake 0.4s ease' : 'none',
          }}
        />

        {/* Submit */}
        <button
          type="submit"
          disabled={!isMyTurn || disabled || !value.trim()}
          style={{
            padding: '12px 24px',
            background: isMyTurn && value.trim() ? 'var(--success)' : 'var(--border)',
            color: '#fff',
            borderRadius: 'var(--radius-sm)',
            fontWeight: 700,
            fontSize: '1rem',
            opacity: !isMyTurn || !value.trim() ? 0.5 : 1,
            cursor: !isMyTurn || !value.trim() ? 'not-allowed' : 'pointer',
          }}
        >
          Send
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="animate-fadeIn" style={{
          marginTop: '8px',
          color: 'var(--danger)',
          fontSize: '0.875rem',
          fontWeight: 500,
        }}>
          {error}
        </div>
      )}
    </form>
  );
}
