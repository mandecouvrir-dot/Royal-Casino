import React from 'react';

export interface WinPayline {
  points: Array<[number, number]>; // [col, row]
  color?: string;
}

interface WinPaylineOverlayProps {
  cols: number;
  rows: number;
  lines: WinPayline[];
  winAmount: number;
  isBigWin?: boolean;
}

/**
 * Glowing animated payline laser/lightning connector drawn directly over the slot reel grid
 * connecting winning symbols left-to-right, plus a crisp floating coin-win badge for small wins.
 */
export const WinPaylineOverlay: React.FC<WinPaylineOverlayProps> = ({
  cols,
  rows,
  lines,
  winAmount,
  isBigWin = false,
}) => {
  if (lines.length === 0 || winAmount <= 0) return null;

  const toXY = (c: number, r: number): [number, number] => [
    ((c + 0.5) / cols) * 1000,
    ((r + 0.5) / rows) * 1000,
  ];

  const palette = isBigWin
    ? ['#fde047', '#fb923c', '#f43f5e']
    : ['#fde047', '#38bdf8', '#4ade80', '#f472b6'];

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 12,
        overflow: 'visible',
      }}
    >
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          <filter id="paylineGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {lines.map((line, idx) => {
          const color = line.color ?? palette[idx % palette.length];
          const pts = line.points.map(([c, r]) => toXY(c, r));
          const polyStr = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
          return (
            <g key={idx} filter="url(#paylineGlow)">
              {/* Wide outer energy glow */}
              <polyline
                points={polyStr}
                fill="none"
                stroke={color}
                strokeWidth="20"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.34"
              />
              {/* Animated energy flow beam */}
              <polyline
                points={polyStr}
                fill="none"
                stroke={color}
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="28 14"
                className="payline-beam-flow"
              />
              {/* White-hot laser core */}
              <polyline
                points={polyStr}
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.95"
              />
              {/* Glowing anchor nodes at each connected symbol */}
              {pts.map(([x, y], pi) => (
                <g key={pi}>
                  <circle cx={x} cy={y} r="16" fill={color} opacity="0.45" />
                  <circle cx={x} cy={y} r="8" fill="#ffffff" stroke={color} strokeWidth="4" />
                </g>
              ))}
            </g>
          );
        })}
      </svg>

      {/* Crisp floating coin payout pill for Small / Normal wins (Big Wins trigger full 3D Chest!) */}
      {!isBigWin && (
        <div
          className="small-win-pill"
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            padding: '10px 28px',
            borderRadius: 999,
            background: 'linear-gradient(135deg, rgba(120,53,15,0.95), rgba(217,119,6,0.94), rgba(120,53,15,0.95))',
            border: '2.5px solid #fef08a',
            boxShadow: '0 0 32px rgba(251,191,36,0.85), 0 8px 24px rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 900, letterSpacing: '0.14em', color: '#fef08a' }}>
            WIN
          </span>
          <span
            style={{
              fontSize: 28,
              fontWeight: 900,
              color: '#ffffff',
              textShadow: '0 2px 8px rgba(0,0,0,0.8)',
            }}
          >
            +{winAmount.toLocaleString()}
          </span>
        </div>
      )}
    </div>
  );
};
