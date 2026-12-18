import React, { useEffect, useRef } from 'react';

export type SpecialEffectType = 'chop-pig' | 'dragon-phoenix' | 'bomb-combo';

export interface SpecialEffect {
  id: number;
  type: SpecialEffectType;
  title: string;
  subtitle: string;
}

interface SpecialEffectsOverlayProps {
  effect: SpecialEffect | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  glow: string;
  petal?: boolean;
  angle?: number;
  spin?: number;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

export const SpecialEffectsOverlay: React.FC<SpecialEffectsOverlayProps> = ({ effect }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!effect) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const w = () => window.innerWidth;
    const h = () => window.innerHeight;
    const particles: Particle[] = [];
    const shockwaves: Shockwave[] = [];
    const startTime = performance.now();
    const duration = effect.type === 'dragon-phoenix' ? 2550 : 1850;
    let burstDone = false;
    let rafId = 0;

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      colors: string[],
      speed = 3.2,
      petalChance = 0
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.35 + Math.random() * 0.9) * speed;
        const col = colors[Math.floor(Math.random() * colors.length)];
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.35,
          size: 2 + Math.random() * 4.5,
          alpha: 0.95,
          decay: 0.014 + Math.random() * 0.02,
          color: col,
          glow: col,
          petal: Math.random() < petalChance,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.14,
        });
      }
    };

    // Draw articulated Eastern Golden Dragon along parametric spiral
    const drawDragon = (tNorm: number) => {
      const cx = w() * 0.5;
      const cy = h() * 0.46;
      const rx = Math.min(w() * 0.42, 460);
      const ry = Math.min(h() * 0.28, 220);

      const getPos = (u: number) => {
        const angle = -Math.PI * 0.85 + u * Math.PI * 2.15;
        return {
          x: cx + Math.sin(angle) * rx * (1.08 - u * 0.12),
          y: cy + Math.sin(angle * 2) * ry * 0.55 - (u - 0.45) * h() * 0.16,
        };
      };

      const segments = 32;
      const pts: { x: number; y: number; r: number }[] = [];
      for (let i = 0; i < segments; i++) {
        const u = tNorm - i * 0.015;
        if (u < -0.1 || u > 1.15) continue;
        const p = getPos(u);
        const wave = Math.sin(tNorm * 22 - i * 0.55) * (6 + i * 0.35);
        const radius = Math.max(3.5, 21 * (1 - i / (segments + 4)));
        pts.push({ x: p.x, y: p.y + wave, r: radius });
      }
      if (pts.length < 2) return;

      // Golden aura behind dragon
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Tail-to-head body segments
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        const grad = ctx.createRadialGradient(p.x - p.r * 0.25, p.y - p.r * 0.25, 1, p.x, p.y, p.r * 1.45);
        grad.addColorStop(0, '#fef9c3');
        grad.addColorStop(0.45, '#f59e0b');
        grad.addColorStop(0.85, '#b45309');
        grad.addColorStop(1, 'rgba(245,158,11,0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.35, 0, Math.PI * 2);
        ctx.fill();

        // Dorsal golden spines
        if (i > 0 && i < pts.length - 3 && i % 2 === 0) {
          const prev = pts[i - 1];
          const ang = Math.atan2(prev.y - p.y, prev.x - p.x);
          const nx = -Math.sin(ang);
          const ny = Math.cos(ang);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
          ctx.beginPath();
          ctx.moveTo(p.x + nx * p.r * 0.6, p.y + ny * p.r * 0.6);
          ctx.lineTo(p.x + nx * (p.r + 12), p.y + ny * (p.r + 12));
          ctx.lineTo(p.x - Math.cos(ang) * 8 + nx * p.r * 0.5, p.y - Math.sin(ang) * 8 + ny * p.r * 0.5);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Dragon Head
      const head = pts[0];
      const neck = pts[1];
      const headAng = Math.atan2(head.y - neck.y, head.x - neck.x);
      ctx.save();
      ctx.translate(head.x, head.y);
      ctx.rotate(headAng);

      // Fiery mane & horns
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.quadraticCurveTo(-24, -26, -34, -18);
      ctx.moveTo(-6, 10);
      ctx.quadraticCurveTo(-24, 26, -34, 18);
      ctx.stroke();

      // Snout & Jaw
      const headGrad = ctx.createLinearGradient(-14, 0, 26, 0);
      headGrad.addColorStop(0, '#d97706');
      headGrad.addColorStop(0.6, '#facc15');
      headGrad.addColorStop(1, '#fef08a');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.moveTo(-14, -13);
      ctx.quadraticCurveTo(10, -16, 26, -5);
      ctx.lineTo(28, 3);
      ctx.quadraticCurveTo(8, 15, -14, 12);
      ctx.closePath();
      ctx.fill();

      // Glowing Eye
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(6, -5, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Flowing Whiskers
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, -4);
      ctx.quadraticCurveTo(36, -18, 46 + Math.sin(tNorm * 28) * 6, -10);
      ctx.moveTo(20, 4);
      ctx.quadraticCurveTo(36, 18, 46 + Math.cos(tNorm * 28) * 6, 10);
      ctx.stroke();

      ctx.restore();

      // Emit golden dragon stardust from head & tail
      spawnParticles(head.x, head.y, 3, ['#fde047', '#f59e0b', '#fef08a', '#38bdf8'], 2.4, 0.18);
      const tail = pts[pts.length - 1];
      spawnParticles(tail.x, tail.y, 1, ['#fbbf24', '#fde047'], 1.6, 0);
      ctx.restore();
    };

    // Draw Crimson-Gold Phoenix dancing in mirrored arc
    const drawPhoenix = (tNorm: number) => {
      const cx = w() * 0.5;
      const cy = h() * 0.46;
      const rx = Math.min(w() * 0.42, 460);
      const ry = Math.min(h() * 0.28, 220);

      const getPos = (u: number) => {
        const angle = Math.PI * 0.15 - u * Math.PI * 2.15;
        return {
          x: cx + Math.sin(angle) * rx * (1.06 - u * 0.12),
          y: cy + Math.cos(angle * 2) * ry * 0.52 - (u - 0.45) * h() * 0.14,
        };
      };

      const p = getPos(tNorm);
      const prev = getPos(tNorm - 0.015);
      const ang = Math.atan2(p.y - prev.y, p.x - prev.x);
      const flap = Math.sin(tNorm * 34);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 5 Flowing Flame Tail Ribbons
      for (let r = -2; r <= 2; r++) {
        ctx.beginPath();
        for (let s = 0; s <= 18; s++) {
          const u = tNorm - s * 0.012;
          const tp = getPos(u);
          const sway = Math.sin(tNorm * 24 - s * 0.5 + r) * (6 + s * 0.8) + r * 6;
          const px = tp.x - Math.sin(ang) * sway;
          const py = tp.y + Math.cos(ang) * sway;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = r % 2 === 0 ? 'rgba(251, 146, 60, 0.72)' : 'rgba(244, 63, 94, 0.72)';
        ctx.lineWidth = 4 - Math.abs(r) * 0.7;
        ctx.stroke();
      }

      // Phoenix Body + Sweeping Wings
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);

      // Left & Right Flame Wings
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(1, side);
        const wingSpan = 42 + flap * 16;
        const wingGrad = ctx.createLinearGradient(0, 0, -28, wingSpan);
        wingGrad.addColorStop(0, '#fef08a');
        wingGrad.addColorStop(0.45, '#f97316');
        wingGrad.addColorStop(1, 'rgba(225, 29, 72, 0.15)');
        ctx.fillStyle = wingGrad;
        ctx.beginPath();
        ctx.moveTo(8, 2);
        ctx.quadraticCurveTo(-8, wingSpan * 0.75, -36, wingSpan);
        ctx.quadraticCurveTo(-22, wingSpan * 0.45, -16, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Glowing Core Body & Crown Crest
      const bodyGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.45, '#fde047');
      bodyGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crest Plumes
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(10, -2);
      ctx.quadraticCurveTo(-4, -14, -18, -12);
      ctx.stroke();

      ctx.restore();

      spawnParticles(p.x, p.y, 3, ['#f43f5e', '#fb923c', '#fde047', '#f97316'], 2.5, 0.22);
    };

    // Draw Chặt Heo Blade Slash
    const drawChopPig = (tNorm: number) => {
      const cx = w() * 0.5;
      const cy = h() * 0.45;
      if (!burstDone && tNorm > 0.22) {
        burstDone = true;
        shockwaves.push({
          x: cx,
          y: cy,
          r: 18,
          maxR: Math.min(w(), h()) * 0.45,
          alpha: 0.95,
          color: '#ef4444',
          lineWidth: 8,
        });
        shockwaves.push({
          x: cx,
          y: cy,
          r: 8,
          maxR: Math.min(w(), h()) * 0.34,
          alpha: 0.9,
          color: '#fde047',
          lineWidth: 5,
        });
        spawnParticles(cx, cy, 70, ['#ef4444', '#fde047', '#f97316', '#ffffff'], 7.5, 0);
      }

      // Twin diagonal katana/lightning slashes
      const slashProg = Math.min(1, tNorm * 3.2);
      if (slashProg > 0 && tNorm < 0.75) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - tNorm * 1.4);
        const len = Math.max(w(), h()) * 0.85 * slashProg;

        for (const angle of [-0.36, 0.32]) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(angle);
          const grad = ctx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
          grad.addColorStop(0, 'rgba(239,68,68,0)');
          grad.addColorStop(0.5, '#ffffff');
          grad.addColorStop(0.75, '#fde047');
          grad.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 10;
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 24;
          ctx.beginPath();
          ctx.moveTo(-len * 0.5, 0);
          ctx.lineTo(len * 0.5, 0);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const tNorm = Math.min(1, elapsed / duration);
      ctx.clearRect(0, 0, w(), h());

      if (effect.type === 'dragon-phoenix') {
        // Trigger central Golden Convergence burst when Dragon & Phoenix cross
        if (!burstDone && tNorm >= 0.44) {
          burstDone = true;
          const cx = w() * 0.5;
          const cy = h() * 0.46;
          shockwaves.push({
            x: cx,
            y: cy,
            r: 20,
            maxR: Math.min(w(), h()) * 0.48,
            alpha: 0.95,
            color: '#fde047',
            lineWidth: 6,
          });
          shockwaves.push({
            x: cx,
            y: cy,
            r: 10,
            maxR: Math.min(w(), h()) * 0.32,
            alpha: 0.85,
            color: '#f97316',
            lineWidth: 4,
          });
          spawnParticles(cx, cy, 85, ['#fde047', '#f97316', '#f43f5e', '#fef08a'], 6.4, 0.35);
        }

        drawDragon(tNorm);
        drawPhoenix(tNorm);
      } else if (effect.type === 'chop-pig') {
        drawChopPig(tNorm);
      } else if (effect.type === 'bomb-combo') {
        if (!burstDone) {
          burstDone = true;
          const cx = w() * 0.5;
          const cy = h() * 0.48;
          shockwaves.push({
            x: cx,
            y: cy,
            r: 16,
            maxR: Math.min(w(), h()) * 0.42,
            alpha: 0.95,
            color: '#f59e0b',
            lineWidth: 7,
          });
          spawnParticles(cx, cy, 75, ['#ef4444', '#f59e0b', '#fde047', '#ffffff'], 6.8, 0);
        }
      }

      // Update & draw shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += (sw.maxR - sw.r) * 0.09 + 4;
        sw.alpha -= 0.025;
        if (sw.alpha <= 0) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = sw.lineWidth;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.985;
        pt.vy *= 0.985;
        if (pt.petal) {
          pt.vy += 0.04;
          pt.angle = (pt.angle || 0) + (pt.spin || 0.05);
        }
        pt.alpha -= pt.decay;
        if (pt.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.glow;
        ctx.shadowBlur = 10;
        if (pt.petal) {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.angle || 0);
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size * 1.4, pt.size * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (elapsed < duration || particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [effect]);

  if (!effect) return null;

  return (
    <div
      key={effect.id}
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 160,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        paddingBottom: 92,
        overflow: 'hidden',
      }}
    >
      {/* Subtle Ambient Aura */}
      <div
        className="special-flash-bg"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            effect.type === 'chop-pig'
              ? 'radial-gradient(circle, rgba(239,68,68,0.22) 0%, rgba(0,0,0,0.45) 100%)'
              : 'radial-gradient(circle, rgba(245,197,66,0.18) 0%, rgba(10,14,26,0.42) 100%)',
        }}
      />

      {/* Full-screen 60fps Dragon / Phoenix / Slash / Particle Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />

      {/* Sleek Bottom Caption (Never blocks the flying Dragon & Phoenix!) */}
      {effect.type === 'dragon-phoenix' ? (
        <div
          className="outcome-banner-win"
          style={{
            position: 'relative',
            zIndex: 2,
            padding: '10px 26px',
            borderRadius: 999,
            background: 'linear-gradient(90deg, rgba(120, 53, 15, 0.85), rgba(15, 23, 42, 0.9), rgba(136, 19, 55, 0.85))',
            border: '1.5px solid rgba(253, 224, 71, 0.8)',
            boxShadow: '0 8px 30px rgba(245, 197, 66, 0.45)',
            color: '#fef08a',
            fontWeight: 800,
            fontSize: 15,
            letterSpacing: 0.4,
          }}
        >
          ✨ {effect.subtitle}
        </div>
      ) : (
        <div
          className="pop-in"
          style={{
            position: 'relative',
            zIndex: 2,
            alignSelf: 'center',
            textAlign: 'center',
            padding: '14px 30px',
            borderRadius: 20,
            background: 'rgba(15, 23, 42, 0.86)',
            border: '2px solid #f5c542',
            boxShadow: '0 0 36px rgba(239, 68, 68, 0.65)',
          }}
        >
          <div style={{ fontSize: 28, fontWeight: 900, color: '#fde047', letterSpacing: 1 }}>
            {effect.title}
          </div>
          <div style={{ marginTop: 4, fontSize: 14, fontWeight: 700, color: '#fecaca' }}>
            {effect.subtitle}
          </div>
        </div>
      )}
    </div>
  );
};
