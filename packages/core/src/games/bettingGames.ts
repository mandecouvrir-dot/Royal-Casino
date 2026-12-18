// Pure engines for Betting & Wheel Games:
// 1. Xóc Đĩa
// 2. Tài Xỉu (Sic Bo)
// 3. Bầu Cua Tôm Cá
// 4. Roulette (European 0-36)
// 5. Slot Machine 5x3

// ==================== 1. XÓC ĐĨA ====================
export type XocDiaBetZone = 'chan' | 'le' | '4-do' | '4-trang' | '3-do' | '3-trang';

export interface XocDiaResult {
  coins: ('red' | 'white')[]; // 4 coins
  redCount: number;
  isEven: boolean;
  totalBet: number;
  payout: number;
  net: number;
  winningZones: XocDiaBetZone[];
}

export const XOC_DIA_MULTIPLIERS: Record<XocDiaBetZone, number> = {
  chan: 2, // 1:1 -> return 2x stake
  le: 2,
  '4-do': 13, // 1:12
  '4-trang': 13,
  '3-do': 4, // 1:3
  '3-trang': 4,
};

export function playXocDia(
  bets: Partial<Record<XocDiaBetZone, number>>,
  rng: () => number = Math.random
): XocDiaResult {
  const coins: ('red' | 'white')[] = Array.from({ length: 4 }, () =>
    rng() < 0.5 ? 'red' : 'white'
  );
  const redCount = coins.filter((c) => c === 'red').length;
  const isEven = redCount % 2 === 0;

  const winningZones: XocDiaBetZone[] = [isEven ? 'chan' : 'le'];
  if (redCount === 4) winningZones.push('4-do');
  if (redCount === 0) winningZones.push('4-trang');
  if (redCount === 3) winningZones.push('3-do');
  if (redCount === 1) winningZones.push('3-trang');

  let totalBet = 0;
  let payout = 0;
  for (const [zone, amt] of Object.entries(bets) as [XocDiaBetZone, number][]) {
    if (!amt || amt <= 0) continue;
    totalBet += amt;
    if (winningZones.includes(zone)) {
      payout += amt * XOC_DIA_MULTIPLIERS[zone];
    }
  }

  return {
    coins,
    redCount,
    isEven,
    totalBet,
    payout,
    net: payout - totalBet,
    winningZones,
  };
}

// ==================== 2. TÀI XỈU (SIC BO) ====================
export type TaiXiuBetZone =
  | 'tai'
  | 'xiu'
  | 'chan'
  | 'le'
  | 'bao'
  | `sum-${number}`;

export interface TaiXiuResult {
  dice: [number, number, number];
  sum: number;
  isTriple: boolean;
  outcome: 'tai' | 'xiu' | 'bao';
  totalBet: number;
  payout: number;
  net: number;
}

export const TAI_XIU_SUM_PAYOUT: Record<number, number> = {
  4: 61,
  17: 61,
  5: 31,
  16: 31,
  6: 18,
  15: 18,
  7: 13,
  14: 13,
  8: 9,
  13: 9,
  9: 7,
  12: 7,
  10: 7,
  11: 7,
};

export function playTaiXiu(
  bets: Partial<Record<TaiXiuBetZone, number>>,
  rng: () => number = Math.random
): TaiXiuResult {
  const dice: [number, number, number] = [
    Math.floor(rng() * 6) + 1,
    Math.floor(rng() * 6) + 1,
    Math.floor(rng() * 6) + 1,
  ];
  const sum = dice[0] + dice[1] + dice[2];
  const isTriple = dice[0] === dice[1] && dice[1] === dice[2];
  const outcome: 'tai' | 'xiu' | 'bao' = isTriple ? 'bao' : sum >= 11 ? 'tai' : 'xiu';

  let totalBet = 0;
  let payout = 0;
  for (const [zone, amt] of Object.entries(bets) as [TaiXiuBetZone, number][]) {
    if (!amt || amt <= 0) continue;
    totalBet += amt;
    if (zone === 'tai' && !isTriple && sum >= 11 && sum <= 17) payout += amt * 2;
    else if (zone === 'xiu' && !isTriple && sum >= 4 && sum <= 10) payout += amt * 2;
    else if (zone === 'chan' && !isTriple && sum % 2 === 0) payout += amt * 2;
    else if (zone === 'le' && !isTriple && sum % 2 === 1) payout += amt * 2;
    else if (zone === 'bao' && isTriple) payout += amt * 31;
    else if (zone.startsWith('sum-')) {
      const target = Number(zone.slice(4));
      if (sum === target && TAI_XIU_SUM_PAYOUT[target]) {
        payout += amt * TAI_XIU_SUM_PAYOUT[target];
      }
    }
  }

  return { dice, sum, isTriple, outcome, totalBet, payout, net: payout - totalBet };
}

