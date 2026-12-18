import React from 'react';
import { BauCuaMascot, SlotSymbol } from '@casino/core';

// ==================== 1. AUTHENTIC SIC BO / TÀI XỈU PIPPED DICE FACES ====================
const PIP_POSITIONS: Record<number, [number, number][]> = {
  1: [[30, 30]],
  2: [[16, 16], [44, 44]],
  3: [[16, 16], [30, 30], [44, 44]],
  4: [[16, 16], [44, 16], [16, 44], [44, 44]],
  5: [[16, 16], [44, 16], [30, 30], [16, 44], [44, 44]],
  6: [[16, 14], [44, 14], [16, 30], [44, 30], [16, 46], [44, 46]],
};

export const DicePipFace: React.FC<{ value: number; size?: number }> = ({ value, size = 56 }) => {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const isRed = value === 1 || value === 4;
  const r = value === 1 ? 8 : 5.2;

  return (
    <svg viewBox="0 0 60 60" width={size} height={size}>
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={r}
          fill={isRed ? '#dc2626' : '#0f172a'}
        />
      ))}
    </svg>
  );
};

// ==================== 2. GLOSSY CASINO CHIP SVG ====================
export const CasinoChipSVG: React.FC<{
  label: string;
  color: string;
  rim: string;
  size?: number;
}> = ({ label, color, rim, size = 48 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size}>
    <circle cx="32" cy="32" r="30" fill={color} stroke="#0f172a" strokeWidth="2" />
    <circle
      cx="32"
      cy="32"
      r="25"
      fill="none"
      stroke={rim}
      strokeWidth="5.5"
      strokeDasharray="7 6"
    />
    <circle cx="32" cy="32" r="19" fill={color} stroke="#fde047" strokeWidth="1.5" />
    <circle cx="32" cy="32" r="16" fill="rgba(15, 23, 42, 0.72)" />
    <text
      x="32"
      y="36.5"
      textAnchor="middle"
      fill="#ffffff"
      fontSize="12.5"
      fontWeight="900"
      fontFamily="Inter, sans-serif"
    >
      {label}
    </text>
  </svg>
);

// ==================== 3. GLOSSY SLOT MACHINE VECTOR SYMBOLS ====================
export const SlotSymbolArt: React.FC<{ symbol: SlotSymbol; size?: number }> = ({
  symbol,
  size = 48,
}) => {
  switch (symbol) {
    case '777':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size}>
          <defs>
            <linearGradient id="g777" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
          </defs>
          <rect x="4" y="10" width="56" height="44" rx="10" fill="rgba(220,38,38,0.22)" stroke="#f5c542" strokeWidth="2" />
          <text x="32" y="42" textAnchor="middle" fill="url(#g777)" fontSize="24" fontWeight="900">
            777
          </text>
        </svg>
      );
    case 'WILD':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size}>
          <polygon
            points="32,6 39,22 57,24 44,36 47,54 32,45 17,54 20,36 7,24 25,22"
            fill="#f59e0b"
            stroke="#fef08a"
            strokeWidth="2.5"
          />
          <text x="32" y="37" textAnchor="middle" fill="#1c1917" fontSize="11" fontWeight="900">
            WILD
          </text>
        </svg>
      );
    case 'DIAMOND':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size}>
          <polygon points="18,14 46,14 58,28 32,56 6,28" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2.2" />
          <polygon points="18,14 46,14 32,28" fill="#bae6fd" opacity="0.7" />
          <polygon points="6,28 32,28 32,56" fill="#0284c7" opacity="0.6" />
        </svg>
      );
    case 'BELL':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size}>
          <path d="M18 40 Q18 16 32 14 Q46 16 46 40 L52 46 L12 46 Z" fill="#f5c542" stroke="#fef08a" strokeWidth="2" />
          <circle cx="32" cy="50" r="5" fill="#d97706" />
        </svg>
      );
    case 'CHERRY':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size}>
          <path d="M22 36 Q28 16 40 12 M44 38 Q42 20 40 12" stroke="#22c55e" strokeWidth="3" fill="none" />
          <circle cx="22" cy="42" r="11" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.5" />
          <circle cx="44" cy="44" r="11" fill="#b91c1c" stroke="#fca5a5" strokeWidth="1.5" />
          <circle cx="18" cy="38" r="3" fill="#fff" opacity="0.7" />
        </svg>
      );
    case 'GRAPE':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size}>
          <path d="M32 10 L32 20" stroke="#22c55e" strokeWidth="3.5" />
          {[
            [24, 26], [38, 26], [20, 36], [32, 36], [44, 36], [26, 46], [38, 46], [32, 54],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="7.5" fill="#9333ea" stroke="#d8b4fe" strokeWidth="1.2" />
          ))}
        </svg>
      );
    case 'LEMON':
    default:
      return (
        <svg viewBox="0 0 64 64" width={size} height={size}>
          <ellipse cx="32" cy="34" rx="22" ry="16" fill="#eab308" stroke="#fef08a" strokeWidth="2" transform="rotate(-15 32 34)" />
          <path d="M32 14 Q42 8 46 16 Q38 20 32 14 Z" fill="#22c55e" />
        </svg>
      );
  }
};

// ==================== 4. TRADITIONAL BẦU CUA VECTOR EMBLEMS ====================
export const BauCuaArt: React.FC<{ mascot: BauCuaMascot; size?: number }> = ({
  mascot,
  size = 46,
}) => {
  const palette: Record<BauCuaMascot, { bg: string; label: string; glyph: string }> = {
    bau: { bg: '#15803d', label: 'BẦU', glyph: '🍐' },
    cua: { bg: '#b91c1c', label: 'CUA', glyph: '🦀' },
    tom: { bg: '#ea580c', label: 'TÔM', glyph: '🦐' },
    ca: { bg: '#1d4ed8', label: 'CÁ', glyph: '🐟' },
    ga: { bg: '#ca8a04', label: 'GÀ', glyph: '🐓' },
    nai: { bg: '#7c2d12', label: 'NAI', glyph: '🦌' },
  };
  const info = palette[mascot];
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        background: `radial-gradient(circle at 35% 30%, ${info.bg}, #090d16)`,
        border: '2px solid #f5c542',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
      }}
    >
      <span style={{ fontSize: size * 0.5, lineHeight: 1 }}>{info.glyph}</span>
      <span style={{ fontSize: 8.5, fontWeight: 900, color: '#fde047', marginTop: 2 }}>{info.label}</span>
    </div>
  );
};
