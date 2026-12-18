import React from 'react';
import { Card, getRankLabel } from '@casino/core';

interface PlayingCardProps {
  card?: Card;
  faceDown?: boolean;
  selected?: boolean;
  highlight?: boolean;
  size?: 'sm' | 'md' | 'lg';
  angleDeg?: number;
  overlapPx?: number;
  onClick?: () => void;
  style?: React.CSSProperties;
}

const SIZES = {
  sm: { width: 52, height: 74, cornerFont: 12, cornerSuit: 10, centerSuit: 24 },
  md: { width: 72, height: 102, cornerFont: 15, cornerSuit: 13, centerSuit: 34 },
  lg: { width: 88, height: 124, cornerFont: 18, cornerSuit: 15, centerSuit: 42 },
};

const SUIT_SYMBOL: Record<Card['suit'], string> = {
  spades: '♠',
  clubs: '♣',
  diamonds: '♦',
  hearts: '♥',
};

const COURT_LABEL: Record<number, { icon: string; name: string }> = {
  11: { icon: '⚔️', name: 'J' },
  12: { icon: '👑', name: 'Q' },
  13: { icon: '👑', name: 'K' },
};

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  faceDown = false,
  selected = false,
  highlight = false,
  size = 'md',
  angleDeg = 0,
  overlapPx = 0,
  onClick,
  style,
}) => {
  const dim = SIZES[size];
  const fanLift = Math.abs(angleDeg) * 0.55;
  const isRed = card ? card.suit === 'hearts' || card.suit === 'diamonds' : false;
  const ink = isRed ? '#dc2626' : '#0f172a';
  const rankStr = card ? getRankLabel(card.rank) : '';
  const suitStr = card ? SUIT_SYMBOL[card.suit] : '';
  const isCourt = Boolean(card && card.rank >= 11 && card.rank <= 13);
  const isAce = Boolean(card && card.rank === 14);

  return (
    <div
      className="card-3d-wrap"
      onClick={onClick}
      style={{
        width: dim.width,
        height: dim.height,
        marginLeft: overlapPx ? -overlapPx : 0,
        cursor: onClick ? 'pointer' : 'default',
        transform: `rotate(${angleDeg}deg) translateY(${selected ? -18 : fanLift}px)`,
        transition: 'transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
        zIndex: selected ? 20 : undefined,
        ...style,
      }}
    >
      <div className={`card-3d-inner ${faceDown || !card ? 'is-flipped' : ''}`}>
        {/* LUXURY CASINO FRONT FACE */}
        <div
          className="card-3d-face"
          style={{
            background: 'linear-gradient(155deg, #ffffff 0%, #f8fafc 68%, #e2e8f0 100%)',
            borderRadius: 9,
            border: selected
              ? '2.5px solid #f5c542'
              : highlight
              ? '2.5px solid #22c55e'
              : '1.5px solid #cbd5e1',
            boxShadow: selected
              ? '0 0 0 3px rgba(245,197,66,0.5), 0 16px 26px rgba(0,0,0,0.72)'
              : '0 6px 14px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.9)',
            overflow: 'hidden',
            userSelect: 'none',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'Georgia, "Segoe UI", serif',
          }}
        >
          {/* Subtle Gold Inner Hairline Frame */}
          <div
            style={{
              position: 'absolute',
              inset: 3,
              borderRadius: 6,
              border: '1px solid rgba(217, 119, 6, 0.22)',
              pointerEvents: 'none',
            }}
          />

          {/* Top-Left Index */}
          <div
            style={{
              position: 'absolute',
              top: 4,
              left: 5,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              lineHeight: 0.95,
              color: ink,
              fontWeight: 900,
              fontSize: dim.cornerFont,
              letterSpacing: rankStr === '10' ? -1.4 : 0,
            }}
          >
            <span>{rankStr}</span>
            <span style={{ fontSize: dim.cornerSuit, marginTop: 1 }}>{suitStr}</span>
          </div>

          {/* Center Emblem */}
          {isCourt && card ? (
            <div
              style={{
                width: '62%',
                height: '58%',
                borderRadius: 7,
                background: isRed
                  ? 'linear-gradient(145deg, rgba(254,226,226,0.9), rgba(254,243,199,0.9))'
                  : 'linear-gradient(145deg, rgba(226,232,240,0.9), rgba(254,243,199,0.85))',
                border: '1.5px solid rgba(217, 119, 6, 0.65)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                color: ink,
              }}
            >
              <span style={{ fontSize: dim.cornerFont }}>{COURT_LABEL[card.rank].icon}</span>
              <span style={{ fontSize: dim.centerSuit * 0.68, fontWeight: 900, lineHeight: 1 }}>
                {suitStr}
              </span>
            </div>
          ) : isAce ? (
            <div
              style={{
                width: dim.centerSuit * 1.32,
                height: dim.centerSuit * 1.32,
                borderRadius: '50%',
                border: '1.5px solid rgba(217, 119, 6, 0.5)',
                background: 'radial-gradient(circle, rgba(254,243,199,0.7), transparent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: ink,
                fontSize: dim.centerSuit * 1.05,
                lineHeight: 1,
                textShadow: isRed ? '0 2px 6px rgba(220,38,38,0.28)' : '0 2px 6px rgba(15,23,42,0.25)',
              }}
            >
              {suitStr}
            </div>
          ) : (
            <span
              style={{
                color: ink,
                fontSize: dim.centerSuit,
                lineHeight: 1,
                textShadow: '0 2px 4px rgba(0,0,0,0.12)',
              }}
            >
              {suitStr}
            </span>
          )}

          {/* Bottom-Right Mirrored Index */}
          <div
            style={{
              position: 'absolute',
              bottom: 4,
              right: 5,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              lineHeight: 0.95,
              color: ink,
              fontWeight: 900,
              fontSize: dim.cornerFont,
              letterSpacing: rankStr === '10' ? -1.4 : 0,
              transform: 'rotate(180deg)',
            }}
          >
            <span>{rankStr}</span>
            <span style={{ fontSize: dim.cornerSuit, marginTop: 1 }}>{suitStr}</span>
          </div>
        </div>

        {/* LUXURY ROYAL CRIMSON & GOLD BACK FACE */}
        <div
          className="card-3d-face card-3d-back"
          style={{
            borderRadius: 9,
            background: 'linear-gradient(145deg, #991b1b 0%, #450a0a 100%)',
            border: '2px solid #f5c542',
            boxShadow: '0 6px 14px rgba(0,0,0,0.6)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '82%',
              height: '86%',
              borderRadius: 5,
              border: '1.5px solid rgba(253, 224, 71, 0.7)',
              backgroundImage:
                'repeating-linear-gradient(45deg, rgba(253,224,71,0.12) 0 4px, transparent 4px 8px), repeating-linear-gradient(-45deg, rgba(253,224,71,0.12) 0 4px, transparent 4px 8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ color: '#fde047', fontWeight: 900, fontSize: dim.cornerFont * 0.85, letterSpacing: 0.5 }}>
              RC
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
