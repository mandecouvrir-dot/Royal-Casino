import React from 'react';
import { GameMeta } from '@casino/core';
import { X } from 'lucide-react';

interface RulesModalProps {
  game: GameMeta;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ game, onClose }) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pop-in"
        style={{
          background: '#0f172a',
          border: '1px solid rgba(245, 197, 66, 0.35)',
          borderRadius: 18,
          maxWidth: 520,
          width: '100%',
          padding: 24,
          boxShadow: '0 20px 50px rgba(0,0,0,0.7)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, color: '#f5c542', fontSize: 20 }}>Rules: {game.name}</h3>
            <span style={{ fontSize: 13, color: '#94a3b8' }}>{game.subtitle}</span>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 8, padding: 6 }}
          >
            <X size={18} />
          </button>
        </div>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10, color: '#e2e8f0', fontSize: 14, lineHeight: 1.55 }}>
          {game.rules.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
