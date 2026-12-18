import React, { useEffect, useRef, useState } from 'react';
import { ROOM_TIERS, RoomTier } from '@casino/core';
import { sound } from '../utils/sound';
import { voice } from '../utils/voice';
import { useI18n } from '../utils/i18n';
import { WinPayline, WinPaylineOverlay } from './WinPaylineOverlay';

interface SlotMachineViewProps {
  balance: number;
  tier: RoomTier;
  winRateBias: number;
  onWager: (stake: number, reason: string) => boolean;
  onSettle: (stake: number, payout: number, reason: string) => void;
  onOutcome: (type: 'win' | 'lose' | 'draw', title: string, amountText?: string) => void;
  onBigWin: (label: string, payout: number) => void;
}

interface VegasSym {
  id: string;
  label: string;
  mult: number;
  img?: string;
  isSeven?: boolean;
  isWild?: boolean;
}

const VEGAS_SYMBOLS: VegasSym[] = [
  { id: '777', label: '777', mult: 30, isSeven: true },
  { id: 'wild', label: 'WILD', mult: 20, img: '/assets/jili/icons/golden-empire/wild.png', isWild: true },
  { id: 'ruby', label: 'RUBY', mult: 14, img: '/assets/jili/icons/fortune-gems/ruby.png' },
  { id: 'sapphire', label: 'DIAMOND', mult: 12, img: '/assets/jili/icons/fortune-gems/sapphire.png' },
  { id: 'emerald', label: 'EMERALD', mult: 10, img: '/assets/jili/icons/fortune-gems/emerald.png' },
  { id: 'bell', label: 'BELL', mult: 8, img: '/assets/jili/icons/boxing-king/bell.png' },
  { id: 'belt', label: 'CROWN', mult: 7, img: '/assets/jili/icons/boxing-king/belt.png' },
  { id: 'A', label: 'A', mult: 4, img: '/assets/jili/icons/fortune-gems/A.png' },
  { id: 'K', label: 'K', mult: 3.5, img: '/assets/jili/icons/fortune-gems/K.png' },
];

const PAYLINES: Array<Array<[number, number]>> = [
  [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1]], // center
  [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], // top
  [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]], // bottom
  [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0]], // V
  [[0, 2], [1, 1], [2, 0], [3, 1], [4, 2]], // inverted V
];

const BET_STEPS = [100, 500, 1000, 2500, 5000, 10000];

