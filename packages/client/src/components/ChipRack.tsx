import React from 'react';
import { CasinoChipSVG } from '../assets/CasinoAssets';
import { sound } from '../utils/sound';
import { useI18n } from '../utils/i18n';

export const CHIP_VALUES = [
  { value: 10, label: '10', color: '#475569', rim: '#e2e8f0' },
  { value: 50, label: '50', color: '#2563eb', rim: '#93c5fd' },
  { value: 100, label: '100', color: '#dc2626', rim: '#fca5a5' },
  { value: 500, label: '500', color: '#16a34a', rim: '#86efac' },
  { value: 1000, label: '1K', color: '#7c3aed', rim: '#c4b5fd' },
  { value: 5000, label: '5K', color: '#d97706', rim: '#fde047' },
  { value: 10000, label: '10K', color: '#0f172a', rim: '#f5c542' },
];

interface ChipRackProps {
  selectedChip: number;
  onSelect: (val: number) => void;
  balance: number;
}

export const ChipRack: React.FC<ChipRackProps> = ({ selectedChip, onSelect, balance }) => {
  const { lang } = useI18n();
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 10,
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10px 14px',
        background: 'rgba(15, 23, 42, 0.78)',
        borderRadius: 16,
        border: '1px solid rgba(245, 197, 66, 0.28)',
      }}
    >
      <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 700, marginRight: 4 }}>
        {lang === 'zh' ? '筹码:' : 'CHIPS:'}
      </span>
      {CHIP_VALUES.map((chip) => {
        const active = selectedChip === chip.value;
        const disabled = balance < chip.value;
        return (
          <button
            key={chip.value}
            disabled={disabled}
            onClick={() => {
              sound.playChip();
              onSelect(chip.value);
            }}
            style={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              padding: 0,
              background: 'transparent',
              boxShadow: active
                ? '0 0 0 3px #f5c542, 0 8px 18px rgba(245,197,66,0.45)'
                : '0 4px 10px rgba(0,0,0,0.5)',
              transform: active ? 'translateY(-6px) scale(1.1)' : 'none',
            }}
          >
            <CasinoChipSVG label={chip.label} color={chip.color} rim={chip.rim} size={50} />
          </button>
        );
      })}
    </div>
  );
};
