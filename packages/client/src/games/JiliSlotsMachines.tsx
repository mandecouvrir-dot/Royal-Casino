import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../utils/sound';
import { voice } from '../utils/voice';
import { WinPayline, WinPaylineOverlay } from '../components/WinPaylineOverlay';

type Lang = 'en' | 'zh';

export interface JiliMachineProps {
  balance: number;
  winRateBias: number;
  lang: Lang;
  onWager: (stake: number, reason: string) => boolean;
  onSettle: (stake: number, payout: number, reason: string) => void;
  onOutcome: (type: 'win' | 'lose' | 'draw', title: string, amountText?: string) => void;
  onBigWin: (title: string, sub: string) => void;
}

const BET_STEPS = [100, 500, 1000, 2500, 5000, 10000];

/**
 * Reusable staggered drop-down reel spin controller with instant Quick-Stop (Skip).
 * - Rolls symbols downward column-by-column at a comfortable speed (~1.8s–2.0s normal, ~0.75s turbo).
 * - Stops reels left-to-right with a crisp drop-down bounce.
 * - Allows the player to click STOP / SKIP or tap the reels to slam-stop instantly.
 */
function useStaggeredReelSpin(colCount: number) {
  const [spinningCols, setSpinningCols] = useState<boolean[]>(() => Array(colCount).fill(false));
  const [landedCols, setLandedCols] = useState<boolean[]>(() => Array(colCount).fill(false));
  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);
  const finishCallbackRef = useRef<(() => void) | null>(null);
  const settledRef = useRef(false);

  const clearAll = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => () => clearAll(), []);

  const startSpin = (opts: {
    turbo: boolean;
    onTickSpinningCols: (activeCols: boolean[]) => void;
    onLockCol: (colIdx: number) => void;
    onFinishAll: () => void;
  }) => {
    clearAll();
    settledRef.current = false;

    const active = Array(colCount).fill(true);
    setSpinningCols([...active]);
    setLandedCols(Array(colCount).fill(false));

    // Roll symbols downward smoothly every 85ms (normal) or 55ms (turbo)
    intervalRef.current = window.setInterval(() => {
      opts.onTickSpinningCols(active);
    }, opts.turbo ? 55 : 85);

    const finalize = () => {
      if (settledRef.current) return;
      settledRef.current = true;
      clearAll();
      for (let c = 0; c < colCount; c++) {
        if (active[c]) {
          active[c] = false;
          opts.onLockCol(c);
        }
      }
      setSpinningCols(Array(colCount).fill(false));
      setLandedCols(Array(colCount).fill(true));
      finishCallbackRef.current = null;
      opts.onFinishAll();
    };

    finishCallbackRef.current = finalize;

    const firstStopMs = opts.turbo ? 380 : 820;
    const stepMs = opts.turbo ? 115 : 275;

    for (let c = 0; c < colCount; c++) {
      const stopAt = firstStopMs + c * stepMs;
      const tid = window.setTimeout(() => {
        if (settledRef.current) return;
        active[c] = false;
        opts.onLockCol(c);
        sound.playCard();
        setSpinningCols([...active]);
        setLandedCols((prev) => {
          const next = [...prev];
          next[c] = true;
          return next;
        });

        if (c === colCount - 1) {
          const endTid = window.setTimeout(finalize, opts.turbo ? 90 : 180);
          timersRef.current.push(endTid);
        }
      }, stopAt);
      timersRef.current.push(tid);
    }
  };

  const skipSpin = () => {
    if (finishCallbackRef.current) {
      sound.playCard();
      finishCallbackRef.current();
    }
  };

  return { spinningCols, landedCols, startSpin, skipSpin };
}

/* ============================================================================
   1. JILI SUPER ACE — 5x4 Cascading Card Reels (Real GitHub PNG Card Sprites!)
   ============================================================================ */
interface SuperAceCardDef {
  id: string;
  img: string;
  goldImg: string;
  mult: number;
  isWild?: boolean;
}

const SUPER_ACE_CARDS: SuperAceCardDef[] = [
  { id: 'wild', img: '/assets/jili/super-ace/wild.png', goldImg: '/assets/jili/super-ace/red_wildCard.png', mult: 12, isWild: true },
  { id: 'ace', img: '/assets/jili/super-ace/aceCard.png', goldImg: '/assets/jili/super-ace/golden_aceCard.png', mult: 8 },
  { id: 'king', img: '/assets/jili/super-ace/kingCard.png', goldImg: '/assets/jili/super-ace/golden_kingCard.png', mult: 6 },
  { id: 'queen', img: '/assets/jili/super-ace/queenCard.png', goldImg: '/assets/jili/super-ace/golden_queenCard.png', mult: 5 },
  { id: 'jack', img: '/assets/jili/super-ace/jackCard.png', goldImg: '/assets/jili/super-ace/golden_jackCard.png', mult: 4 },
  { id: 'spade', img: '/assets/jili/super-ace/spadeCard.png', goldImg: '/assets/jili/super-ace/golden_spadeCard.png', mult: 3 },
  { id: 'heart', img: '/assets/jili/super-ace/heartCard.png', goldImg: '/assets/jili/super-ace/golden_heartCard.png', mult: 2.5 },
  { id: 'diamond', img: '/assets/jili/super-ace/diamondCard.png', goldImg: '/assets/jili/super-ace/golden_diamondCard.png', mult: 2 },
  { id: 'club', img: '/assets/jili/super-ace/flowerCard.png', goldImg: '/assets/jili/super-ace/golden_flowerCard.png', mult: 2 },
];

interface SuperAceCell {
  cardIdx: number;
  isGolden: boolean;
}

const SA_MULT_LADDER = [1, 2, 3, 5];