export const SlotMachineView: React.FC<SlotMachineViewProps> = ({
  balance,
  tier,
  winRateBias,
  onWager,
  onSettle,
  onOutcome,
  onBigWin,
}) => {
  const { lang } = useI18n();
  const baseStake = ROOM_TIERS[tier].baseStake;
  const [bet, setBet] = useState(Math.max(100, baseStake * 2));
  const [spinning, setSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoCount, setAutoCount] = useState(0);
  const [spinningCols, setSpinningCols] = useState<boolean[]>([false, false, false, false, false]);
  const [landedCols, setLandedCols] = useState<boolean[]>([false, false, false, false, false]);
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const [winPaylines, setWinPaylines] = useState<WinPayline[]>([]);
  const [lastWin, setLastWin] = useState(0);
  const [isBigWin, setIsBigWin] = useState(false);
  const [jackpotPool, setJackpotPool] = useState(8_842_910);
  const [status, setStatus] = useState(
    lang === 'zh' ? '🎰 维加斯 777 超级老虎机 · 点击 SPIN 开始！' : '🎰 VEGAS 777 VIP SLOT · Hit Triple 777 for MEGA JACKPOT!'
  );

  const randSym = () => Math.floor(Math.random() * VEGAS_SYMBOLS.length);
  const makeGrid = () => Array.from({ length: 5 }, () => Array.from({ length: 3 }, randSym));
  const [grid, setGrid] = useState<number[][]>(makeGrid);

  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);
  const finishRef = useRef<(() => void) | null>(null);
  const settledRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    const id = window.setInterval(() => setJackpotPool((v) => v + Math.floor(Math.random() * 140) + 35), 900);
    return () => {
      window.clearInterval(id);
      clearTimers();
    };
  }, []);

  const handleSpinOrSkip = () => {
    if (spinning) {
      if (finishRef.current) {
        sound.playCard();
        finishRef.current();
      }
      return;
    }

    if (!onWager(bet, 'Vegas 777 Slot')) {
      setAutoCount(0);
      setStatus(lang === 'zh' ? '余额不足！' : 'Insufficient balance!');
      return;
    }

    clearTimers();
    settledRef.current = false;
    setSpinning(true);
    setWinCells(new Set());
    setWinPaylines([]);
    setIsBigWin(false);
    sound.playChip();
    setStatus(lang === 'zh' ? '🎰 滚轴下落中... (点击可跳过)' : '🎰 REELS DROPPING... (Click SKIP / Reels to Quick-Stop)');

    const finalGrid = makeGrid();
    const forceHit = Math.random() * 100 < winRateBias * 0.88;
    if (forceHit) {
      const line = PAYLINES[Math.floor(Math.random() * PAYLINES.length)];
      const sym = Math.random() < 0.14 ? 0 : 1 + Math.floor(Math.random() * (VEGAS_SYMBOLS.length - 1));
      const len = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < len; i++) {
        const [c, r] = line[i];
        finalGrid[c][r] = Math.random() < 0.15 ? 1 : sym;
      }
    }

    const active = [true, true, true, true, true];
    setSpinningCols([...active]);
    setLandedCols([false, false, false, false, false]);

    intervalRef.current = window.setInterval(() => {
      setGrid((prev) => prev.map((col, c) => (active[c] ? [randSym(), ...col.slice(0, 2)] : col)));
    }, turbo ? 55 : 85);

    const finalize = () => {
      if (settledRef.current) return;
      settledRef.current = true;
      clearTimers();
      setSpinningCols([false, false, false, false, false]);
      setLandedCols([true, true, true, true, true]);
      finishRef.current = null;

      const matched = new Set<string>();
      const paylines: WinPayline[] = [];
      let totalPayout = 0;
      let hitSeven = false;

      PAYLINES.forEach((line) => {
        const vals = line.map(([c, r]) => finalGrid[c][r]);
        const base = vals.find((v) => v !== 1) ?? 1;
        let streak = 0;
        for (let i = 0; i < 5; i++) {
          if (vals[i] === base || vals[i] === 1) streak++;
          else break;
        }
        if (streak >= 3) {
          const pts: Array<[number, number]> = [];
          for (let i = 0; i < streak; i++) {
            const [c, r] = line[i];
            matched.add(`${c}-${r}`);
            pts.push([c, r]);
          }
          paylines.push({ points: pts });
          if (base === 0) hitSeven = true;
          const factor = streak === 5 ? 3 : streak === 4 ? 1.75 : 1;
          totalPayout += Math.round((bet / 5) * VEGAS_SYMBOLS[base].mult * factor);
        }
      });

      const big = hitSeven || totalPayout >= bet * 4;
      setGrid(finalGrid);
      setWinCells(matched);
      setWinPaylines(paylines);
      setIsBigWin(big);
      setSpinning(false);
      onSettle(bet, totalPayout, 'Vegas 777 Slot');

      if (totalPayout > 0) {
        sound.playWin();
        setLastWin(totalPayout);
        if (big) {
          setStatus(
            lang === 'zh'
              ? `🔥 777 超级爆奖 +${totalPayout.toLocaleString()} 金币！`
              : `🔥 VEGAS 777 JACKPOT +${totalPayout.toLocaleString()} Coins!`
          );
          voice.speak('thang');
          onBigWin(hitSeven ? 'TRIPLE 777 JACKPOT!' : 'VEGAS BIG WIN!', totalPayout);
          onOutcome('win', hitSeven ? '🎰 TRIPLE 777 JACKPOT' : '🎰 VEGAS 777 VIP', `+${totalPayout.toLocaleString()} Coins`);
        } else {
          setStatus(
            lang === 'zh'
              ? `⚡ 连线中奖 +${totalPayout.toLocaleString()} 金币！`
              : `⚡ LINE WIN +${totalPayout.toLocaleString()} Coins!`
          );
        }
      } else {
        setLastWin(0);
        setStatus(lang === 'zh' ? '再转一次冲击 777 超级大奖！' : 'Spin again to chase the Triple 777 Jackpot!');
      }
    };

    finishRef.current = finalize;

    const firstStop = turbo ? 380 : 820;
    const stepMs = turbo ? 115 : 275;
    for (let c = 0; c < 5; c++) {
      const tid = window.setTimeout(() => {
        if (settledRef.current) return;
        active[c] = false;
        setGrid((prev) => prev.map((col, idx) => (idx === c ? finalGrid[c] : col)));
        sound.playCard();
        setSpinningCols([...active]);
        setLandedCols((prev) => prev.map((v, idx) => (idx === c ? true : v)));
        if (c === 4) {
          timersRef.current.push(window.setTimeout(finalize, turbo ? 90 : 180));
        }
      }, firstStop + c * stepMs);
      timersRef.current.push(tid);
    }
  };

  useEffect(() => {
    if (autoCount > 0 && !spinning) {
      const t = window.setTimeout(() => {
        setAutoCount((c) => Math.max(0, c - 1));
        handleSpinOrSkip();
      }, turbo ? 600 : 1200);
      return () => window.clearTimeout(t);
    }
  }, [autoCount, spinning]);

  return (
    <div
      style={{
        borderRadius: 20,
        padding: '18px 20px 22px',
        background: 'radial-gradient(circle at 50% 0%, rgba(168,85,247,0.32), rgba(17,5,30,0.96) 62%)',
        border: '2.5px solid #f59e0b',
        boxShadow: '0 24px 60px rgba(0,0,0,0.9), inset 0 0 40px rgba(245,158,11,0.2)',
      }}
    >
      {/* Top Vegas 777 Grand Jackpot Ticker */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.18em', color: '#e879f9' }}>
            LAS VEGAS VIP · 5×3 PROGRESSIVE JACKPOT
          </div>
          <h2
            style={{
              margin: '2px 0 0',
              fontSize: 28,
              fontWeight: 900,
              background: 'linear-gradient(180deg,#fef08a,#f59e0b,#ef4444)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {lang === 'zh' ? '维加斯 777 老虎机' : 'VEGAS 777 JACKPOT'}
          </h2>
        </div>

        <div
          style={{
            padding: '8px 20px',
            borderRadius: 12,
            background: 'linear-gradient(135deg, #7f1d1d, #450a0a)',
            border: '2px solid #fde047',
            boxShadow: '0 0 22px rgba(251,191,36,0.45)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 900, color: '#fef08a', letterSpacing: '0.16em' }}>GRAND 777 POOL</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#ffffff' }}>{jackpotPool.toLocaleString()}</div>
        </div>
      </div>

      {/* 5x3 Vegas Reel Cabinet with Drop-Down Motion & Payline Beam */}
      <div
        onClick={() => spinning && handleSpinOrSkip()}
        title={spinning ? 'Click to Quick-Stop' : undefined}
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 10,
          padding: 14,
          borderRadius: 16,
          background: '#11051e',
          border: '3px solid #fde047',
          boxShadow: 'inset 0 0 36px rgba(0,0,0,0.95)',
          cursor: spinning ? 'pointer' : 'default',
          overflow: 'hidden',
        }}
      >
        <WinPaylineOverlay cols={5} rows={3} lines={winPaylines} winAmount={lastWin} isBigWin={isBigWin} />

        {grid.map((col, c) => (
          <div
            key={c}
            className={spinningCols[c] ? 'reel-col-spinning' : landedCols[c] ? 'reel-col-landed' : ''}
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            {col.map((symIdx, r) => {
              const sym = VEGAS_SYMBOLS[symIdx] ?? VEGAS_SYMBOLS[0];
              const isWin = winCells.has(`${c}-${r}`);
              return (
                <div
                  key={r}
                  style={{
                    height: 104,
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: sym.isSeven
                      ? 'radial-gradient(circle, rgba(220,38,38,0.45), rgba(17,5,30,0.95))'
                      : '#140826',
                    border: isWin ? '2.5px solid #fde047' : '1.5px solid rgba(251,191,36,0.32)',
                    boxShadow: isWin ? '0 0 26px rgba(253,224,71,0.95)' : 'inset 0 2px 10px rgba(0,0,0,0.75)',
                    transform: isWin ? 'scale(1.06)' : 'scale(1)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    padding: 4,
                  }}
                >
                  {sym.isSeven ? (
                    <div
                      style={{
                        fontSize: 42,
                        fontWeight: 900,
                        letterSpacing: '-0.04em',
                        background: 'linear-gradient(180deg, #fef08a 0%, #f59e0b 45%, #dc2626 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        filter: 'drop-shadow(0 0 12px rgba(251,191,36,0.85))',
                      }}
                    >
                      777
                    </div>
                  ) : (
                    <img
                      src={sym.img}
                      alt={sym.label}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        borderRadius: 8,
                        filter: isWin ? 'brightness(1.2) drop-shadow(0 0 12px #fde047)' : 'none',
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Status + Controls */}
      <div
        style={{
          marginTop: 14,
          textAlign: 'center',
          padding: '7px 14px',
          borderRadius: 10,
          background: 'rgba(0,0,0,0.58)',
          border: '1px solid rgba(251,191,36,0.45)',
          color: '#fef08a',
          fontWeight: 800,
          fontSize: 13,
        }}
      >
        {status}
      </div>

      <div
        style={{
          marginTop: 12,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: '12px 16px',
          borderRadius: 14,
          background: 'rgba(5,8,16,0.88)',
          border: '1px solid rgba(255,255,255,0.12)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 900, color: '#94a3b8' }}>BET</span>
          {BET_STEPS.map((amt) => (
            <button
              key={amt}
              type="button"
              disabled={spinning}
              onClick={() => setBet(amt)}
              style={{
                padding: '6px 10px',
                borderRadius: 8,
                border: bet === amt ? '2px solid #fde047' : '1px solid rgba(255,255,255,0.14)',
                background: bet === amt ? '#d97706' : 'rgba(255,255,255,0.06)',
                color: '#fff',
                fontWeight: 800,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {amt >= 1000 ? `${amt / 1000}K` : amt}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 800 }}>BALANCE</div>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#fde047' }}>{balance.toLocaleString()}</div>
          </div>
          <div>
            <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 800 }}>WIN</div>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#4ade80' }}>+{lastWin.toLocaleString()}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setTurbo(!turbo)}
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              border: turbo ? '1.5px solid #fde047' : '1px solid rgba(255,255,255,0.18)',
              background: turbo ? 'rgba(251,191,36,0.22)' : 'rgba(255,255,255,0.06)',
              color: '#fff',
              fontWeight: 800,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            ⚡ {turbo ? 'TURBO' : 'NORMAL'}
          </button>
          <button
            type="button"
            onClick={() => setAutoCount(autoCount > 0 ? 0 : 10)}
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              border: autoCount > 0 ? '1.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.18)',
              background: autoCount > 0 ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.06)',
              color: '#fff',
              fontWeight: 800,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {autoCount > 0 ? `⏹ AUTO (${autoCount})` : '🔄 AUTO x10'}
          </button>
          <button
            type="button"
            onClick={handleSpinOrSkip}
            style={{
              padding: '12px 26px',
              borderRadius: 999,
              border: spinning ? '2px solid #fca5a5' : '2px solid #fef08a',
              background: spinning
                ? 'linear-gradient(135deg, #dc2626, #991b1b)'
                : 'linear-gradient(135deg, #d97706, #f59e0b)',
              color: '#fff',
              fontWeight: 900,
              fontSize: 15,
              cursor: 'pointer',
              boxShadow: spinning ? '0 0 22px rgba(239,68,68,0.85)' : '0 0 22px rgba(245,158,11,0.8)',
              minWidth: 132,
            }}
          >
            {spinning
              ? lang === 'zh'
                ? '⏩ 立即停止'
                : '⏩ SKIP / STOP'
              : lang === 'zh'
              ? '🎰 旋转'
              : '🎰 SPIN'}
          </button>
        </div>
      </div>
    </div>
  );
};
