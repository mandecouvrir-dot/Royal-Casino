import React, { useEffect, useState } from 'react';
import { GameId } from '@casino/core';
import { CalendarCheck, Gift, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { useI18n } from '../utils/i18n';

interface PromoSlide {
  src: string;
  alt: string;
  actionGame?: GameId;
  actionType?: 'rewards' | 'checkin';
}

const PROMO_SLIDES: PromoSlide[] = [
  { src: '/assets/promos/Gif_01_Follow_Official_Channel_Banner.gif', alt: 'Follow Official Channel Bonus', actionType: 'rewards' },
  { src: '/assets/promos/Banner_02_Massive_3M_Treasure_Bonus.png', alt: 'Massive 3M Treasure Bonus', actionType: 'rewards' },
  { src: '/assets/jili/01_JILI_Super_Ace_Banner.gif', alt: 'JILI Super Ace', actionGame: 'jili-super-ace' },
  { src: '/assets/jili/02_JILI_Fortune_Gems_Banner.gif', alt: 'JILI Fortune Gems', actionGame: 'jili-fortune-gems' },
  { src: '/assets/jili/03_JILI_Golden_Empire_Banner.gif', alt: 'JILI Golden Empire', actionGame: 'jili-golden-empire' },
  { src: '/assets/jili/04_JILI_Boxing_King_Banner.gif', alt: 'JILI Boxing King', actionGame: 'jili-boxing-king' },
  { src: '/assets/jili/05_JILI_Mega_Fishing_Banner.gif', alt: 'JILI Mega Fishing', actionGame: 'jili-mega-fishing' },
];

interface PromoGifShowcaseProps {
  onOpenGame: (id: GameId) => void;
  onOpenCheckIn: () => void;
  onOpenRewards: () => void;
}

export const PromoGifShowcase: React.FC<PromoGifShowcaseProps> = ({
  onOpenGame,
  onOpenCheckIn,
  onOpenRewards,
}) => {
  const { t, lang } = useI18n();
  const [slideIdx, setSlideIdx] = useState(0);
  const [jackpot, setJackpot] = useState(3_888_920);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIdx((s) => (s + 1) % PROMO_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setJackpot((j) => j + Math.floor(Math.random() * 480 + 120));
    }, 1200);
    return () => window.clearInterval(id);
  }, []);

  const current = PROMO_SLIDES[slideIdx];

  const handleSlideClick = () => {
    if (current.actionGame) onOpenGame(current.actionGame);
    else if (current.actionType === 'checkin') onOpenCheckIn();
    else onOpenRewards();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* 1. Animated GIF Hero Banner Carousel */}
      <div
        style={{
          position: 'relative',
          borderRadius: 20,
          overflow: 'hidden',
          border: '2px solid rgba(245, 197, 66, 0.55)',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
          background: '#090d16',
        }}
      >
        <img
          src={current.src}
          alt={current.alt}
          onClick={handleSlideClick}
          style={{
            width: '100%',
            height: 245,
            objectFit: 'cover',
            display: 'block',
            cursor: 'pointer',
          }}
        />
        <button
          aria-label="Prev Banner"
          onClick={() => setSlideIdx((s) => (s - 1 + PROMO_SLIDES.length) % PROMO_SLIDES.length)}
          style={{
            position: 'absolute',
            left: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'rgba(15,23,42,0.72)',
            color: '#fde047',
            borderRadius: '50%',
            width: 34,
            height: 34,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          aria-label="Next Banner"
          onClick={() => setSlideIdx((s) => (s + 1) % PROMO_SLIDES.length)}
          style={{
            position: 'absolute',
            right: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'rgba(15,23,42,0.72)',
            color: '#fde047',
            borderRadius: '50%',
            width: 34,
            height: 34,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ChevronRight size={18} />
        </button>

        {/* Carousel Dots */}
        <div
          style={{
            position: 'absolute',
            bottom: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 6,
            background: 'rgba(0,0,0,0.45)',
            padding: '4px 10px',
            borderRadius: 999,
          }}
        >
          {PROMO_SLIDES.map((s, idx) => (
            <button
              key={s.src}
              onClick={() => setSlideIdx(idx)}
              style={{
                width: idx === slideIdx ? 20 : 8,
                height: 8,
                borderRadius: 999,
                background: idx === slideIdx ? '#fde047' : 'rgba(255,255,255,0.45)',
                transition: 'width 0.25s ease',
              }}
            />
          ))}
        </div>
      </div>

      {/* 2. Live Progressive Jackpot Panel + Check-In / Rewards Quick Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(200px, 280px) 1fr',
          gap: 12,
          padding: 12,
          borderRadius: 18,
          background: 'linear-gradient(135deg, #1a0b2e 0%, #3b0764 45%, #7c2d12 100%)',
          border: '2px solid rgba(250, 204, 21, 0.6)',
          boxShadow: '0 12px 30px rgba(0, 0, 0, 0.45)',
          alignItems: 'center',
        }}
      >
        <img
          src="/assets/promos/Gif_05_Jackpot_Panel.gif"
          alt="Progressive Jackpot"
          style={{ width: '100%', height: 96, objectFit: 'cover', borderRadius: 12, border: '1px solid rgba(253,224,71,0.4)' }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
            {[
              { label: t('jackpotGrand'), val: jackpot, color: '#fde047' },
              { label: t('jackpotMajor'), val: Math.floor(jackpot * 0.26), color: '#f472b6' },
              { label: t('jackpotMinor'), val: Math.floor(jackpot * 0.08), color: '#38bdf8' },
              { label: t('jackpotMini'), val: Math.floor(jackpot * 0.025), color: '#4ade80' },
            ].map((jp) => (
              <div
                key={jp.label}
                style={{
                  background: 'rgba(0,0,0,0.42)',
                  borderRadius: 10,
                  padding: '6px 10px',
                  border: '1px solid rgba(255,255,255,0.12)',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 10, fontWeight: 900, color: '#e2e8f0', letterSpacing: 0.8 }}>{jp.label}</div>
                <div style={{ fontSize: 15, fontWeight: 900, color: jp.color, fontVariantNumeric: 'tabular-nums' }}>
                  {jp.val.toLocaleString()}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="gold-btn"
              style={{ padding: '7px 14px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={onOpenCheckIn}
            >
              <CalendarCheck size={15} /> {t('checkInBtn')}
            </button>
            <button
              className="secondary-btn"
              style={{
                padding: '7px 14px',
                fontSize: 12.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                borderColor: '#fde047',
                color: '#fde047',
              }}
              onClick={onOpenRewards}
            >
              <Gift size={15} /> {t('rewardsBtn')}
            </button>
            <button
              className="secondary-btn"
              style={{ padding: '7px 14px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => onOpenGame('jili-super-ace')}
            >
              <Trophy size={15} /> {lang === 'zh' ? '立即冲击头奖' : 'Chase Jackpot'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Animated GIF Activity Promo Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {[
          { src: '/assets/promos/Gif_02_Turn_To_Get_P500.gif', alt: 'Lucky Spin Bonus', onClick: onOpenRewards },
          { src: '/assets/promos/Gif_03_Agent_Commission_5Percent.gif', alt: 'VIP Commission', onClick: onOpenRewards },
          { src: '/assets/promos/Gif_04_Invite_1_Person_Get_P300.gif', alt: 'Invite & Daily Bonus', onClick: onOpenCheckIn },
        ].map((card) => (
          <div
            key={card.src}
            onClick={card.onClick}
            style={{
              borderRadius: 14,
              overflow: 'hidden',
              border: '1.5px solid rgba(245, 197, 66, 0.45)',
              cursor: 'pointer',
              boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
              background: '#0f172a',
            }}
          >
            <img src={card.src} alt={card.alt} style={{ width: '100%', height: 108, objectFit: 'cover', display: 'block' }} />
          </div>
        ))}
      </div>
    </div>
  );
};
