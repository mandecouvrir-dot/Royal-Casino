import React, { useEffect, useRef, useState } from 'react';
import { PlayingCard } from './PlayingCard';
import { sound } from '../utils/sound';

interface DealingStageProps {
  seatCount: number;
  cardsPerSeat: number;
  onComplete: () => void;
}

const SEAT_VECTORS: [string, string][] = [
  ['0px', '140px'],   // Bottom (You)
  ['-190px', '0px'],  // Left
  ['0px', '-130px'],  // Top
  ['190px', '0px'],   // Right
];

export const DealingStage: React.FC<DealingStageProps> = ({
  seatCount,
  cardsPerSeat,
  onComplete,
}) => {
  const [dealtCount, setDealtCount] = useState(0);
  const totalSteps = Math.min(12, seatCount * Math.min(cardsPerSeat, 3));
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (dealtCount >= totalSteps) {
      const done = setTimeout(() => onCompleteRef.current(), 180);
      return () => clearTimeout(done);
    }
    const timer = setTimeout(() => {
      sound.playCard();
      setDealtCount((c) => c + 1);
    }, 75);
    return () => clearTimeout(timer);
  }, [dealtCount, totalSteps]);

  const pct = Math.round((dealtCount / totalSteps) * 100);
  const [tx, ty] = SEAT_VECTORS[dealtCount % seatCount] ?? SEAT_VECTORS[0];

  return (
    <div
      style={{
        minHeight: 220,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        position: 'relative',
      }}
    >
      {/* Sleek Dealing Progress Pill */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.9)',
          border: '1.5px solid #f5c542',
          borderRadius: 999,
          padding: '6px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 800, color: '#fde047' }}>
          ✨ Đang chia bài... {pct}%
        </span>
        <div style={{ width: 80, height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #fde047, #f59e0b)', transition: 'width 0.08s linear' }} />
        </div>
      </div>

      {/* 3D Stacked Deck + 4-Way Flying Card */}
      <div style={{ position: 'relative', width: 76, height: 106 }}>
        <div style={{ position: 'absolute', top: 5, left: 5 }}>
          <PlayingCard faceDown size="md" />
        </div>
        <div style={{ position: 'absolute', top: 2.5, left: 2.5 }}>
          <PlayingCard faceDown size="md" />
        </div>
        <div style={{ position: 'relative' }}>
          <PlayingCard faceDown size="md" />
        </div>
        <div
          key={dealtCount}
          className="deal-fly-card"
          style={
            {
              position: 'absolute',
              top: 12,
              left: 12,
              '--tx': tx,
              '--ty': ty,
            } as React.CSSProperties
          }
        >
          <PlayingCard faceDown size="sm" />
        </div>
      </div>
    </div>
  );
};
