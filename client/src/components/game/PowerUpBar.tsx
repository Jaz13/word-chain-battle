import type { PowerUpInventory, PowerUpType } from '../../../../shared/types';
import { socket } from '../../socket';

interface PowerUpBarProps {
  inventory: PowerUpInventory;
  isMyTurn: boolean;
  enabled: boolean;
}

const POWER_UPS: { type: PowerUpType; label: string; icon: string; color: string; desc: string }[] = [
  { type: 'extraTime', label: '+5s', icon: '⏱', color: '#00b894', desc: 'Add 5 seconds' },
  { type: 'skipLetter', label: 'Skip', icon: '🔄', color: '#74b9ff', desc: 'Change letter' },
  { type: 'doublePoints', label: '2x', icon: '⚡', color: '#fdcb6e', desc: 'Double points' },
  { type: 'freeze', label: 'Freeze', icon: '❄️', color: '#a29bfe', desc: '-3s opponent' },
];

export function PowerUpBar({ inventory, isMyTurn, enabled }: PowerUpBarProps) {
  if (!enabled) return null;

  const handleUse = (type: PowerUpType) => {
    if (!isMyTurn || inventory[type] <= 0) return;
    socket.emit('game:usePowerUp', { type });
  };

  return (
    <div style={{
      display: 'flex',
      gap: '8px',
      justifyContent: 'center',
      padding: '8px 0',
    }}>
      {POWER_UPS.map(({ type, label, icon, color, desc }) => {
        const count = inventory[type];
        const canUse = isMyTurn && count > 0;

        return (
          <button
            key={type}
            onClick={() => handleUse(type)}
            disabled={!canUse}
            title={desc}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              background: canUse ? `${color}15` : 'var(--bg-secondary)',
              border: `2px solid ${canUse ? color : 'var(--border)'}`,
              cursor: canUse ? 'pointer' : 'not-allowed',
              opacity: count > 0 ? 1 : 0.3,
              transition: 'all var(--transition)',
              position: 'relative',
            }}
          >
            <span style={{ fontSize: '1.4rem' }}>{icon}</span>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              color: canUse ? color : 'var(--text-muted)',
              textTransform: 'uppercase',
            }}>
              {label}
            </span>
            {count > 0 && (
              <span style={{
                position: 'absolute',
                top: '-4px',
                right: '-4px',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                background: color,
                color: '#fff',
                fontSize: '0.7rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
