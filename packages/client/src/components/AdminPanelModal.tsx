import React from 'react';
import { AdminGameConfig, DEFAULT_ADMIN_CONFIG, Difficulty } from '@casino/core';
import { Sliders, X, RotateCcw, Coins } from 'lucide-react';
import { useI18n } from '../utils/i18n';

interface AdminPanelModalProps {
  config: AdminGameConfig;
  onChange: (next: AdminGameConfig) => void;
  onGrantCoins: (amount: number) => void;
  onClose: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  config,
  onChange,
  onGrantCoins,
  onClose,
}) => {
  const { lang } = useI18n();
  const winLabel =
    config.winRateBias === 50
      ? lang === 'zh'
        ? '标准平衡 (50%)'
        : 'Balanced (50%)'
      : config.winRateBias > 50
      ? lang === 'zh'
        ? `玩家优势 (${config.winRateBias}%)`
        : `Player Favored (${config.winRateBias}%)`
      : lang === 'zh'
      ? `庄家优势 (${config.winRateBias}%)`
      : `House Favored (${config.winRateBias}%)`;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.78)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 120,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pop-in"
        style={{
          width: '100%',
          maxWidth: 480,
          background: 'linear-gradient(160deg, #111827 0%, #091e17 100%)',
          border: '1.5px solid rgba(245, 197, 66, 0.5)',
          borderRadius: 20,
          padding: 24,
          boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f5c542', fontWeight: 800, fontSize: 18 }}>
            <Sliders size={20} /> {lang === 'zh' ? '管理员控制台' : 'Admin Control Panel'}
          </div>
          <button
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 8, padding: 6 }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.65)', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 14, fontWeight: 700 }}>
            <span>{lang === 'zh' ? '胜率控制' : 'Win Rate Bias'}</span>
            <span style={{ color: config.winRateBias >= 50 ? '#4ade80' : '#f87171' }}>{winLabel}</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={config.winRateBias}
            onChange={(e) => onChange({ ...config, winRateBias: Number(e.target.value) })}
            style={{ width: '100%', accentColor: '#f5c542' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
            <span>0% (Hard)</span>
            <span>50% (Fair)</span>
            <span>100% (Lucky)</span>
          </div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.65)', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{lang === 'zh' ? 'AI 难度' : 'AI Difficulty'}</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  className={config.botDifficulty === d ? 'gold-btn' : 'secondary-btn'}
                  style={{ padding: '6px 10px', fontSize: 12 }}
                  onClick={() => onChange({ ...config, botDifficulty: d })}
                >
                  {d.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              <span>{lang === 'zh' ? 'AI 智能度' : 'AI Smartness'}</span>
              <span style={{ color: '#fde047' }}>{config.botSmartness}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={config.botSmartness}
              onChange={(e) => onChange({ ...config, botSmartness: Number(e.target.value) })}
              style={{ width: '100%', accentColor: '#f5c542' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="secondary-btn"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            onClick={() => onGrantCoins(50000)}
          >
            <Coins size={15} color="#f5c542" /> +50,000
          </button>
          <button
            className="secondary-btn"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, borderColor: '#f5c542', color: '#fde047' }}
            onClick={() => onGrantCoins(9_999_999_999)}
          >
            <Coins size={15} color="#fde047" /> +9,999,999,999
          </button>
          <button
            className="secondary-btn"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            onClick={() => onChange(DEFAULT_ADMIN_CONFIG)}
          >
            <RotateCcw size={15} /> Reset (50%)
          </button>
          <button className="gold-btn" onClick={onClose}>
            {lang === 'zh' ? '保存并关闭' : 'Save & Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