export const SuperAceMachine: React.FC<JiliMachineProps> = ({
  balance,
  winRateBias,
  lang,
  onWager,
  onSettle,
  onOutcome,
  onBigWin,
}) => {
  const [bet, setBet] = useState(500);
  const [spinning, setSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoCount, setAutoCount] = useState(0);
  const [comboStep, setComboStep] = useState(0);
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const [winPaylines, setWinPaylines] = useState<WinPayline[]>([]);
  const [lastWin, setLastWin] = useState(0);
  const [isBigWin, setIsBigWin] = useState(false);
  const [status, setStatus] = useState(
    lang === 'zh' ? '1024路黄金牌连消 · 点击 SPIN 开始！' : '1,024 WAYS · Golden Cards turn into Joker Wilds!'
  );

  const randomCell = (c: number): SuperAceCell => ({
    cardIdx: 1 + Math.floor(Math.random() * (SUPER_ACE_CARDS.length - 1)),
    isGolden: c >= 1 && c <= 3 && Math.random() < 0.24,
  });

  const makeGrid = (): SuperAceCell[][] =>
    Array.from({ length: 5 }, (_, c) => Array.from({ length: 4 }, () => randomCell(c)));

  const [grid, setGrid] = useState<SuperAceCell[][]>(makeGrid);
  const { spinningCols, landedCols, startSpin, skipSpin } = useStaggeredReelSpin(5);

  const handleSpinOrSkip = () => {
    if (spinning) {
      skipSpin();
      return;
    }
    if (!onWager(bet, 'JILI Super Ace')) {
      setAutoCount(0);
      setStatus(lang === 'zh' ? '余额不足！' : 'Insufficient balance!');
      return;
    }

    setSpinning(true);
    setWinCells(new Set());
    setWinPaylines([]);
    setIsBigWin(false);
    sound.playChip();
    setStatus(lang === 'zh' ? '🃏 发牌下落中... (点击可跳过)' : '🃏 REELS DROPPING... (Click STOP / Reels to Quick-Skip)');

    // Pre-roll final grid
    const finalGrid = makeGrid();
    const forceHit = Math.random() * 100 < winRateBias * 0.88;
    if (forceHit) {
      const target = 1 + Math.floor(Math.random() * 5);
      const len = 3 + Math.floor(Math.random() * 3);
      for (let c = 0; c < len; c++) {
        const r = Math.floor(Math.random() * 4);
        finalGrid[c][r] = {
          cardIdx: Math.random() < 0.18 ? 0 : target,
          isGolden: c >= 1 && c <= 3 && Math.random() < 0.55,
        };
      }
    }

    const activeMult = SA_MULT_LADDER[comboStep];

    startSpin({
      turbo,
      onTickSpinningCols: (active) => {
        setGrid((prev) =>
          prev.map((col, c) => (active[c] ? [randomCell(c), ...col.slice(0, 3)] : col))
        );
      },
      onLockCol: (c) => {
        setGrid((prev) => prev.map((col, idx) => (idx === c ? finalGrid[c] : col)));
      },
      onFinishAll: () => {
        const matched = new Set<string>();
        const paylines: WinPayline[] = [];
        let totalPayout = 0;

        for (let sym = 1; sym < SUPER_ACE_CARDS.length; sym++) {
          let ways = 1;
          let streak = 0;
          const coords: string[] = [];
          const linePts: Array<[number, number]> = [];
          for (let c = 0; c < 5; c++) {
            const colMatches: number[] = [];
            for (let r = 0; r < 4; r++) {
              const idx = finalGrid[c][r].cardIdx;
              if (idx === sym || idx === 0) colMatches.push(r);
            }
            if (colMatches.length > 0) {
              streak++;
              ways *= colMatches.length;
              colMatches.forEach((r) => coords.push(`${c}-${r}`));
              linePts.push([c, colMatches[0]]);
            } else {
              break;
            }
          }
          if (streak >= 3) {
            coords.forEach((k) => matched.add(k));
            paylines.push({ points: linePts });
            const factor = streak === 5 ? 2.6 : streak === 4 ? 1.55 : 1;
            totalPayout += Math.round((bet / 4) * SUPER_ACE_CARDS[sym].mult * factor * ways * activeMult);
          }
        }

        const resolvedGrid = finalGrid.map((col) => col.map((cell) => ({ ...cell })));
        matched.forEach((key) => {
          const [cs, rs] = key.split('-').map(Number);
          if (resolvedGrid[cs][rs].isGolden) {
            resolvedGrid[cs][rs] = { cardIdx: 0, isGolden: true };
          }
        });

        const big = totalPayout >= bet * 4;
        setGrid(resolvedGrid);
        setWinCells(matched);
        setWinPaylines(paylines);
        setIsBigWin(big);
        setSpinning(false);
        onSettle(bet, totalPayout, 'JILI Super Ace');

        if (totalPayout > 0) {
          sound.playWin();
          setLastWin(totalPayout);
          setComboStep((s) => Math.min(SA_MULT_LADDER.length - 1, s + 1));
          if (big) {
            setStatus(
              lang === 'zh'
                ? `🔥 超级爆奖 +${totalPayout.toLocaleString()} 金币！(倍率 x${activeMult})`
                : `🔥 MEGA JACKPOT +${totalPayout.toLocaleString()} Coins! (x${activeMult})`
            );
            voice.speak('thang');
            onBigWin('SUPER ACE MEGA WIN!', `+${totalPayout.toLocaleString()} Coins (x${activeMult})`);
            onOutcome('win', '👑 JILI SUPER ACE', `+${totalPayout.toLocaleString()} Coins`);
          } else {
            setStatus(
              lang === 'zh'
                ? `⚡ 连线中奖 +${totalPayout.toLocaleString()} 金币！(倍率 x${activeMult})`
                : `⚡ LINE WIN +${totalPayout.toLocaleString()} Coins! (x${activeMult})`
            );
          }
        } else {
          setComboStep(0);
          setLastWin(0);
          setStatus(lang === 'zh' ? '继续旋转触发黄金王牌百搭！' : 'Spin again to unlock Golden Joker Wilds!');
        }
      },
    });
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
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        border: '2px solid rgba(251,191,36,0.65)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.85), inset 0 0 40px rgba(251,191,36,0.18)',
        backgroundImage: `linear-gradient(180deg, rgba(16,4,8,0.55) 0%, rgba(28,8,12,0.82) 100%), url(/assets/jili/bgs/super-ace.jpg)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        padding: '16px 18px 20px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src="/assets/jili/super-ace/super-ace-03.png"
            alt="Super Ace"
            style={{ height: 54, objectFit: 'contain', filter: 'drop-shadow(0 4px 12px rgba(251,191,36,0.65))' }}
          />
          <div>
            <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.16em', color: '#fde047', textTransform: 'uppercase' }}>
              JILI · 1,024 WAYS CASCADING
            </div>
            <div style={{ fontSize: 12, color: '#fecdd3' }}>
              {lang === 'zh' ? '黄金牌中奖即变王牌百搭' : 'Golden Cards morph into Joker Wilds'}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 10px',
            borderRadius: 999,
            background: 'rgba(15, 4, 8, 0.82)',
            border: '1.5px solid rgba(251,191,36,0.55)',
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 900, color: '#fda4af', letterSpacing: '0.1em', marginRight: 4 }}>COMBO</span>
          {SA_MULT_LADDER.map((m, idx) => {
            const active = idx === comboStep;
            return (
              <div
                key={m}
                style={{
                  padding: '5px 12px',
                  borderRadius: 999,
                  fontWeight: 900,
                  fontSize: 14,
                  background: active ? 'linear-gradient(135deg,#fde047,#f59e0b)' : 'rgba(255,255,255,0.06)',
                  color: active ? '#451a03' : '#94a3b8',
                  boxShadow: active ? '0 0 18px rgba(251,191,36,0.85)' : 'none',
                  transform: active ? 'scale(1.12)' : 'scale(1)',
                  transition: 'all 0.2s',
                }}
              >
                x{m}
              </div>
            );
          })}
        </div>
      </div>

      {/* 5x4 Real Card Sprite Reel Frame (Click reels while spinning to Quick-Skip!) */}
      <div
        onClick={() => spinning && skipSpin()}
        title={spinning ? 'Click to Quick-Stop' : undefined}
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 10,
          padding: 14,
          borderRadius: 16,
          background: 'linear-gradient(180deg, rgba(14,4,8,0.92), rgba(45,10,18,0.94))',
          border: '3px solid #f59e0b',
          boxShadow: 'inset 0 0 36px rgba(0,0,0,0.9), 0 0 28px rgba(245,158,11,0.3)',
          cursor: spinning ? 'pointer' : 'default',
          overflow: 'hidden',
        }}
      >
        <WinPaylineOverlay cols={5} rows={4} lines={winPaylines} winAmount={lastWin} isBigWin={isBigWin} />

        {grid.map((col, c) => (
          <div
            key={c}
            className={spinningCols[c] ? 'reel-col-spinning' : landedCols[c] ? 'reel-col-landed' : ''}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              background: 'linear-gradient(180deg, rgba(127,29,29,0.28), rgba(0,0,0,0.55), rgba(127,29,29,0.28))',
              borderRadius: 10,
              padding: 6,
              border: '1px solid rgba(251,191,36,0.22)',
            }}
          >
            {col.map((cell, r) => {
              const def = SUPER_ACE_CARDS[cell.cardIdx] ?? SUPER_ACE_CARDS[1];
              const isWin = winCells.has(`${c}-${r}`);
              const src = cell.isGolden ? def.goldImg : def.img;
              return (
                <div
                  key={r}
                  style={{
                    position: 'relative',
                    aspectRatio: '3 / 3.6',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: cell.isGolden
                      ? 'radial-gradient(circle, rgba(253,224,71,0.32), rgba(180,83,9,0.12))'
                      : 'rgba(0,0,0,0.35)',
                    border: isWin
                      ? '2.5px solid #fde047'
                      : cell.isGolden
                      ? '1.5px solid rgba(253,224,71,0.75)'
                      : '1px solid rgba(255,255,255,0.08)',
                    boxShadow: isWin
                      ? '0 0 24px rgba(253,224,71,0.95), inset 0 0 14px rgba(253,224,71,0.5)'
                      : cell.isGolden
                      ? '0 0 12px rgba(251,191,36,0.35)'
                      : 'none',
                    transform: isWin ? 'scale(1.06)' : 'scale(1)',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={src}
                    alt={def.id}
                    style={{
                      width: '92%',
                      height: '92%',
                      objectFit: 'contain',
                      filter: isWin ? 'drop-shadow(0 0 12px rgba(253,224,71,0.95))' : 'drop-shadow(0 4px 6px rgba(0,0,0,0.65))',
                    }}
                  />
                  {cell.isGolden && (
                    <span
                      style={{
                        position: 'absolute',
                        top: 3,
                        right: 4,
                        fontSize: 9,
                        fontWeight: 900,
                        padding: '1px 4px',
                        borderRadius: 4,
                        background: 'linear-gradient(135deg,#fde047,#d97706)',
                        color: '#451a03',
                      }}
                    >
                      GOLD
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <SlotConsoleBar
        bet={bet}
        setBet={setBet}
        balance={balance}
        lastWin={lastWin}
        status={status}
        spinning={spinning}
        turbo={turbo}
        setTurbo={setTurbo}
        autoCount={autoCount}
        setAutoCount={setAutoCount}
        onSpin={handleSpinOrSkip}
        spinImg="/assets/jili/super-ace/spin_btn.png"
        accent="#f59e0b"
        lang={lang}
      />
    </div>
  );
};

/* ============================================================================
   2. JILI FORTUNE GEMS — 3x3 Garuda Temple + 4th Multiplier Wheel (AAA 3D Icons!)
   ============================================================================ */
interface IconDef {
  id: string;
  img: string;
  mult: number;
}

const FORTUNE_GEMS_SYMBOLS: IconDef[] = [
  { id: 'garuda-wild', img: '/assets/jili/icons/fortune-gems/garuda-wild.png', mult: 25 },
  { id: 'ruby', img: '/assets/jili/icons/fortune-gems/ruby.png', mult: 15 },
  { id: 'sapphire', img: '/assets/jili/icons/fortune-gems/sapphire.png', mult: 12 },
  { id: 'emerald', img: '/assets/jili/icons/fortune-gems/emerald.png', mult: 10 },
  { id: 'A', img: '/assets/jili/icons/fortune-gems/A.png', mult: 6 },
  { id: 'K', img: '/assets/jili/icons/fortune-gems/K.png', mult: 5 },
  { id: 'Q', img: '/assets/jili/icons/fortune-gems/Q.png', mult: 4 },
  { id: 'J', img: '/assets/jili/icons/fortune-gems/J.png', mult: 3 },
];

const FG_PAYLINES: Array<Array<[number, number]>> = [
  [[0, 0], [1, 0], [2, 0]],
  [[0, 1], [1, 1], [2, 1]],
  [[0, 2], [1, 2], [2, 2]],
  [[0, 0], [1, 1], [2, 2]],
  [[0, 2], [1, 1], [2, 0]],
];

export const FortuneGemsMachine: React.FC<JiliMachineProps> = ({
  balance,
  winRateBias,
  lang,
  onWager,
  onSettle,
  onOutcome,
  onBigWin,
}) => {
  const [bet, setBet] = useState(500);
  const [extraBet, setExtraBet] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoCount, setAutoCount] = useState(0);
  const [wheelMults, setWheelMults] = useState<[number, number, number]>([2, 5, 10]);
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const [winPaylines, setWinPaylines] = useState<WinPayline[]>([]);
  const [lastWin, setLastWin] = useState(0);
  const [isBigWin, setIsBigWin] = useState(false);
  const [status, setStatus] = useState(
    lang === 'zh' ? '迦楼罗神庙3×3 + 第4轴超级倍率轮！' : 'Garuda 3×3 Temple + 4th Special Multiplier Wheel!'
  );

  const randSym = () => Math.floor(Math.random() * FORTUNE_GEMS_SYMBOLS.length);
  const makeGrid = () => Array.from({ length: 3 }, () => Array.from({ length: 3 }, randSym));

  const [grid, setGrid] = useState<number[][]>(makeGrid);
  // 4 reels total: 3 gem reels + 4th special multiplier wheel!
  const { spinningCols, landedCols, startSpin, skipSpin } = useStaggeredReelSpin(4);
  const effectiveBet = extraBet ? Math.round(bet * 1.5) : bet;

  const handleSpinOrSkip = () => {
    if (spinning) {
      skipSpin();
      return;
    }
    if (!onWager(effectiveBet, 'JILI Fortune Gems')) {
      setAutoCount(0);
      setStatus(lang === 'zh' ? '余额不足！' : 'Insufficient balance!');
      return;
    }

    setSpinning(true);
    setWinCells(new Set());
    setWinPaylines([]);
    setIsBigWin(false);
    sound.playChip();
    setStatus(lang === 'zh' ? '💎 宝石下落中... (点击可跳过)' : '💎 GEMS DROPPING... (Click STOP / Reels to Quick-Skip)');

    const finalGrid = makeGrid();
    const forceHit = Math.random() * 100 < (extraBet ? winRateBias * 0.96 : winRateBias * 0.85);
    if (forceHit) {
      const line = FG_PAYLINES[Math.floor(Math.random() * FG_PAYLINES.length)];
      const sym = randSym();
      line.forEach(([c, r]) => {
        finalGrid[c][r] = Math.random() < 0.2 ? 0 : sym;
      });
    }

    const pool = extraBet ? [2, 3, 5, 10, 15] : [1, 2, 3, 5, 10, 15];
    const finalWheel: [number, number, number] = [
      pool[Math.floor(Math.random() * pool.length)],
      pool[Math.floor(Math.random() * pool.length)],
      pool[Math.floor(Math.random() * pool.length)],
    ];

    startSpin({
      turbo,
      onTickSpinningCols: (active) => {
        setGrid((prev) =>
          prev.map((col, c) => (active[c] ? [randSym(), ...col.slice(0, 2)] : col))
        );
        if (active[3]) {
          setWheelMults((prev) => [pool[Math.floor(Math.random() * pool.length)], prev[0], prev[1]]);
        }
      },
      onLockCol: (c) => {
        if (c < 3) {
          setGrid((prev) => prev.map((col, idx) => (idx === c ? finalGrid[c] : col)));
        } else {
          setWheelMults(finalWheel);
        }
      },
      onFinishAll: () => {
        const midM = finalWheel[1];
        const matched = new Set<string>();
        const paylines: WinPayline[] = [];
        let totalPayout = 0;

        FG_PAYLINES.forEach((line) => {
          const vals = line.map(([c, r]) => finalGrid[c][r]);
          const base = vals.find((v) => v !== 0) ?? 0;
          if (vals.every((v) => v === base || v === 0)) {
            line.forEach(([c, r]) => matched.add(`${c}-${r}`));
            paylines.push({ points: line });
            totalPayout += Math.round((bet / 5) * FORTUNE_GEMS_SYMBOLS[base].mult * midM);
          }
        });

        const big = totalPayout >= effectiveBet * 4;
        setGrid(finalGrid);
        setWheelMults(finalWheel);
        setWinCells(matched);
        setWinPaylines(paylines);
        setIsBigWin(big);
        setSpinning(false);
        onSettle(effectiveBet, totalPayout, 'JILI Fortune Gems');

        if (totalPayout > 0) {
          sound.playWin();
          setLastWin(totalPayout);
          if (big) {
            setStatus(
              lang === 'zh'
                ? `🔥 迦楼罗爆奖 +${totalPayout.toLocaleString()} 金币！(第4轴 x${midM})`
                : `🔥 GARUDA JACKPOT +${totalPayout.toLocaleString()} Coins! (4th Wheel x${midM})`
            );
            voice.speak('thang');
            onBigWin(`FORTUNE GEMS x${midM}!`, `+${totalPayout.toLocaleString()} Coins`);
            onOutcome('win', '💎 JILI FORTUNE GEMS', `+${totalPayout.toLocaleString()} Coins`);
          } else {
            setStatus(
              lang === 'zh'
                ? `⚡ 宝石连线 +${totalPayout.toLocaleString()} 金币！(第4轴 x${midM})`
                : `⚡ GEM LINE WIN +${totalPayout.toLocaleString()} Coins! (4th Wheel x${midM})`
            );
          }
        } else {
          setLastWin(0);
          setStatus(lang === 'zh' ? '开启 EXTRA BET 去除 x1 倍率，爆奖更高！' : 'Enable EXTRA BET to remove x1 from the 4th Wheel!');
        }
      },
    });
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
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        border: '2px solid rgba(52,211,153,0.7)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.85), inset 0 0 40px rgba(16,185,129,0.2)',
        backgroundImage: `linear-gradient(180deg, rgba(2,28,22,0.52) 0%, rgba(4,24,18,0.86) 100%), url(/assets/jili/bgs/fortune-gems.jpg)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        padding: '16px 18px 20px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.18em', color: '#6ee7b7', textTransform: 'uppercase' }}>
            JILI · GARUDA TEMPLE 3×3 + MULTIPLIER REEL
          </div>
          <h2
            style={{
              margin: '2px 0 0',
              fontSize: 28,
              fontWeight: 900,
              background: 'linear-gradient(180deg,#fef08a,#f59e0b)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {lang === 'zh' ? '迦罗宝石 FORTUNE GEMS' : 'FORTUNE GEMS'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setExtraBet((v) => !v)}
          style={{
            padding: '10px 18px',
            borderRadius: 12,
            border: extraBet ? '2px solid #fde047' : '1.5px solid rgba(52,211,153,0.5)',
            background: extraBet ? 'linear-gradient(135deg,#f59e0b,#b45309)' : 'rgba(6,78,59,0.75)',
            color: '#fff',
            fontWeight: 900,
            fontSize: 13,
            cursor: 'pointer',
            boxShadow: extraBet ? '0 0 22px rgba(251,191,36,0.75)' : 'none',
          }}
        >
          ⚡ EXTRA BET (1.5x): {extraBet ? 'ON · NO x1!' : 'OFF'}
        </button>
      </div>

      <div
        onClick={() => spinning && skipSpin()}
        title={spinning ? 'Click to Quick-Stop' : undefined}
        style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 14, alignItems: 'stretch', cursor: spinning ? 'pointer' : 'default' }}
      >
        <div
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            padding: 14,
            borderRadius: 16,
            background: 'linear-gradient(180deg, rgba(6,24,19,0.95), rgba(4,16,12,0.97))',
            border: '3px solid #eab308',
            boxShadow: 'inset 0 0 32px rgba(0,0,0,0.9)',
            overflow: 'hidden',
          }}
        >
          <WinPaylineOverlay cols={3} rows={3} lines={winPaylines} winAmount={lastWin} isBigWin={isBigWin} />

          {grid.map((col, c) => (
            <div
              key={c}
              className={spinningCols[c] ? 'reel-col-spinning' : landedCols[c] ? 'reel-col-landed' : ''}
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              {col.map((symIdx, r) => {
                const sym = FORTUNE_GEMS_SYMBOLS[symIdx] ?? FORTUNE_GEMS_SYMBOLS[0];
                const isWin = winCells.has(`${c}-${r}`);
                return (
                  <div
                    key={r}
                    style={{
                      height: 112,
                      borderRadius: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: '#061813',
                      border: isWin ? '2.5px solid #fde047' : '1.5px solid rgba(234,179,8,0.38)',
                      boxShadow: isWin ? '0 0 26px rgba(253,224,71,0.95), inset 0 0 16px rgba(253,224,71,0.35)' : 'inset 0 2px 10px rgba(0,0,0,0.7)',
                      transform: isWin ? 'scale(1.06)' : 'scale(1)',
                      transition: 'transform 0.2s, box-shadow 0.2s',
                      overflow: 'hidden',
                      padding: 4,
                    }}
                  >
                    <img
                      src={sym.img}
                      alt={sym.id}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        borderRadius: 8,
                        filter: isWin ? 'brightness(1.18) drop-shadow(0 0 12px #fde047)' : 'none',
                      }}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Dedicated 4th Special Multiplier Wheel Reel */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '12px 10px',
            borderRadius: 16,
            background: 'linear-gradient(180deg, #78350f, #451a03, #78350f)',
            border: '3px solid #fde047',
            boxShadow: '0 0 26px rgba(251,191,36,0.45), inset 0 0 20px rgba(0,0,0,0.85)',
            overflow: 'hidden',
          }}
        >
          <div style={{ textAlign: 'center', fontSize: 10, fontWeight: 900, letterSpacing: '0.14em', color: '#fef08a' }}>
            WIN MULT
          </div>
          <div
            className={spinningCols[3] ? 'reel-col-spinning' : landedCols[3] ? 'reel-col-landed' : ''}
            style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
          >
            {wheelMults.map((m, idx) => {
              const isCenter = idx === 1;
              return (
                <div
                  key={idx}
                  style={{
                    height: isCenter ? 104 : 74,
                    borderRadius: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: isCenter ? 36 : 22,
                    fontWeight: 900,
                    background: isCenter ? 'linear-gradient(135deg, #fef08a, #f59e0b, #b45309)' : 'rgba(0,0,0,0.48)',
                    color: isCenter ? '#451a03' : '#fcd34d',
                    border: isCenter ? '2.5px solid #ffffff' : '1px solid rgba(253,224,71,0.3)',
                    boxShadow: isCenter ? '0 0 24px rgba(253,224,71,0.95)' : 'none',
                    opacity: isCenter ? 1 : 0.6,
                  }}
                >
                  x{m}
                </div>
              );
            })}
          </div>
          <div style={{ textAlign: 'center', fontSize: 10, fontWeight: 800, color: '#fde68a' }}>UP TO x15</div>
        </div>
      </div>

      <SlotConsoleBar
        bet={bet}
        setBet={setBet}
        balance={balance}
        lastWin={lastWin}
        status={status}
        spinning={spinning}
        turbo={turbo}
        setTurbo={setTurbo}
        autoCount={autoCount}
        setAutoCount={setAutoCount}
        onSpin={handleSpinOrSkip}
        accent="#10b981"
        lang={lang}
      />
    </div>
  );
};

/* ============================================================================
   3. JILI GOLDEN EMPIRE — 6-Reel Mayan Megaways + Top Horizontal Reel (AAA 3D Icons!)
   ============================================================================ */
const MAYAN_SYMBOLS: IconDef[] = [
  { id: 'wild', img: '/assets/jili/icons/golden-empire/wild.png', mult: 18 },
  { id: 'sun-god', img: '/assets/jili/icons/golden-empire/sun-god.png', mult: 12 },
  { id: 'jade-king', img: '/assets/jili/icons/golden-empire/jade-king.png', mult: 9 },
  { id: 'jaguar', img: '/assets/jili/icons/golden-empire/jaguar.png', mult: 7 },
  { id: 'temple', img: '/assets/jili/icons/golden-empire/temple.png', mult: 15 },
  { id: 'rune-a', img: '/assets/jili/icons/golden-empire/rune-a.png', mult: 4 },
  { id: 'rune-k', img: '/assets/jili/icons/golden-empire/rune-k.png', mult: 3.5 },
  { id: 'rune-q', img: '/assets/jili/icons/golden-empire/rune-q.png', mult: 3 },
];

export const GoldenEmpireMachine: React.FC<JiliMachineProps> = ({
  balance,
  winRateBias,
  lang,
  onWager,
  onSettle,
  onOutcome,
  onBigWin,
}) => {
  const [bet, setBet] = useState(500);
  const [spinning, setSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoCount, setAutoCount] = useState(0);
  const [waysCount, setWaysCount] = useState(14400);
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const [winPaylines, setWinPaylines] = useState<WinPayline[]>([]);
  const [lastWin, setLastWin] = useState(0);
  const [isBigWin, setIsBigWin] = useState(false);
  const [status, setStatus] = useState(
    lang === 'zh' ? '玛雅黄金帝国 6轴 32,400路 Megaways！' : 'Mayan 6-Reel Megaways · Up to 32,400 Ways to Win!'
  );

  const randSym = () => Math.floor(Math.random() * MAYAN_SYMBOLS.length);
  const randCell = () => ({ sym: randSym(), goldFrame: Math.random() < 0.22 });
  const makeTopReel = () => Array.from({ length: 4 }, randSym);
  const makeGrid = () => Array.from({ length: 6 }, () => Array.from({ length: 4 }, randCell));

  const [topReel, setTopReel] = useState<number[]>(makeTopReel);
  const [grid, setGrid] = useState(makeGrid);
  const { spinningCols, landedCols, startSpin, skipSpin } = useStaggeredReelSpin(6);

  const handleSpinOrSkip = () => {
    if (spinning) {
      skipSpin();
      return;
    }
    if (!onWager(bet, 'JILI Golden Empire')) {
      setAutoCount(0);
      setStatus(lang === 'zh' ? '余额不足！' : 'Insufficient balance!');
      return;
    }

    setSpinning(true);
    setWinCells(new Set());
    setWinPaylines([]);
    setIsBigWin(false);
    sound.playChip();
    setStatus(lang === 'zh' ? '🏛️ 石碑逐列坠落中... (点击可跳过)' : '🏛️ MAYAN REELS DROPPING... (Click STOP / Reels to Quick-Skip)');

    const finalTop = makeTopReel();
    const finalGrid = makeGrid();
    const forceHit = Math.random() * 100 < winRateBias * 0.88;
    if (forceHit) {
      const sym = 1 + Math.floor(Math.random() * 5);
      const len = 3 + Math.floor(Math.random() * 4);
      for (let c = 0; c < len; c++) {
        const r = Math.floor(Math.random() * 4);
        finalGrid[c][r] = { sym: Math.random() < 0.2 ? 0 : sym, goldFrame: Math.random() < 0.5 };
      }
    }

    startSpin({
      turbo,
      onTickSpinningCols: (active) => {
        setGrid((prev) =>
          prev.map((col, c) => (active[c] ? [randCell(), ...col.slice(0, 3)] : col))
        );
        setTopReel((prev) => [...prev.slice(1), randSym()]);
      },
      onLockCol: (c) => {
        setGrid((prev) => prev.map((col, idx) => (idx === c ? finalGrid[c] : col)));
        if (c === 4) setTopReel(finalTop);
      },
      onFinishAll: () => {
        setWaysCount(4096 + Math.floor(Math.random() * 28304));

        const matched = new Set<string>();
        const paylines: WinPayline[] = [];
        let totalPayout = 0;

        for (let sym = 1; sym < MAYAN_SYMBOLS.length; sym++) {
          let streak = 0;
          const coords: string[] = [];
          const pts: Array<[number, number]> = [];
          for (let c = 0; c < 6; c++) {
            const hits: number[] = [];
            for (let r = 0; r < 4; r++) {
              if (finalGrid[c][r].sym === sym || finalGrid[c][r].sym === 0) hits.push(r);
            }
            if (c >= 1 && c <= 4 && (finalTop[c - 1] === sym || finalTop[c - 1] === 0)) {
              coords.push(`top-${c - 1}`);
              if (hits.length === 0) hits.push(0);
            }
            if (hits.length > 0) {
              streak++;
              hits.forEach((r) => coords.push(`${c}-${r}`));
              pts.push([c, hits[0]]);
            } else {
              break;
            }
          }
          if (streak >= 3) {
            coords.forEach((k) => matched.add(k));
            paylines.push({ points: pts });
            const factor = streak === 6 ? 3.2 : streak === 5 ? 2.2 : streak === 4 ? 1.5 : 1;
            totalPayout += Math.round((bet / 4) * MAYAN_SYMBOLS[sym].mult * factor);
          }
        }

        const big = totalPayout >= bet * 4;
        setTopReel(finalTop);
        setGrid(finalGrid);
        setWinCells(matched);
        setWinPaylines(paylines);
        setIsBigWin(big);
        setSpinning(false);
        onSettle(bet, totalPayout, 'JILI Golden Empire');

        if (totalPayout > 0) {
          sound.playWin();
          setLastWin(totalPayout);
          if (big) {
            setStatus(
              lang === 'zh'
                ? `🔥 黄金帝国大爆奖 +${totalPayout.toLocaleString()} 金币！`
                : `🔥 GOLDEN EMPIRE JACKPOT +${totalPayout.toLocaleString()} Coins!`
            );
            voice.speak('thang');
            onBigWin('GOLDEN EMPIRE JACKPOT!', `+${totalPayout.toLocaleString()} Coins`);
            onOutcome('win', '🏛️ JILI GOLDEN EMPIRE', `+${totalPayout.toLocaleString()} Coins`);
          } else {
            setStatus(
              lang === 'zh'
                ? `⚡ 神殿连线 +${totalPayout.toLocaleString()} 金币！`
                : `⚡ MAYAN LINE WIN +${totalPayout.toLocaleString()} Coins!`
            );
          }
        } else {
          setLastWin(0);
          setStatus(lang === 'zh' ? '集齐金框图腾触发神殿百搭！' : 'Match Golden-Frame Totems across 6 Reels!');
        }
      },
    });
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
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        border: '2px solid rgba(251,146,60,0.75)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.85), inset 0 0 40px rgba(245,158,11,0.22)',
        backgroundImage: `linear-gradient(180deg, rgba(28,12,2,0.52) 0%, rgba(20,8,2,0.88) 100%), url(/assets/jili/bgs/golden-empire.jpg)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        padding: '16px 18px 20px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.18em', color: '#fdba74', textTransform: 'uppercase' }}>
            JILI · 6-REEL INCA TEMPLE MEGAWAYS
          </div>
          <h2
            style={{
              margin: '2px 0 0',
              fontSize: 28,
              fontWeight: 900,
              background: 'linear-gradient(180deg,#fef08a,#f97316)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {lang === 'zh' ? '黄金帝国 GOLDEN EMPIRE' : 'GOLDEN EMPIRE'}
          </h2>
        </div>

        <div
          style={{
            padding: '8px 18px',
            borderRadius: 12,
            background: 'linear-gradient(135deg, rgba(124,45,18,0.92), rgba(67,20,7,0.95))',
            border: '2px solid #fbbf24',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 900, color: '#fed7aa', letterSpacing: '0.14em' }}>MEGAWAYS</div>
          <div style={{ fontSize: 20, fontWeight: 900, color: '#fde047' }}>{waysCount.toLocaleString()}</div>
        </div>
      </div>

      {/* Top Horizontal 4-Block Mayan Bonus Reel */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 4fr 1fr', gap: 8, marginBottom: 8 }}>
        <div />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 8,
            padding: 8,
            borderRadius: 12,
            background: '#140903',
            border: '2px solid #f59e0b',
          }}
        >
          {topReel.map((symIdx, idx) => {
            const sym = MAYAN_SYMBOLS[symIdx] ?? MAYAN_SYMBOLS[0];
            const isWin = winCells.has(`top-${idx}`);
            return (
              <div
                key={idx}
                style={{
                  height: 68,
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#140903',
                  border: isWin ? '2.5px solid #fde047' : '1.5px solid rgba(251,191,36,0.35)',
                  boxShadow: isWin ? '0 0 18px rgba(253,224,71,0.95)' : 'none',
                  padding: 3,
                }}
              >
                <img src={sym.img} alt={sym.id} style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 6 }} />
              </div>
            );
          })}
        </div>
        <div />
      </div>

      {/* 6-Reel Mayan Stone Temple Grid (Click to Quick-Skip while spinning!) */}
      <div
        onClick={() => spinning && skipSpin()}
        title={spinning ? 'Click to Quick-Stop' : undefined}
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          gap: 8,
          padding: 12,
          borderRadius: 16,
          background: '#140903',
          border: '3px solid #d97706',
          boxShadow: 'inset 0 0 32px rgba(0,0,0,0.92)',
          cursor: spinning ? 'pointer' : 'default',
          overflow: 'hidden',
        }}
      >
        <WinPaylineOverlay cols={6} rows={4} lines={winPaylines} winAmount={lastWin} isBigWin={isBigWin} />

        {grid.map((col, c) => (
          <div
            key={c}
            className={spinningCols[c] ? 'reel-col-spinning' : landedCols[c] ? 'reel-col-landed' : ''}
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            {col.map((cell, r) => {
              const sym = MAYAN_SYMBOLS[cell.sym] ?? MAYAN_SYMBOLS[0];
              const isWin = winCells.has(`${c}-${r}`);
              return (
                <div
                  key={r}
                  style={{
                    height: 82,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#140903',
                    border: isWin
                      ? '2.5px solid #ffffff'
                      : cell.goldFrame
                      ? '2.5px solid #fde047'
                      : '1.5px solid rgba(217,119,6,0.38)',
                    boxShadow: isWin
                      ? '0 0 24px rgba(253,224,71,0.95)'
                      : cell.goldFrame
                      ? '0 0 12px rgba(251,191,36,0.45)'
                      : 'none',
                    transform: isWin ? 'scale(1.06)' : 'scale(1)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    padding: 3,
                  }}
                >
                  <img
                    src={sym.img}
                    alt={sym.id}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      borderRadius: 6,
                      filter: isWin ? 'brightness(1.2) drop-shadow(0 0 10px #fde047)' : 'none',
                    }}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <SlotConsoleBar
        bet={bet}
        setBet={setBet}
        balance={balance}
        lastWin={lastWin}
        status={status}
        spinning={spinning}
        turbo={turbo}
        setTurbo={setTurbo}
        autoCount={autoCount}
        setAutoCount={setAutoCount}
        onSpin={handleSpinOrSkip}
        accent="#f97316"
        lang={lang}
      />
    </div>
  );
};

/* ============================================================================
   4. JILI BOXING KING — 5x5 Championship Ring + KO Combo Meter (AAA 3D Icons!)
   ============================================================================ */
const BOXING_SYMBOLS: IconDef[] = [
  { id: 'ko-wild', img: '/assets/jili/icons/boxing-king/ko-wild.png', mult: 20 },
  { id: 'belt', img: '/assets/jili/icons/boxing-king/belt.png', mult: 16 },
  { id: 'red-boxer', img: '/assets/jili/icons/boxing-king/red-boxer.png', mult: 12 },
  { id: 'blue-boxer', img: '/assets/jili/icons/boxing-king/blue-boxer.png', mult: 10 },
  { id: 'red-glove', img: '/assets/jili/icons/boxing-king/red-glove.png', mult: 7 },
  { id: 'blue-glove', img: '/assets/jili/icons/boxing-king/blue-glove.png', mult: 6 },
  { id: 'bell', img: '/assets/jili/icons/boxing-king/bell.png', mult: 5 },
  { id: 'shorts', img: '/assets/jili/icons/boxing-king/shorts.png', mult: 4 },
];

const BK_COMBO = [1, 2, 3, 5, 8];

export const BoxingKingMachine: React.FC<JiliMachineProps> = ({
  balance,
  winRateBias,
  lang,
  onWager,
  onSettle,
  onOutcome,
  onBigWin,
}) => {
  const [bet, setBet] = useState(500);
  const [spinning, setSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoCount, setAutoCount] = useState(0);
  const [koStep, setKoStep] = useState(0);
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const [winPaylines, setWinPaylines] = useState<WinPayline[]>([]);
  const [lastWin, setLastWin] = useState(0);
  const [isBigWin, setIsBigWin] = useState(false);
  const [status, setStatus] = useState(
    lang === 'zh' ? '拳王争霸 5×5 擂台连击 · 最高 x8 KO 倍率！' : '5×5 Championship Ring · Chain K.O. Combos up to x8!'
  );

  const randSym = () => Math.floor(Math.random() * BOXING_SYMBOLS.length);
  const makeGrid = () => Array.from({ length: 5 }, () => Array.from({ length: 5 }, randSym));

  const [grid, setGrid] = useState<number[][]>(makeGrid);
  const { spinningCols, landedCols, startSpin, skipSpin } = useStaggeredReelSpin(5);

  const handleSpinOrSkip = () => {
    if (spinning) {
      skipSpin();
      return;
    }
    if (!onWager(bet, 'JILI Boxing King')) {
      setAutoCount(0);
      setStatus(lang === 'zh' ? '余额不足！' : 'Insufficient balance!');
      return;
    }

    setSpinning(true);
    setWinCells(new Set());
    setWinPaylines([]);
    setIsBigWin(false);
    sound.playChip();
    setStatus(lang === 'zh' ? '🥊 擂台滚轴下落中... (点击可跳过)' : '🥊 FIGHT REELS DROPPING... (Click STOP / Reels to Quick-Skip)');

    const finalGrid = makeGrid();
    const forceHit = Math.random() * 100 < winRateBias * 0.88;
    if (forceHit) {
      const sym = 1 + Math.floor(Math.random() * (BOXING_SYMBOLS.length - 1));
      const row = Math.floor(Math.random() * 5);
      const len = 3 + Math.floor(Math.random() * 3);
      for (let c = 0; c < len; c++) {
        finalGrid[c][row] = Math.random() < 0.2 ? 0 : sym;
      }
    }

    const mult = BK_COMBO[koStep];

    startSpin({
      turbo,
      onTickSpinningCols: (active) => {
        setGrid((prev) =>
          prev.map((col, c) => (active[c] ? [randSym(), ...col.slice(0, 4)] : col))
        );
      },
      onLockCol: (c) => {
        setGrid((prev) => prev.map((col, idx) => (idx === c ? finalGrid[c] : col)));
      },
      onFinishAll: () => {
        const matched = new Set<string>();
        const paylines: WinPayline[] = [];
        let totalPayout = 0;

        for (let r = 0; r < 5; r++) {
          const line = finalGrid.map((col) => col[r]);
          const base = line.find((v) => v !== 0) ?? 0;
          let streak = 0;
          for (let c = 0; c < 5; c++) {
            if (line[c] === base || line[c] === 0) streak++;
            else break;
          }
          if (streak >= 3) {
            const pts: Array<[number, number]> = [];
            for (let c = 0; c < streak; c++) {
              matched.add(`${c}-${r}`);
              pts.push([c, r]);
            }
            paylines.push({ points: pts });
            const factor = streak === 5 ? 2.6 : streak === 4 ? 1.6 : 1;
            totalPayout += Math.round((bet / 5) * BOXING_SYMBOLS[base].mult * factor * mult);
          }
        }

        const big = totalPayout >= bet * 4;
        setGrid(finalGrid);
        setWinCells(matched);
        setWinPaylines(paylines);
        setIsBigWin(big);
        setSpinning(false);
        onSettle(bet, totalPayout, 'JILI Boxing King');

        if (totalPayout > 0) {
          sound.playWin();
          setLastWin(totalPayout);
          setKoStep((s) => Math.min(BK_COMBO.length - 1, s + 1));
          if (big) {
            setStatus(
              lang === 'zh'
                ? `🔥 拳王 KO 爆奖 +${totalPayout.toLocaleString()} 金币！(x${mult})`
                : `🔥 KNOCKOUT JACKPOT +${totalPayout.toLocaleString()} Coins! (x${mult} KO)`
            );
            voice.speak('thang');
            onBigWin(`BOXING KING K.O. x${mult}!`, `+${totalPayout.toLocaleString()} Coins`);
            onOutcome('win', '🥊 JILI BOXING KING', `+${totalPayout.toLocaleString()} Coins`);
          } else {
            setStatus(
              lang === 'zh'
                ? `⚡ 连击命中 +${totalPayout.toLocaleString()} 金币！(x${mult})`
                : `⚡ COMBO HIT +${totalPayout.toLocaleString()} Coins! (x${mult})`
            );
          }
        } else {
          setKoStep(0);
          setLastWin(0);
          setStatus(lang === 'zh' ? '继续出拳累积 KO 连击倍率！' : 'Throw another punch to ignite the K.O. Meter!');
        }
      },
    });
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
        position: 'relative',
        borderRadius: 20,
        overflow: 'hidden',
        border: '2px solid rgba(239,68,68,0.8)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.9), inset 0 0 40px rgba(59,130,246,0.22)',
        backgroundImage: `linear-gradient(180deg, rgba(10,12,28,0.55) 0%, rgba(16,6,14,0.88) 100%), url(/assets/jili/bgs/boxing-king.jpg)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        padding: '16px 18px 20px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.18em', color: '#93c5fd', textTransform: 'uppercase' }}>
            JILI · 5×5 CHAMPIONSHIP RING ARENA
          </div>
          <h2
            style={{
              margin: '2px 0 0',
              fontSize: 28,
              fontWeight: 900,
              background: 'linear-gradient(90deg,#ef4444,#fde047,#3b82f6)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            {lang === 'zh' ? '拳王 BOXING KING' : 'BOXING KING'}
          </h2>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 12,
            background: 'rgba(15,23,42,0.88)',
            border: '2px solid #ef4444',
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 900, color: '#fca5a5', marginRight: 4 }}>K.O. METER</span>
          {BK_COMBO.map((m, idx) => {
            const active = idx === koStep;
            return (
              <div
                key={m}
                style={{
                  padding: '4px 10px',
                  borderRadius: 8,
                  fontWeight: 900,
                  fontSize: 13,
                  background: active ? 'linear-gradient(135deg,#ef4444,#f59e0b)' : 'rgba(255,255,255,0.08)',
                  color: active ? '#fff' : '#94a3b8',
                  boxShadow: active ? '0 0 16px rgba(239,68,68,0.9)' : 'none',
                }}
              >
                x{m}
              </div>
            );
          })}
        </div>
      </div>

      {/* 5x5 Ring Rope Grid (Click to Quick-Skip while spinning!) */}
      <div
        onClick={() => spinning && skipSpin()}
        title={spinning ? 'Click to Quick-Stop' : undefined}
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 8,
          padding: 12,
          borderRadius: 16,
          background: '#0a0f22',
          borderTop: '4px solid #ef4444',
          borderBottom: '4px solid #3b82f6',
          borderLeft: '3px solid #fde047',
          borderRight: '3px solid #fde047',
          boxShadow: 'inset 0 0 36px rgba(0,0,0,0.92)',
          cursor: spinning ? 'pointer' : 'default',
          overflow: 'hidden',
        }}
      >
        <WinPaylineOverlay cols={5} rows={5} lines={winPaylines} winAmount={lastWin} isBigWin={isBigWin} />

        {grid.map((col, c) => (
          <div
            key={c}
            className={spinningCols[c] ? 'reel-col-spinning' : landedCols[c] ? 'reel-col-landed' : ''}
            style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
          >
            {col.map((symIdx, r) => {
              const sym = BOXING_SYMBOLS[symIdx] ?? BOXING_SYMBOLS[0];
              const isWin = winCells.has(`${c}-${r}`);
              return (
                <div
                  key={r}
                  style={{
                    height: 76,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#0a0f22',
                    border: isWin ? '2.5px solid #fde047' : '1.5px solid rgba(59,130,246,0.32)',
                    boxShadow: isWin ? '0 0 24px rgba(239,68,68,0.95), 0 0 12px #fde047' : 'none',
                    transform: isWin ? 'scale(1.06)' : 'scale(1)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    padding: 3,
                  }}
                >
                  <img
                    src={sym.img}
                    alt={sym.id}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      borderRadius: 6,
                      filter: isWin ? 'brightness(1.2) drop-shadow(0 0 10px #fde047)' : 'none',
                    }}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <SlotConsoleBar
        bet={bet}
        setBet={setBet}
        balance={balance}
        lastWin={lastWin}
        status={status}
        spinning={spinning}
        turbo={turbo}
        setTurbo={setTurbo}
        autoCount={autoCount}
        setAutoCount={setAutoCount}
        onSpin={handleSpinOrSkip}
        accent="#ef4444"
        lang={lang}
      />
    </div>
  );
};

/* ============================================================================
   Shared Premium Slot Console Bar (Bet, Balance, Win, Turbo, Auto, Spin/STOP)
   ============================================================================ */
interface SlotConsoleBarProps {
  bet: number;
  setBet: (b: number) => void;
  balance: number;
  lastWin: number;
  status: string;
  spinning: boolean;
  turbo: boolean;
  setTurbo: (v: boolean) => void;
  autoCount: number;
  setAutoCount: (v: number) => void;
  onSpin: () => void;
  spinImg?: string;
  accent: string;
  lang: Lang;
}

const SlotConsoleBar: React.FC<SlotConsoleBarProps> = ({
  bet,
  setBet,
  balance,
  lastWin,
  status,
  spinning,
  turbo,
  setTurbo,
  autoCount,
  setAutoCount,
  onSpin,
  spinImg,
  accent,
  lang,
}) => (
  <div style={{ marginTop: 14 }}>
    <div
      style={{
        textAlign: 'center',
        padding: '7px 14px',
        borderRadius: 10,
        background: 'rgba(0,0,0,0.6)',
        border: `1px solid ${accent}66`,
        color: '#fef08a',
        fontWeight: 800,
        fontSize: 13,
        marginBottom: 12,
      }}
    >
      {status}
    </div>

    <div
      style={{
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
        <span style={{ fontSize: 11, fontWeight: 900, color: '#94a3b8', letterSpacing: '0.1em' }}>
          {lang === 'zh' ? '下注' : 'BET'}
        </span>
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
              background: bet === amt ? accent : 'rgba(255,255,255,0.06)',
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

        {spinImg && !spinning ? (
          <button
            type="button"
            onClick={onSpin}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              transition: 'transform 0.15s',
            }}
            title="SPIN"
          >
            <img
              src={spinImg}
              alt="SPIN"
              style={{
                width: 66,
                height: 66,
                objectFit: 'contain',
                filter: 'drop-shadow(0 0 14px rgba(251,191,36,0.8))',
              }}
            />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSpin}
            style={{
              padding: '12px 26px',
              borderRadius: 999,
              border: spinning ? '2px solid #fca5a5' : '2px solid #fef08a',
              background: spinning
                ? 'linear-gradient(135deg, #dc2626, #991b1b)'
                : `linear-gradient(135deg, ${accent}, #f59e0b)`,
              color: '#fff',
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: '0.08em',
              cursor: 'pointer',
              boxShadow: spinning ? '0 0 22px rgba(239,68,68,0.85)' : `0 0 22px ${accent}aa`,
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
        )}
      </div>
    </div>
  </div>
);
