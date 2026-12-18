import React from 'react';
import { DicePipFace } from '../assets/CasinoAssets';

interface Dice3DProps {
  value: number | string;
  rolling?: boolean;
}

const ROTATIONS: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(90deg) rotateY(0deg)',
  6: 'rotateX(180deg) rotateY(0deg)',
};

export const Dice3D: React.FC<Dice3DProps> = ({ value, rolling = false }) => {
  const isNum = typeof value === 'number';
  const transform = rolling ? undefined : isNum ? ROTATIONS[value] ?? ROTATIONS[1] : ROTATIONS[1];

  return (
    <div className="dice-scene">
      <div className={`dice-cube ${rolling ? 'rolling' : ''}`} style={{ transform }}>
        <div className="dice-face" style={{ transform: 'translateZ(30px)' }}>
          {isNum ? <DicePipFace value={1} /> : value}
        </div>
        <div className="dice-face" style={{ transform: 'rotateX(90deg) translateZ(30px)' }}>
          {isNum ? <DicePipFace value={2} /> : value}
        </div>
        <div className="dice-face" style={{ transform: 'rotateY(90deg) translateZ(30px)' }}>
          {isNum ? <DicePipFace value={3} /> : value}
        </div>
        <div className="dice-face" style={{ transform: 'rotateY(-90deg) translateZ(30px)' }}>
          {isNum ? <DicePipFace value={4} /> : value}
        </div>
        <div className="dice-face" style={{ transform: 'rotateX(-90deg) translateZ(30px)' }}>
          {isNum ? <DicePipFace value={5} /> : value}
        </div>
        <div className="dice-face" style={{ transform: 'rotateY(180deg) translateZ(30px)' }}>
          {isNum ? <DicePipFace value={6} /> : value}
        </div>
      </div>
    </div>
  );
};
