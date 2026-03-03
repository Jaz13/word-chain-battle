import { type ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({ variant = 'primary', size = 'md', className, children, ...props }: ButtonProps) {
  return (
    <button
      className={clsx('btn', `btn-${variant}`, `btn-${size}`, className)}
      {...props}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        fontWeight: 600,
        borderRadius: 'var(--radius-sm)',
        transition: 'all var(--transition)',
        ...(variant === 'primary' && {
          background: 'linear-gradient(135deg, var(--accent), #8b5cf6)',
          color: '#fff',
          padding: size === 'sm' ? '8px 16px' : size === 'lg' ? '16px 32px' : '12px 24px',
          fontSize: size === 'sm' ? '0.875rem' : size === 'lg' ? '1.125rem' : '1rem',
        }),
        ...(variant === 'secondary' && {
          background: 'var(--bg-card)',
          color: 'var(--text-primary)',
          border: '2px solid var(--border)',
          padding: size === 'sm' ? '6px 14px' : size === 'lg' ? '14px 30px' : '10px 22px',
          fontSize: size === 'sm' ? '0.875rem' : size === 'lg' ? '1.125rem' : '1rem',
        }),
        ...(variant === 'danger' && {
          background: 'var(--danger)',
          color: '#fff',
          padding: size === 'sm' ? '8px 16px' : size === 'lg' ? '16px 32px' : '12px 24px',
          fontSize: size === 'sm' ? '0.875rem' : size === 'lg' ? '1.125rem' : '1rem',
        }),
        ...(variant === 'ghost' && {
          background: 'transparent',
          color: 'var(--text-secondary)',
          padding: size === 'sm' ? '8px 16px' : size === 'lg' ? '16px 32px' : '12px 24px',
          fontSize: size === 'sm' ? '0.875rem' : size === 'lg' ? '1.125rem' : '1rem',
        }),
        opacity: props.disabled ? 0.5 : 1,
        cursor: props.disabled ? 'not-allowed' : 'pointer',
        ...props.style,
      }}
    >
      {children}
    </button>
  );
}
