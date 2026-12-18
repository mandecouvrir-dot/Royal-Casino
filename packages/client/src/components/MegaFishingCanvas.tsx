import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../utils/sound';
import { voice } from '../utils/voice';
import { useI18n } from '../utils/i18n';

interface FishSpec {
  type: number; // 1..9 (8 = Colossal Leviathan, 9 = Giant Mermaid Queen)
  src: string;
  fw: number;
  fh: number;
  swimFrames: number;
  dieFrames: number;
  scale: number;
  collR: number;
  mult: number;
  hp: number;
  speed: number;
  name: string;
  isMegaBoss?: boolean;
  isMermaid?: boolean;
}

const FISH_SPECS: FishSpec[] = [
  { type: 1, src: '/assets/fishing/fish1.png', fw: 55, fh: 37, swimFrames: 4, dieFrames: 4, scale: 1.0, collR: 20, mult: 2, hp: 1, speed: 1.9, name: 'Neon Fish' },
  { type: 2, src: '/assets/fishing/fish2.png', fw: 78, fh: 64, swimFrames: 4, dieFrames: 4, scale: 1.0, collR: 26, mult: 4, hp: 1, speed: 1.6, name: 'Clownfish' },
  { type: 3, src: '/assets/fishing/fish3.png', fw: 72, fh: 56, swimFrames: 4, dieFrames: 4, scale: 1.0, collR: 24, mult: 6, hp: 2, speed: 1.5, name: 'Gold Angelfish' },
  { type: 4, src: '/assets/fishing/fish4.png', fw: 77, fh: 59, swimFrames: 4, dieFrames: 4, scale: 1.05, collR: 26, mult: 10, hp: 2, speed: 1.4, name: 'Pufferfish' },
  { type: 5, src: '/assets/fishing/fish5.png', fw: 107, fh: 122, swimFrames: 4, dieFrames: 4, scale: 0.92, collR: 34, mult: 18, hp: 3, speed: 1.25, name: 'Lantern Ray' },
  { type: 6, src: '/assets/fishing/fish6.png', fw: 509, fh: 270, swimFrames: 8, dieFrames: 4, scale: 0.42, collR: 54, mult: 40, hp: 6, speed: 1.15, name: 'Blue Shark' },
  { type: 7, src: '/assets/fishing/fish7.png', fw: 516, fh: 273, swimFrames: 8, dieFrames: 4, scale: 0.46, collR: 58, mult: 80, hp: 10, speed: 1.05, name: 'Golden Shark' },
  // 8: COLOSSAL MEGA SHARK LEVIATHAN (Huge, very hard to kill, massive x250 payout!)
  {
    type: 8,
    src: '/assets/fishing/fish7.png',
    fw: 516,
    fh: 273,
    swimFrames: 8,
    dieFrames: 4,
    scale: 0.88,
    collR: 105,
    mult: 250,
    hp: 45,
    speed: 0.72,
    name: 'COLOSSAL LEVIATHAN',
    isMegaBoss: true,
  },
  // 9: GIANT MYTHIC MERMAID QUEEN (Huge, legendary x400 jackpot boss!)
  {
    type: 9,
    src: '/assets/fishing/boss_mermaid_queen.png',
    fw: 320,
    fh: 180,
    swimFrames: 1,
    dieFrames: 1,
    scale: 0.95,
    collR: 100,
    mult: 400,
    hp: 58,
    speed: 0.68,
    name: 'MERMAID QUEEN',
    isMegaBoss: true,
    isMermaid: true,
  },
];

const CANNON_LEVELS = [
  { level: 1, bet: 50, src: '/assets/fishing/cannon1.png', w: 74, h: 74, bx: 86, by: 0, bw: 24, bh: 26 },
  { level: 2, bet: 100, src: '/assets/fishing/cannon2.png', w: 74, h: 76, bx: 62, by: 0, bw: 25, bh: 29 },
  { level: 3, bet: 200, src: '/assets/fishing/cannon3.png', w: 74, h: 76, bx: 30, by: 0, bw: 31, bh: 35 },
  { level: 4, bet: 500, src: '/assets/fishing/cannon4.png', w: 74, h: 83, bx: 32, by: 35, bw: 27, bh: 31 },
  { level: 5, bet: 1000, src: '/assets/fishing/cannon5.png', w: 74, h: 85, bx: 30, by: 82, bw: 29, bh: 33 },
  { level: 6, bet: 2000, src: '/assets/fishing/cannon6.png', w: 74, h: 90, bx: 0, by: 82, bw: 30, bh: 34 },
  { level: 7, bet: 5000, src: '/assets/fishing/cannon7.png', w: 74, h: 94, bx: 0, by: 0, bw: 30, bh: 44 },
];

type SkillId = 'twin' | 'freeze' | 'fire' | 'slow' | 'timestop';

interface SkillDef {
  id: SkillId;
  icon: string;
  enName: string;
  zhName: string;
  cost: number;
  durationSec: number;
  accent: string;
  descEn: string;
  descZh: string;
}

