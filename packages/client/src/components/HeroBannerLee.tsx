import React from 'react';
import { Flame } from 'lucide-react';
import { useI18n } from '../utils/i18n';

interface HeroBannerLeeProps {
  onPlayTienLen: () => void;
  onPlayPoker: () => void;
}

export const HeroBannerLee: React.FC<HeroBannerLeeProps> = ({
  onPlayTienLen,
  onPlayPoker,
}) => {
  const { lang } = useI18n();
  return (
    <section
      style={{
        borderRadius: 24,
        padding: '24px 28px',
        background:
          'linear-gradient(125deg, rgba(16, 185, 129, 0.22) 0%, rgba(159, 18, 57, 0.25) 48%, rgba(15, 23, 42, 0.96) 100%)',
        border: '1.5px solid rgba(245, 197, 66, 0.45)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
        alignItems: 'center',
        gap: 24,
        boxShadow: '0 22px 50px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.12)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ zIndex: 1 }}>
        <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047', marginBottom: 12 }}>
          <Flame size={13} /> ROYAL CASINO VIP • 3D SALON
        </div>
        <h1 style={{ margin: '0 0 10px', fontSize: 30, fontWeight: 900, color: '#fff', lineHeight: 1.2 }}>
          {lang === 'zh' ? '欢迎光临 Royal Casino' : 'Welcome To Royal Casino'}
        </h1>
        <p style={{ margin: '0 0 18px', color: '#cbd5e1', fontSize: 14, lineHeight: 1.55 }}>
          {lang === 'zh'
            ? 'JILI 爆款电子、龙虎斗、骰宝、百家乐、轮盘与德州扑克！'
            : 'JILI 5 Games, Dragon Tiger, Sic Bo, Baccarat, 3D Roulette & Poker!'}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="gold-btn" onClick={onPlayTienLen}>
            {lang === 'zh' ? '▶ 畅玩 JILI 超级王牌' : '▶ Play JILI Super Ace'}
          </button>
          <button className="secondary-btn" onClick={onPlayPoker}>
            {lang === 'zh' ? '♦️ 进入德州扑克' : '♦️ Join Poker Club'}
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <img
          src="/assets/hero-lee-casino.jpg"
          alt="Royal Casino VIP Ladies holding AA"
          style={{
            width: '100%',
            maxWidth: 440,
            height: 230,
            objectFit: 'cover',
            borderRadius: 18,
            border: '2px solid rgba(245, 197, 66, 0.65)',
            boxShadow: '0 18px 40px rgba(0,0,0,0.72)',
          }}
        />
      </div>
    </section>
  );
};
