import React, { useEffect, useRef } from 'react';
import { TreasureChest3D } from './TreasureChest3D';

export interface OutcomeEffect {
  id: number;
  type: 'win' | 'reward' | 'lose' | 'draw';
  title: string;
  amountText?: string;
}

interface OutcomeOverlayProps {
  effect: OutcomeEffect | null;
}

interface CoinParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  frame: number;
  frameSpeed: number;
  alpha: number;
  rot: number;
  vrot: number;
  scaleGrow: number;
}

export const OutcomeOverlay: React.FC<OutcomeOverlayProps> = ({ effect }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Foreground 60fps 2D golden coin cascade pouring down to bottom edge (enhances the 3D WebGL chest)
  useEffect(() => {
    if (!effect || effect.type !== 'win') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const coinImg = new Image();
    coinImg.src = '/assets/fishing/coinAni2.png';

    const particles: CoinParticle[] = [];

    const spawnWave = (count: number) => {
      const cx = canvas.width / 2;
      const cy = canvas.height * 0.5;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
        const speed = 10 + Math.random() * 15;
        particles.push({
          x: cx + (Math.random() - 0.5) * 100,
          y: cy + (Math.random() - 0.5) * 30,
          vx: Math.cos(angle) * speed * (0.85 + Math.random() * 0.7),
          vy: Math.sin(angle) * speed - 2.5,
          size: 32 + Math.random() * 26,
          frame: Math.random() * 10,
          frameSpeed: 0.35 + Math.random() * 0.3,
          alpha: 1,
          rot: (Math.random() - 0.5) * 0.5,
          vrot: (Math.random() - 0.5) * 0.14,
          scaleGrow: 1 + Math.random() * 0.015,
        });
      }
    };

    const t1 = window.setTimeout(() => spawnWave(44), 450);
    const t2 = window.setTimeout(() => spawnWave(48), 780);
    const t3 = window.setTimeout(() => spawnWave(42), 1150);

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.52;
        p.vx *= 0.992;
        p.size = Math.min(86, p.size * p.scaleGrow);
        p.frame = (p.frame + p.frameSpeed) % 10;
        p.rot += p.vrot;

        if (p.y > canvas.height + 90) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;

        if (coinImg.complete && coinImg.naturalWidth > 0) {
          const fi = Math.floor(p.frame) % 10;
          ctx.drawImage(coinImg, 0, fi * 60, 60, 60, -p.size / 2, -p.size / 2, p.size, p.size);
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [effect]);

  if (!effect) return null;

  // ── 1. DAILY CHECK-IN & REWARD CLAIM TOAST (NOT Mega Jackpot!) ──
  if (effect.type === 'reward') {
    return (
      <div
        key={effect.id}
        aria-live="polite"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          background: 'rgba(2, 6, 23, 0.42)',
          backdropFilter: 'blur(2px)',
        }}
      >
        <div
          className="reward-claim-card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            padding: '24px 44px',
            borderRadius: 24,
            background: 'linear-gradient(145deg, rgba(6,78,59,0.96), rgba(4,47,46,0.98))',
            border: '2.5px solid #fde047',
            boxShadow: '0 24px 60px rgba(0,0,0,0.75), 0 0 36px rgba(52,211,153,0.45)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 44, lineHeight: 1 }}>🎁</div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 900,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: '#6ee7b7',
            }}
          >
            REWARD CLAIMED
          </div>
          <div style={{ fontSize: 20, fontWeight: 900, color: '#ffffff' }}>{effect.title}</div>
          {effect.amountText && (
            <div
              style={{
                marginTop: 4,
                padding: '6px 22px',
                borderRadius: 999,
                background: 'linear-gradient(135deg, #fde047, #f59e0b)',
                color: '#451a03',
                fontSize: 24,
                fontWeight: 900,
                boxShadow: '0 0 20px rgba(251,191,36,0.65)',
              }}
            >
              {effect.amountText}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 2. FULL-SCREEN 3D ROYAL TREASURE CHEST + GIANT GOLDEN MEGA JACKPOT ──
  if (effect.type === 'win') {
    return (
      <div
        key={effect.id}
        className="outcome-overlay outcome-win"
        aria-live="polite"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          pointerEvents: 'none',
          background: 'radial-gradient(circle at 50% 48%, rgba(251,191,36,0.28) 0%, rgba(10,5,1,0.84) 72%)',
          backdropFilter: 'blur(3px)',
        }}
      >
        {/* Rotating Golden Sunburst Behind 3D Chest */}
        <div className="jackpot-sunburst" />

        {/* Expanding Golden Shockwave Halo Timed With Chest Lid Opening */}
        <div className="mega-jackpot-shockwave" />

        {/* Real 3D WebGL Three.js Royal Treasure Chest + 180 Flying Gold & Silver Coins/Gems */}
        <TreasureChest3D triggerKey={effect.id} />

        {/* Foreground 2D Gold Coin Shower Canvas */}
        <canvas
          ref={canvasRef}
          style={{
            position: 'fixed',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 3,
          }}
        />

        {/* GIANT 3D Metallic Gold MEGA JACKPOT Title Overlaid Directly Over the Exploding Chest */}
        <div
          style={{
            position: 'relative',
            zIndex: 5,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            marginTop: '14vh',
            padding: '0 16px',
            pointerEvents: 'none',
            textAlign: 'center',
          }}
        >
          <div className="mega-jackpot-hero-wrap">
            <div className="mega-jackpot-hero-shadow" aria-hidden="true">
              MEGA JACKPOT
            </div>
            <div className="mega-jackpot-hero-title">MEGA JACKPOT</div>
          </div>

          <div
            className="mega-jackpot-amount-pill"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: '12px 42px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, rgba(120,53,15,0.96), rgba(217,119,6,0.95), rgba(120,53,15,0.96))',
              border: '3px solid #fef08a',
              boxShadow: '0 0 44px rgba(251,191,36,0.9), 0 12px 30px rgba(0,0,0,0.8), inset 0 2px 0 rgba(255,255,255,0.65)',
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 900,
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: '#fef08a',
              }}
            >
              {effect.title}
            </span>
            {effect.amountText && (
              <span
                style={{
                  fontSize: 'clamp(28px, 4.5vw, 46px)',
                  fontWeight: 900,
                  color: '#ffffff',
                  textShadow: '0 3px 10px rgba(0,0,0,0.85), 0 0 22px rgba(254,240,138,0.95)',
                  lineHeight: 1.1,
                }}
              >
                {effect.amountText}
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      key={effect.id}
      className={`outcome-overlay outcome-${effect.type}`}
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div className={`outcome-banner outcome-banner-${effect.type}`}>
        <div className="outcome-icon">{effect.type === 'lose' ? '💥' : '🤝'}</div>
        <div className="outcome-title">{effect.title}</div>
        {effect.amountText && <div className="outcome-amount">{effect.amountText}</div>}
      </div>
    </div>
  );
};