// ==================== 3. BẦU CUA TÔM CÁ ====================
export type BauCuaMascot = 'bau' | 'cua' | 'tom' | 'ca' | 'ga' | 'nai';

export const BAU_CUA_MASCOTS: { id: BauCuaMascot; label: string; emoji: string }[] = [
  { id: 'bau', label: 'Bầu', emoji: '🍐' },
  { id: 'cua', label: 'Cua', emoji: '🦀' },
  { id: 'tom', label: 'Tôm', emoji: '🦐' },
  { id: 'ca', label: 'Cá', emoji: '🐟' },
  { id: 'ga', label: 'Gà', emoji: '🐓' },
  { id: 'nai', label: 'Nai', emoji: '🦌' },
];

export interface BauCuaResult {
  dice: [BauCuaMascot, BauCuaMascot, BauCuaMascot];
  totalBet: number;
  payout: number;
  net: number;
}

export function playBauCua(
  bets: Partial<Record<BauCuaMascot, number>>,
  rng: () => number = Math.random
): BauCuaResult {
  const keys: BauCuaMascot[] = ['bau', 'cua', 'tom', 'ca', 'ga', 'nai'];
  const dice: [BauCuaMascot, BauCuaMascot, BauCuaMascot] = [
    keys[Math.floor(rng() * 6)],
    keys[Math.floor(rng() * 6)],
    keys[Math.floor(rng() * 6)],
  ];

  let totalBet = 0;
  let payout = 0;
  for (const [mascot, amt] of Object.entries(bets) as [BauCuaMascot, number][]) {
    if (!amt || amt <= 0) continue;
    totalBet += amt;
    const matches = dice.filter((d) => d === mascot).length;
    if (matches > 0) {
      payout += amt * (1 + matches); // refund stake + matches * stake
    }
  }

  return { dice, totalBet, payout, net: payout - totalBet };
}

// ==================== 4. ROULETTE (EUROPEAN 0-36) ====================
export const ROULETTE_RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export type RouletteBetZone =
  | 'red'
  | 'black'
  | 'even'
  | 'odd'
  | 'low' // 1-18
  | 'high' // 19-36
  | 'dozen-1' // 1-12
  | 'dozen-2' // 13-24
  | 'dozen-3' // 25-36
  | `num-${number}`;

export interface RouletteResult {
  number: number; // 0..36
  color: 'green' | 'red' | 'black';
  totalBet: number;
  payout: number;
  net: number;
}

export function getRouletteColor(n: number): 'green' | 'red' | 'black' {
  if (n === 0) return 'green';
  return ROULETTE_RED_NUMBERS.has(n) ? 'red' : 'black';
}

export function playRoulette(
  bets: Partial<Record<RouletteBetZone, number>>,
  rng: () => number = Math.random
): RouletteResult {
  const n = Math.floor(rng() * 37);
  const color = getRouletteColor(n);

  let totalBet = 0;
  let payout = 0;
  for (const [zone, amt] of Object.entries(bets) as [RouletteBetZone, number][]) {
    if (!amt || amt <= 0) continue;
    totalBet += amt;
    if (zone === 'red' && color === 'red') payout += amt * 2;
    else if (zone === 'black' && color === 'black') payout += amt * 2;
    else if (zone === 'even' && n !== 0 && n % 2 === 0) payout += amt * 2;
    else if (zone === 'odd' && n % 2 === 1) payout += amt * 2;
    else if (zone === 'low' && n >= 1 && n <= 18) payout += amt * 2;
    else if (zone === 'high' && n >= 19 && n <= 36) payout += amt * 2;
    else if (zone === 'dozen-1' && n >= 1 && n <= 12) payout += amt * 3;
    else if (zone === 'dozen-2' && n >= 13 && n <= 24) payout += amt * 3;
    else if (zone === 'dozen-3' && n >= 25 && n <= 36) payout += amt * 3;
    else if (zone.startsWith('num-') && Number(zone.slice(4)) === n) payout += amt * 36;
  }

  return { number: n, color, totalBet, payout, net: payout - totalBet };
}

