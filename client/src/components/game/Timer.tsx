import { useState, useEffect, useRef } from 'react';

interface TimerProps {
  duration: number; // ms
  isActive: boolean;
  onTick?: (remaining: number) => void;
}

export function Timer({ duration, isActive }: TimerProps) {
  const [remaining, setRemaining] = useState(duration);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    setRemaining(duration);
    startTimeRef.current = Date.now();
  }, [duration, isActive]);

  useEffect(() => {
    if (!isActive || duration <= 0) return;

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const left = Math.max(0, duration - elapsed);
      setRemaining(left);
    }, 50);

    return () => clearInterval(interval);
  }, [isActive, duration]);

  const progress = duration > 0 ? remaining / duration : 0;
  const seconds = Math.ceil(remaining / 1000);
  const isUrgent = remaining < 3000 && remaining > 0;
  const circumference = 2 * Math.PI * 45;
  const offset = circumference * (1 - progress);

  return (
    <div style={{
      position: 'relative',
      width: '120px',
      height: '120px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
        {/* Background circle */}
        <circle
          cx="60" cy="60" r="45"
          fill="none"
          stroke="var(--border)"
          strokeWidth="8"
        />
        {/* Progress circle */}
        <circle
          cx="60" cy="60" r="45"
          fill="none"
          stroke={isUrgent ? 'var(--danger)' : 'var(--accent)'}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 0.1s linear',
            filter: isUrgent ? 'drop-shadow(0 0 8px var(--danger))' : 'none',
          }}
        />
      </svg>
      <div style={{
        position: 'absolute',
        fontSize: isUrgent ? '2.5rem' : '2rem',
        fontWeight: 700,
        color: isUrgent ? 'var(--danger)' : 'var(--text-primary)',
        fontFamily: 'var(--font-mono)',
        animation: isUrgent ? 'pulse 0.5s ease infinite' : 'none',
      }}>
        {seconds}
      </div>
    </div>
  );
}