const SKILLS: SkillDef[] = [
  {
    id: 'twin',
    icon: '🔫',
    enName: 'TWIN GUN',
    zhName: '双管炮',
    cost: 2500,
    durationSec: 15,
    accent: '#f59e0b',
    descEn: 'Dual barrels · 2x shots',
    descZh: '双管齐发 · 双倍火力',
  },
  {
    id: 'freeze',
    icon: '❄️',
    enName: 'FREEZE',
    zhName: '冰冻全屏',
    cost: 3000,
    durationSec: 8,
    accent: '#38bdf8',
    descEn: 'Freeze all fish +25% DMG',
    descZh: '冰封全屏 +25% 伤害',
  },
  {
    id: 'fire',
    icon: '🔥',
    enName: 'FIRE CANNON',
    zhName: '烈焰炮',
    cost: 4000,
    durationSec: 12,
    accent: '#ef4444',
    descEn: 'AoE Fireballs · 2.2x DMG',
    descZh: '范围爆燃 · 2.2倍伤害',
  },
  {
    id: 'slow',
    icon: '🌀',
    enName: 'SLOW MOTION',
    zhName: '减速潮汐',
    cost: 1800,
    durationSec: 12,
    accent: '#a855f7',
    descEn: 'Slow bosses to 28% speed',
    descZh: '减速72% 留住大BOSS',
  },
  {
    id: 'timestop',
    icon: '⏳',
    enName: 'TIME STOP',
    zhName: '时间静止',
    cost: 5000,
    durationSec: 6,
    accent: '#fde047',
    descEn: 'Stop time + Overdrive Crit',
    descZh: '时间停止 + 暴击过载',
  },
];

interface FishInst {
  spec: FishSpec;
  x: number;
  y: number;
  angle: number;
  turnRate: number;
  frame: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  dying: boolean;
  dieTimer: number;
}

interface BulletInst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  levelIdx: number;
  bet: number;
  isFire: boolean;
  damageMult: number;
}

interface NetInst {
  x: number;
  y: number;
  scale: number;
  alpha: number;
  isFire?: boolean;
}

interface CoinInst {
  x: number;
  y: number;
  tx: number;
  ty: number;
  frame: number;
  gold: boolean;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  alpha: number;
  gold: boolean;
}

interface MegaFishingCanvasProps {
  balance: number;
  onWager: (amt: number, desc: string) => boolean;
  onSettle: (wagered: number, payout: number, game: string) => void;
  onBigWin: (title: string, sub: string) => void;
}