// ==================== 5. SLOT MACHINE 5x3 ====================
export type SlotSymbol = '777' | 'WILD' | 'DIAMOND' | 'BELL' | 'CHERRY' | 'GRAPE' | 'LEMON';

export const SLOT_SYMBOL_INFO: Record<
  SlotSymbol,
  { label: string; emoji: string; weight: number; pay3: number; pay4: number; pay5: number }
> = {
  '777': { label: '777', emoji: '7️⃣', weight: 3, pay3: 15, pay4: 40, pay5: 100 },
  WILD: { label: 'WILD', emoji: '⭐', weight: 4, pay3: 10, pay4: 30, pay5: 80 },
  DIAMOND: { label: 'Kim Cương', emoji: '💎', weight: 6, pay3: 8, pay4: 20, pay5: 50 },
  BELL: { label: 'Chuông', emoji: '🔔', weight: 9, pay3: 5, pay4: 12, pay5: 30 },
  CHERRY: { label: 'Cherry', emoji: '🍒', weight: 14, pay3: 3, pay4: 8, pay5: 20 },
  GRAPE: { label: 'Nho', emoji: '🍇', weight: 16, pay3: 2, pay4: 6, pay5: 15 },
  LEMON: { label: 'Chanh', emoji: '🍋', weight: 18, pay3: 2, pay4: 5, pay5: 12 },
};

// 10 classic paylines across 5 reels x 3 rows (row index 0..2 per reel 0..4)
export const SLOT_PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], // middle
  [0, 0, 0, 0, 0], // top
  [2, 2, 2, 2, 2], // bottom
  [0, 1, 2, 1, 0], // V
  [2, 1, 0, 1, 2], // ^
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1],
  [0, 1, 1, 1, 0],
];

export interface SlotWinLine {
  lineIndex: number;
  symbol: SlotSymbol;
  count: number;
  payout: number;
}

export interface SlotSpinResult {
  grid: SlotSymbol[][]; // [col 0..4][row 0..2]
  totalBet: number;
  payout: number;
  net: number;
  winLines: SlotWinLine[];
  isJackpot: boolean;
}

const WEIGHTED_POOL: SlotSymbol[] = (Object.keys(SLOT_SYMBOL_INFO) as SlotSymbol[]).flatMap(
  (sym) => Array(SLOT_SYMBOL_INFO[sym].weight).fill(sym)
);

export function playSlotSpin(
  totalBet: number,
  rng: () => number = Math.random
): SlotSpinResult {
  const grid: SlotSymbol[][] = Array.from({ length: 5 }, () =>
    Array.from({ length: 3 }, () => WEIGHTED_POOL[Math.floor(rng() * WEIGHTED_POOL.length)])
  );

  const lineStake = totalBet / SLOT_PAYLINES.length;
  const winLines: SlotWinLine[] = [];
  let payout = 0;
  let isJackpot = false;

  SLOT_PAYLINES.forEach((rows, lineIndex) => {
    const syms = rows.map((r, c) => grid[c][r]);
    // Determine target symbol (first non-WILD, or WILD if all WILD)
    const base = syms.find((s) => s !== 'WILD') ?? 'WILD';
    let count = 0;
    for (const s of syms) {
      if (s === base || s === 'WILD') count++;
      else break;
    }
    if (count >= 3) {
      const info = SLOT_SYMBOL_INFO[base];
      const mult = count === 5 ? info.pay5 : count === 4 ? info.pay4 : info.pay3;
      const lineWin = Math.round(lineStake * mult);
      if (base === '777' && count === 5) isJackpot = true;
      payout += lineWin;
      winLines.push({ lineIndex, symbol: base, count, payout: lineWin });
    }
  });

  return {
    grid,
    totalBet,
    payout,
    net: payout - totalBet,
    winLines,
    isJackpot,
  };
}
