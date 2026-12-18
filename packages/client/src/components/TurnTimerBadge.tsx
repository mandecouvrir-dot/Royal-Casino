import React from 'react';
import { Clock } from 'lucide-react';

interface TurnTimerBadgeProps {
  secondsLeft: number;
  maxSeconds: number;
  label?: string;
}

export const TurnTimerBadge: React.FC<TurnTimerBadgeProps> = ({
  secondsLeft,
  maxSeconds,
  label = 'Your Turn',
}) => {
  const pct = Math.max(0, Math.min(100, (secondsLeft / maxSeconds) * 100));
  const isUrgent = secondsLeft <= 4;
  const isWarn = secondsLeft <= 7 && secondsLeft > 4;
  const color = isUrgent ? '#ef4444' : isWarn ? '#f59e0b' : '#4ade80';

  return (
    <div
      className={isUrgent ? 'animate-shake' : ''}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '6px 14px',
        borderRadius: 999,
        background: 'rgba(15, 23, 42, 0.88)',
        border: `1.5px solid ${color}`,
        boxShadow: isUrgent ? '0 0 18px rgba(239,68,68,0.55)' : '0 4px 14px rgba(0,0,0,0.45)',
      }}
    >
      <Clock size={15} color={color} />
      <span style={{ fontSize: 12, fontWeight: 800, color: '#f8fafc' }}>{label}:</span>
      <span style={{ fontSize: 14, fontWeight: 900, color, minWidth: 26, textAlign: 'right' }}>
        {secondsLeft}s
      </span>
      <div
        style={{
          width: 68,
          height: 6,
          borderRadius: 999,
          background: 'rgba(255,255,255,0.14)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            background: color,
            transition: 'width 0.35s linear, background 0.2s ease',
          }}
        />
      </div>
    </div>
  );
};