/** Procedural luminous Giant Mermaid Queen fallback if sprite PNG isn't loaded */
function drawProceduralMermaidQueen(ctx: CanvasRenderingContext2D, t: number) {
  ctx.save();
  const sway = Math.sin(t * 0.1) * 14;

  // Radiant golden-aqua aura behind Mermaid Queen
  const aura = ctx.createRadialGradient(0, 0, 15, 0, 0, 140);
  aura.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
  aura.addColorStop(0.55, 'rgba(34, 211, 238, 0.28)');
  aura.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 140, 0, Math.PI * 2);
  ctx.fill();

  // Flowing iridescent tail fin (left)
  const tailGrad = ctx.createLinearGradient(-130, -30, 20, 30);
  tailGrad.addColorStop(0, '#fde047');
  tailGrad.addColorStop(0.45, '#06b6d4');
  tailGrad.addColorStop(1, '#10b981');
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(10, -16);
  ctx.quadraticCurveTo(-55, -24 + sway * 0.5, -108, -4 + sway);
  ctx.lineTo(-142, -38 + sway * 1.3);
  ctx.quadraticCurveTo(-118, 0 + sway, -142, 38 + sway * 1.3);
  ctx.lineTo(-108, 14 + sway);
  ctx.quadraticCurveTo(-55, 28 + sway * 0.5, 10, 18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Golden waist belt & torso
  ctx.fillStyle = '#fed7aa';
  ctx.beginPath();
  ctx.ellipse(36, -2, 34, 18, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Golden seashell royal armor
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(38, 0, 14, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Flowing golden hair
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(76, -16);
  ctx.quadraticCurveTo(32, -50 + sway * 0.3, -24, -30 + sway * 0.6);
  ctx.quadraticCurveTo(22, -16, 68, 4);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#ffedd5';
  ctx.beginPath();
  ctx.arc(76, -6, 17, 0, Math.PI * 2);
  ctx.fill();

  // 24k Gold Coral Crown
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, -20);
  ctx.lineTo(72, -36);
  ctx.lineTo(79, -24);
  ctx.lineTo(86, -38);
  ctx.lineTo(92, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing Crystal Pearl Trident held forward (right)
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(40, 20);
  ctx.lineTo(138, 12);
  ctx.stroke();
  // Trident prongs
  ctx.beginPath();
  ctx.moveTo(122, 13);
  ctx.lineTo(136, -6);
  ctx.moveTo(122, 13);
  ctx.lineTo(148, 11);
  ctx.moveTo(122, 13);
  ctx.lineTo(136, 30);
  ctx.stroke();
  // Glowing Pearl Orb
  ctx.fillStyle = '#bae6fd';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(124, 13, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export const MegaFishingCanvas: React.FC<MegaFishingCanvasProps> = ({
  balance,
  onWager,
  onSettle,
  onBigWin,
}) => {
  const { lang } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cannonIdx, setCannonIdx] = useState(1);
  const [autoFire, setAutoFire] = useState(false);
  const [bossLock, setBossLock] = useState(false);
  const [caughtCount, setCaughtCount] = useState(0);
  const [bossBanner, setBossBanner] = useState<string | null>(null);
  const [skillToast, setSkillToast] = useState<string | null>(null);

  // Active skill timers (ms remaining)
  const [skillTimers, setSkillTimers] = useState<Record<SkillId, number>>({
    twin: 0,
    freeze: 0,
    fire: 0,
    slow: 0,
    timestop: 0,
  });
  const skillTimersRef = useRef(skillTimers);
  skillTimersRef.current = skillTimers;

  const cannonIdxRef = useRef(cannonIdx);
  cannonIdxRef.current = cannonIdx;
  const balanceRef = useRef(balance);
  balanceRef.current = balance;
  const bossLockRef = useRef(bossLock);
  bossLockRef.current = bossLock;

  const fishesRef = useRef<FishInst[]>([]);
  const bulletsRef = useRef<BulletInst[]>([]);
  const netsRef = useRef<NetInst[]>([]);
  const coinsRef = useRef<CoinInst[]>([]);
  const textsRef = useRef<FloatText[]>([]);
  const aimAngleRef = useRef(0);
  const recoilFrameRef = useRef(0);
  const nextBossToggleRef = useRef(0); // alternates Leviathan & Mermaid Queen

  const CANNON_X = 400;
  const CANNON_Y = 556;

  // Countdown tick for purchased active skills (100ms precision)
  useEffect(() => {
    const id = window.setInterval(() => {
      setSkillTimers((prev) => {
        let changed = false;
        const next = { ...prev };
        (Object.keys(next) as SkillId[]).forEach((k) => {
          if (next[k] > 0) {
            next[k] = Math.max(0, next[k] - 100);
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  const buySkill = (skill: SkillDef) => {
    if (skillTimersRef.current[skill.id] > 0) return;
    if (balanceRef.current < skill.cost) {
      setSkillToast(lang === 'zh' ? '余额不足，无法购买该技能！' : `Need ${skill.cost.toLocaleString()} Coins to buy ${skill.enName}!`);
      window.setTimeout(() => setSkillToast(null), 2000);
      return;
    }
    if (!onWager(skill.cost, `Fishing Skill: ${skill.enName}`)) return;

    sound.playWin();
    setSkillTimers((prev) => ({ ...prev, [skill.id]: skill.durationSec * 1000 }));
    setSkillToast(
      lang === 'zh'
        ? `${skill.icon} 已激活 ${skill.zhName} (${skill.durationSec}秒)!`
        : `${skill.icon} ${skill.enName} ACTIVATED (${skill.durationSec}s)!`
    );
    window.setTimeout(() => setSkillToast(null), 2200);
  };

  const fireAt = (tx: number, ty: number) => {
    const cfg = CANNON_LEVELS[cannonIdxRef.current];
    if (balanceRef.current < cfg.bet) return;
    if (!onWager(cfg.bet, 'JILI Mega Fishing')) return;

    const dx = tx - CANNON_X;
    const dy = ty - CANNON_Y;
    const rad = Math.atan2(dy, dx);
    aimAngleRef.current = rad + Math.PI / 2;
    recoilFrameRef.current = 4;
    sound.playChip();

    const activeSkills = skillTimersRef.current;
    const isTwin = activeSkills.twin > 0;
    const isFire = activeSkills.fire > 0;
    const isFreeze = activeSkills.freeze > 0;
    const isTimeStop = activeSkills.timestop > 0;

    let dmgMult = 1;
    if (isFire) dmgMult *= 2.2;
    if (isFreeze) dmgMult *= 1.25;
    if (isTimeStop) dmgMult *= 1.5;

    const spd = isFire ? 13.5 : 11.8;
    const perpX = -Math.sin(rad);
    const perpY = Math.cos(rad);

    if (isTwin) {
      // Twin Gun fires 2 parallel high-powered barrels!
      [-15, 15].forEach((offset) => {
        bulletsRef.current.push({
          x: CANNON_X + Math.cos(rad) * 44 + perpX * offset,
          y: CANNON_Y + Math.sin(rad) * 44 + perpY * offset,
          vx: Math.cos(rad) * spd,
          vy: Math.sin(rad) * spd,
          angle: rad + Math.PI / 2,
          levelIdx: cannonIdxRef.current,
          bet: cfg.bet,
          isFire,
          damageMult: dmgMult,
        });
      });
    } else {
      bulletsRef.current.push({
        x: CANNON_X + Math.cos(rad) * 44,
        y: CANNON_Y + Math.sin(rad) * 44,
        vx: Math.cos(rad) * spd,
        vy: Math.sin(rad) * spd,
        angle: rad + Math.PI / 2,
        levelIdx: cannonIdxRef.current,
        bet: cfg.bet,
        isFire,
        damageMult: dmgMult,
      });
    }
  };

  useEffect(() => {
    if (!autoFire) return;
    const rate = skillTimers.timestop > 0 ? 170 : 300;
    const id = window.setInterval(() => {
      const alive = fishesRef.current.filter((f) => !f.dying && f.x > 30 && f.x < 770 && f.y > 40 && f.y < 490);
      if (alive.length === 0) return;
      const target = bossLockRef.current
        ? alive.sort((a, b) => b.spec.mult - a.spec.mult)[0]
        : alive[Math.floor(Math.random() * alive.length)];
      if (target) fireAt(target.x, target.y);
    }, rate);
    return () => window.clearInterval(id);
  }, [autoFire, skillTimers.timestop > 0]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loadImg = (src: string) => {
      const im = new Image();
      im.src = src;
      return im;
    };

    const bgImg = loadImg('/assets/fishing/game_bg_2_hd.jpg');
    const bottomImg = loadImg('/assets/fishing/bottom.png');
    const bulletImg = loadImg('/assets/fishing/bullet.png');
    const webImg = loadImg('/assets/fishing/web.png');
    const coin1Img = loadImg('/assets/fishing/coinAni1.png');
    const coin2Img = loadImg('/assets/fishing/coinAni2.png');
    const fishImgs = FISH_SPECS.map((s) => loadImg(s.src));
    const cannonImgs = CANNON_LEVELS.map((c) => loadImg(c.src));

    const spawnFish = (initial = false) => {
      const r = Math.random();
      let specIdx = 0;
      if (r > 0.94) specIdx = 6;
      else if (r > 0.87) specIdx = 5;
      else if (r > 0.74) specIdx = 4;
      else if (r > 0.58) specIdx = 3;
      else if (r > 0.4) specIdx = 2;
      else if (r > 0.2) specIdx = 1;
      else specIdx = 0;

      const spec = FISH_SPECS[specIdx];
      const fromLeft = Math.random() < 0.5;
      fishesRef.current.push({
        spec,
        x: initial ? 80 + Math.random() * 640 : fromLeft ? -70 : 870,
        y: 65 + Math.random() * 390,
        angle: fromLeft ? (Math.random() - 0.5) * 0.35 : Math.PI + (Math.random() - 0.5) * 0.35,
        turnRate: (Math.random() - 0.5) * 0.008,
        frame: Math.random() * spec.swimFrames,
        hp: spec.hp,
        maxHp: spec.hp,
        hitFlash: 0,
        dying: false,
        dieTimer: 0,
      });
    };

    const spawnMegaBoss = () => {
      // Avoid stacking 2 Mega Bosses at once
      if (fishesRef.current.some((f) => f.spec.isMegaBoss && !f.dying)) return;
      const isMermaid = nextBossToggleRef.current % 2 === 1;
      nextBossToggleRef.current++;
      const spec = FISH_SPECS[isMermaid ? 8 : 7]; // 7=Colossal Leviathan, 8=Giant Mermaid Queen
      const fromLeft = Math.random() < 0.5;

      fishesRef.current.push({
        spec,
        x: fromLeft ? -145 : 945,
        y: 170 + Math.random() * 170,
        angle: fromLeft ? 0 : Math.PI,
        turnRate: (Math.random() - 0.5) * 0.002,
        frame: 0,
        hp: spec.hp,
        maxHp: spec.hp,
        hitFlash: 0,
        dying: false,
        dieTimer: 0,
      });

      setBossBanner(
        isMermaid
          ? '🧜‍♀️ MYTHIC BOSS: GIANT MERMAID QUEEN (x400 JACKPOT!) 🧜‍♀️'
          : '⚠️ COLOSSAL BOSS: ANCIENT LEVIATHAN (x250 JACKPOT!) ⚠️'
      );
      window.setTimeout(() => setBossBanner(null), 3800);
    };

    for (let i = 0; i < 14; i++) spawnFish(true);

    // First Giant Boss arrives after 7s, then periodically every 24s!
    const firstBossTimer = window.setTimeout(spawnMegaBoss, 7000);
    const bossInterval = window.setInterval(spawnMegaBoss, 24000);

    const bubbles = Array.from({ length: 24 }, () => ({
      x: Math.random() * 800,
      y: Math.random() * 540,
      r: 2 + Math.random() * 4,
      vy: 0.4 + Math.random() * 0.9,
    }));

    const snowflakes = Array.from({ length: 36 }, () => ({
      x: Math.random() * 800,
      y: Math.random() * 540,
      r: 2 + Math.random() * 3,
      vy: 1.2 + Math.random() * 1.6,
    }));

    let rafId = 0;
    let tickCount = 0;

    const killFish = (f: FishInst, bet: number) => {
      f.dying = true;
      const winAmt = bet * f.spec.mult;
      onSettle(bet, winAmt, 'JILI Mega Fishing');
      sound.playWin();
      setCaughtCount((c) => c + 1);
      textsRef.current.push({
        x: f.x,
        y: f.y - 16,
        text: `+${winAmt.toLocaleString()} (x${f.spec.mult})`,
        alpha: 1,
        gold: f.spec.mult >= 10,
      });
      const coinCount = f.spec.isMegaBoss ? 24 : Math.min(8, Math.max(2, Math.floor(f.spec.mult / 5)));
      for (let c = 0; c < coinCount; c++) {
        coinsRef.current.push({
          x: f.x + (Math.random() - 0.5) * (f.spec.isMegaBoss ? 120 : 40),
          y: f.y + (Math.random() - 0.5) * (f.spec.isMegaBoss ? 70 : 30),
          tx: 160,
          ty: 570,
          frame: Math.random() * 10,
          gold: f.spec.mult >= 10,
        });
      }
      if (f.spec.isMegaBoss || f.spec.mult >= 40) {
        voice.speak('thang');
        onBigWin(
          f.spec.isMermaid
            ? `🧜‍♀️ MERMAID QUEEN x${f.spec.mult}!`
            : f.spec.isMegaBoss
            ? `🦈 COLOSSAL LEVIATHAN x${f.spec.mult}!`
            : `MEGA BOSS x${f.spec.mult}!`,
          `+${winAmt.toLocaleString()} Coins`
        );
      }
    };

    const tick = () => {
      tickCount++;
      const sk = skillTimersRef.current;
      const isFrozen = sk.freeze > 0;
      const isTimeStop = sk.timestop > 0;
      const isSlow = sk.slow > 0;
      const isFire = sk.fire > 0;
      const isTwin = sk.twin > 0;

      const worldSpeedFactor = isTimeStop || isFrozen ? 0 : isSlow ? 0.28 : 1;

      if (!isTimeStop && !isFrozen && fishesRef.current.length < 15 && Math.random() < 0.04) {
        spawnFish(false);
      }

      // 1. HD Ocean Seabed Background
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, 800, 600);
      } else {
        ctx.fillStyle = '#082f49';
        ctx.fillRect(0, 0, 800, 600);
      }

      // Skill Atmospheric Ocean Overlays
      if (isTimeStop) {
        ctx.fillStyle = 'rgba(30, 27, 75, 0.36)';
        ctx.fillRect(0, 0, 800, 600);
        // Golden Clockwork Rings
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(400, 280, 140 + Math.sin(tickCount * 0.08) * 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.arc(400, 280, 220, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (isFrozen) {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
        ctx.fillRect(0, 0, 800, 600);
      } else if (isSlow) {
        ctx.fillStyle = 'rgba(126, 34, 206, 0.18)';
        ctx.fillRect(0, 0, 800, 600);
      }

      // Ocean bubbles
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 1.2;
      for (const b of bubbles) {
        b.y -= b.vy * (isTimeStop ? 0 : 1);
        if (b.y < -10) {
          b.y = 540;
          b.x = Math.random() * 800;
        }
        ctx.beginPath();
        ctx.arc(b.x + Math.sin(tickCount * 0.04 + b.r) * 3, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Animated Multi-Frame Fish & Colossal Mega Bosses
      for (let i = fishesRef.current.length - 1; i >= 0; i--) {
        const f = fishesRef.current[i];
        const img = fishImgs[f.spec.type - 1];
        if (f.hitFlash > 0) f.hitFlash--;

        if (f.dying) {
          f.dieTimer++;
          if (f.spec.dieFrames > 1) {
            f.frame = f.spec.swimFrames + (Math.floor(f.dieTimer / 4) % f.spec.dieFrames);
          }
          if (f.dieTimer > 22) {
            fishesRef.current.splice(i, 1);
            continue;
          }
        } else if (worldSpeedFactor > 0) {
          f.angle += f.turnRate * worldSpeedFactor;
          f.x += Math.cos(f.angle) * f.spec.speed * worldSpeedFactor;
          f.y += Math.sin(f.angle) * f.spec.speed * worldSpeedFactor;
          f.frame = (f.frame + 0.14 * worldSpeedFactor) % f.spec.swimFrames;

          if (f.y < 60 || f.y > 470) f.angle = -f.angle;
          if (f.x < -210 || f.x > 1010) {
            fishesRef.current.splice(i, 1);
            continue;
          }
        }

        const dw = f.spec.fw * f.spec.scale;
        const dh = f.spec.fh * f.spec.scale;

        ctx.save();
        ctx.translate(f.x, f.y);

        // Glowing Aura under Mega Bosses
        if (f.spec.isMegaBoss && !f.dying) {
          const pulse = 1 + Math.sin(tickCount * 0.1) * 0.08;
          const bossAura = ctx.createRadialGradient(0, 0, 20, 0, 0, f.spec.collR * 1.45 * pulse);
          bossAura.addColorStop(0, f.spec.isMermaid ? 'rgba(56,189,248,0.5)' : 'rgba(251,191,36,0.55)');
          bossAura.addColorStop(0.6, f.spec.isMermaid ? 'rgba(253,224,71,0.22)' : 'rgba(239,68,68,0.28)');
          bossAura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bossAura;
          ctx.beginPath();
          ctx.arc(0, 0, f.spec.collR * 1.45 * pulse, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.rotate(f.angle);
        if (Math.cos(f.angle) < 0) ctx.scale(1, -1);

        if (f.hitFlash > 0) {
          ctx.filter = 'brightness(1.75) saturate(1.4)';
        }

        if (f.spec.isMermaid) {
          if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
          } else {
            drawProceduralMermaidQueen(ctx, isTimeStop ? 0 : tickCount);
          }
        } else if (img.complete && img.naturalWidth > 0) {
          const frameIdx = Math.floor(f.frame);
          ctx.drawImage(img, 0, frameIdx * f.spec.fh, f.spec.fw, f.spec.fh, -dw / 2, -dh / 2, dw, dh);
        }
        ctx.restore();

        // Ice Crystal Encasement when FREEZE is active
        if (isFrozen && !f.dying) {
          ctx.save();
          ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.lineWidth = 2;
          const r = f.spec.collR * 1.05;
          ctx.beginPath();
          ctx.roundRect(f.x - r, f.y - r * 0.72, r * 2, r * 1.44, 10);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Boss Name + Live HP Bar above Mega Bosses & Sharks
        if (!f.dying && (f.spec.isMegaBoss || f.spec.mult >= 40)) {
          const barW = f.spec.isMegaBoss ? 140 : 72;
          const barH = f.spec.isMegaBoss ? 10 : 6;
          const bx = f.x - barW / 2;
          const by = f.y - dh * 0.48 - 10;
          const pct = Math.max(0, f.hp / f.maxHp);

          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
          ctx.fillStyle = f.spec.isMermaid ? '#38bdf8' : pct > 0.4 ? '#f59e0b' : '#ef4444';
          ctx.fillRect(bx, by, barW * pct, barH);

          ctx.fillStyle = f.spec.isMegaBoss ? '#fef08a' : '#bae6fd';
          ctx.font = f.spec.isMegaBoss ? '900 13px sans-serif' : 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.shadowColor = '#000';
          ctx.shadowBlur = 5;
          ctx.fillText(
            f.spec.isMegaBoss
              ? `👑 ${f.spec.name} x${f.spec.mult} (${Math.ceil(f.hp)}/${f.maxHp})`
              : `BOSS x${f.spec.mult}`,
            f.x,
            by - 5
          );
          ctx.restore();
        }
      }

      // 3. Bullets & Collisions (including Fire AoE Splash!)
      for (let bi = bulletsRef.current.length - 1; bi >= 0; bi--) {
        const b = bulletsRef.current[bi];
        b.x += b.vx;
        b.y += b.vy;
        if (b.x < -30 || b.x > 830 || b.y < -30 || b.y > 620) {
          bulletsRef.current.splice(bi, 1);
          continue;
        }

        let hit = false;
        for (let fi = fishesRef.current.length - 1; fi >= 0; fi--) {
          const f = fishesRef.current[fi];
          if (f.dying) continue;
          const dx = b.x - f.x;
          const dy = b.y - f.y;
          if (dx * dx + dy * dy <= (f.spec.collR + 12) * (f.spec.collR + 12)) {
            hit = true;
            netsRef.current.push({ x: b.x, y: b.y, scale: b.isFire ? 0.65 : 0.45, alpha: 1, isFire: b.isFire });
            f.hp -= b.damageMult;
            f.hitFlash = 5;

            if (f.hp <= 0) {
              killFish(f, b.bet);
            }

            // Fire Cannon AoE Splash burns nearby fish!
            if (b.isFire) {
              for (const other of fishesRef.current) {
                if (other === f || other.dying) continue;
                if (Math.hypot(other.x - b.x, other.y - b.y) < 105) {
                  other.hp -= b.damageMult * 0.55;
                  other.hitFlash = 4;
                  if (other.hp <= 0) killFish(other, b.bet);
                }
              }
            }
            break;
          }
        }

        if (hit) {
          bulletsRef.current.splice(bi, 1);
          continue;
        }

        if (b.isFire) {
          // Blazing Molten Fireball bullet
          ctx.save();
          const fg = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 16);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.35, '#fde047');
          fg.addColorStop(0.7, '#ef4444');
          fg.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(b.x, b.y, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const cfg = CANNON_LEVELS[b.levelIdx];
          if (bulletImg.complete && bulletImg.naturalWidth > 0) {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);
            ctx.drawImage(bulletImg, cfg.bx, cfg.by, cfg.bw, cfg.bh, -cfg.bw / 2, -cfg.bh / 2, cfg.bw, cfg.bh);
            ctx.restore();
          }
        }
      }

      // 4. Expanding Fishing Nets / Fire Explosions
      for (let ni = netsRef.current.length - 1; ni >= 0; ni--) {
        const n = netsRef.current[ni];
        n.scale += n.isFire ? 0.09 : 0.06;
        n.alpha -= 0.055;
        if (n.alpha <= 0) {
          netsRef.current.splice(ni, 1);
          continue;
        }
        if (n.isFire) {
          ctx.save();
          ctx.globalAlpha = n.alpha;
          const r = 75 * n.scale;
          const ex = ctx.createRadialGradient(n.x, n.y, 6, n.x, n.y, r);
          ex.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
          ex.addColorStop(0.5, 'rgba(239, 68, 68, 0.65)');
          ex.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = ex;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (webImg.complete && webImg.naturalWidth > 0) {
          ctx.save();
          ctx.globalAlpha = n.alpha;
          const sz = 115 * n.scale;
          ctx.drawImage(webImg, 20, 20, 120, 120, n.x - sz / 2, n.y - sz / 2, sz, sz);
          ctx.restore();
        }
      }

      // Snowflakes when Freeze active
      if (isFrozen) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (const sf of snowflakes) {
          sf.y += sf.vy;
          if (sf.y > 540) {
            sf.y = -5;
            sf.x = Math.random() * 800;
          }
          ctx.beginPath();
          ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Spinning Coins Flying to Tray
      for (let ci = coinsRef.current.length - 1; ci >= 0; ci--) {
        const c = coinsRef.current[ci];
        c.x += (c.tx - c.x) * 0.09;
        c.y += (c.ty - c.y) * 0.09;
        c.frame = (c.frame + 0.35) % 10;
        if (Math.hypot(c.tx - c.x, c.ty - c.y) < 16) {
          coinsRef.current.splice(ci, 1);
          continue;
        }
        const cImg = c.gold ? coin2Img : coin1Img;
        if (cImg.complete && cImg.naturalWidth > 0) {
          ctx.drawImage(cImg, 0, Math.floor(c.frame) * 60, 60, 60, c.x - 18, c.y - 18, 36, 36);
        }
      }

      // 6. Bottom Console & Rotating 7-Level Cannon (Single or Twin Gun!)
      if (bottomImg.complete && bottomImg.naturalWidth > 0) {
        ctx.drawImage(bottomImg, 0, 0, 765, 70, 17, 530, 765, 70);
      }
      const cCfg = CANNON_LEVELS[cannonIdxRef.current];
      const cImg = cannonImgs[cannonIdxRef.current];
      if (recoilFrameRef.current > 0) recoilFrameRef.current = Math.max(0, recoilFrameRef.current - 0.35);
      if (cImg.complete && cImg.naturalWidth > 0) {
        const fIdx = Math.min(4, Math.floor(recoilFrameRef.current));
        ctx.save();
        ctx.translate(CANNON_X, CANNON_Y);
        ctx.rotate(aimAngleRef.current);
        if (isFire) ctx.filter = 'drop-shadow(0 0 12px #ef4444) saturate(1.4)';
        if (isTwin) {
          // Render Dual Twin Barrels!
          ctx.drawImage(cImg, 0, fIdx * cCfg.h, cCfg.w, cCfg.h, -cCfg.w * 0.72, -cCfg.h / 2, cCfg.w * 0.78, cCfg.h * 0.92);
          ctx.drawImage(cImg, 0, fIdx * cCfg.h, cCfg.w, cCfg.h, -cCfg.w * 0.06, -cCfg.h / 2, cCfg.w * 0.78, cCfg.h * 0.92);
        } else {
          ctx.drawImage(cImg, 0, fIdx * cCfg.h, cCfg.w, cCfg.h, -cCfg.w / 2, -cCfg.h / 2, cCfg.w, cCfg.h);
        }
        ctx.restore();
      }

      // 7. Floating Payout Texts
      for (let ti = textsRef.current.length - 1; ti >= 0; ti--) {
        const ft = textsRef.current[ti];
        ft.y -= 1.3;
        ft.alpha -= 0.018;
        if (ft.alpha <= 0) {
          textsRef.current.splice(ti, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = ft.alpha;
        ctx.fillStyle = ft.gold ? '#fde047' : '#ffffff';
        ctx.font = ft.gold ? '900 18px sans-serif' : 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 6;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(firstBossTimer);
      window.clearInterval(bossInterval);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const curCannon = CANNON_LEVELS[cannonIdx];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', width: '100%' }}>
      <img
        src="/assets/jili/05_JILI_Mega_Fishing_Banner.gif"
        alt="JILI Mega Fishing"
        style={{ width: '100%', maxWidth: 800, maxHeight: 135, objectFit: 'cover', borderRadius: 16, border: '2px solid #06b6d4' }}
      />

      {/* Ocean Arena with Boss Warning Overlay */}
      <div style={{ position: 'relative', width: '100%', maxWidth: 800 }}>
        {bossBanner && (
          <div
            style={{
              position: 'absolute',
              top: 14,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 10,
              padding: '10px 24px',
              borderRadius: 999,
              background: 'linear-gradient(90deg, rgba(153,27,27,0.95), rgba(217,119,6,0.95), rgba(153,27,27,0.95))',
              border: '2px solid #fef08a',
              color: '#ffffff',
              fontWeight: 900,
              fontSize: 14,
              letterSpacing: '0.08em',
              whiteSpace: 'nowrap',
              boxShadow: '0 0 28px rgba(239,68,68,0.85)',
              pointerEvents: 'none',
            }}
          >
            {bossBanner}
          </div>
        )}

        {skillToast && (
          <div
            style={{
              position: 'absolute',
              bottom: 78,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 10,
              padding: '7px 18px',
              borderRadius: 999,
              background: 'rgba(15, 23, 42, 0.92)',
              border: '1.5px solid #fde047',
              color: '#fde047',
              fontWeight: 800,
              fontSize: 13,
              pointerEvents: 'none',
            }}
          >
            {skillToast}
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const sx = (e.clientX - rect.left) * (800 / rect.width);
            const sy = (e.clientY - rect.top) * (600 / rect.height);
            aimAngleRef.current = Math.atan2(sy - CANNON_Y, sx - CANNON_X) + Math.PI / 2;
          }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const sx = (e.clientX - rect.left) * (800 / rect.width);
            const sy = (e.clientY - rect.top) * (600 / rect.height);
            fireAt(sx, sy);
          }}
          style={{
            width: '100%',
            display: 'block',
            borderRadius: 18,
            border: '3px solid #38bdf8',
            cursor: 'crosshair',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8)',
          }}
        />
      </div>

      {/* 5 Purchasable Tactical Weapon & Magic Skill Shop Bar */}
      <div
        style={{
          width: '100%',
          maxWidth: 800,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 8,
          padding: 10,
          borderRadius: 14,
          background: 'rgba(7, 16, 30, 0.9)',
          border: '1.5px solid rgba(56, 189, 248, 0.38)',
        }}
      >
        {SKILLS.map((sk) => {
          const remainMs = skillTimers[sk.id];
          const active = remainMs > 0;
          const canAfford = balance >= sk.cost;
          return (
            <button
              key={sk.id}
              type="button"
              disabled={active || !canAfford}
              onClick={() => buySkill(sk)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
                padding: '9px 8px',
                borderRadius: 12,
                border: active ? `2px solid ${sk.accent}` : `1.5px solid ${sk.accent}66`,
                background: active
                  ? `linear-gradient(135deg, ${sk.accent}44, rgba(15,23,42,0.95))`
                  : 'rgba(15, 23, 42, 0.85)',
                color: '#fff',
                cursor: active || !canAfford ? 'not-allowed' : 'pointer',
                opacity: !active && !canAfford ? 0.48 : 1,
                boxShadow: active ? `0 0 18px ${sk.accent}88` : 'none',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 900, color: sk.accent }}>
                {sk.icon} {lang === 'zh' ? sk.zhName : sk.enName}
              </div>
              <div style={{ fontSize: 10, color: '#cbd5e1' }}>{lang === 'zh' ? sk.descZh : sk.descEn}</div>
              <div
                style={{
                  marginTop: 2,
                  padding: '2px 10px',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 900,
                  background: active ? sk.accent : 'rgba(251,191,36,0.18)',
                  color: active ? '#0f172a' : '#fde047',
                }}
              >
                {active ? `ACTIVE ${(remainMs / 1000).toFixed(1)}s` : `BUY ${sk.cost.toLocaleString()}`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Cannon Level, Auto-Fire & Boss Lock Controls */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          className="secondary-btn"
          style={{ padding: '6px 12px', fontWeight: 900 }}
          onClick={() => setCannonIdx((i) => Math.max(0, i - 1))}
        >
          −
        </button>
        <div className="pill" style={{ borderColor: '#fde047', color: '#fde047', fontSize: 13 }}>
          🔫 {lang === 'zh' ? `炮台 Lv.${curCannon.level}` : `Cannon Lv.${curCannon.level}`} •{' '}
          {curCannon.bet.toLocaleString()} Coins
        </div>
        <button
          className="secondary-btn"
          style={{ padding: '6px 12px', fontWeight: 900 }}
          onClick={() => setCannonIdx((i) => Math.min(CANNON_LEVELS.length - 1, i + 1))}
        >
          +
        </button>
        <button
          className={autoFire ? 'gold-btn' : 'secondary-btn'}
          style={{ padding: '7px 14px', fontSize: 12.5 }}
          onClick={() => setAutoFire(!autoFire)}
        >
          {autoFire
            ? lang === 'zh'
              ? '⏹ 停止自动'
              : '⏹ Stop Auto'
            : lang === 'zh'
            ? '🔥 自动开火'
            : '🔥 Auto-Fire'}
        </button>
        <button
          className={bossLock ? 'gold-btn' : 'secondary-btn'}
          style={{ padding: '7px 14px', fontSize: 12.5 }}
          onClick={() => setBossLock(!bossLock)}
        >
          🎯 {lang === 'zh' ? '锁定BOSS' : 'Boss Lock'}
        </button>
        <span className="pill" style={{ borderColor: '#38bdf8', color: '#bae6fd', fontSize: 12 }}>
          🐟 {lang === 'zh' ? `捕获: ${caughtCount}` : `Caught: ${caughtCount}`}
        </span>
      </div>
    </div>
  );
};
