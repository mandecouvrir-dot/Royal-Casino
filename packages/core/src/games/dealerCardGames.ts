import { createDeck } from '../deck.js';
import { Card } from '../types.js';

// ==================== 1. BLACKJACK (INTERNATIONAL) ====================
export interface BlackjackHand {
  cards: Card[];
  bet: number;
  stood: boolean;
  busted: boolean;
  isBlackjack: boolean;
  doubled: boolean;
}

export interface BlackjackState {
  phase: 'betting' | 'player' | 'dealer' | 'settled';
  deck: Card[];
  dealerCards: Card[];
  hands: BlackjackHand[];
  activeHandIndex: number;
  message: string;
  totalPayout: number;
}

export function evalBlackjackScore(cards: Card[]): { score: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 14) {
      aces++;
      total += 11;
    } else if (c.rank >= 10) {
      total += 10;
    } else {
      total += c.rank;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return { score: total, soft: aces > 0 };
}

export function startBlackjack(bet: number): BlackjackState {
  const deck = createDeck(6);
  const pCards = [deck.pop()!, deck.pop()!];
  const dCards = [deck.pop()!, deck.pop()!];
  const pEval = evalBlackjackScore(pCards);
  const dEval = evalBlackjackScore(dCards);
  const pBJ = pEval.score === 21;
  const dBJ = dEval.score === 21;

  const hand: BlackjackHand = {
    cards: pCards,
    bet,
    stood: pBJ,
    busted: false,
    isBlackjack: pBJ,
    doubled: false,
  };

  if (pBJ || dBJ) {
    let totalPayout = 0;
    let message = '';
    if (pBJ && dBJ) {
      totalPayout = bet;
      message = 'Cả hai cùng Blackjack — Hòa tiền!';
    } else if (pBJ) {
      totalPayout = Math.floor(bet * 2.5);
      message = 'BLACKJACK! Thắng 3:2!';
    } else {
      totalPayout = 0;
      message = 'Nhà cái có Blackjack!';
    }
    return {
      phase: 'settled',
      deck,
      dealerCards: dCards,
      hands: [hand],
      activeHandIndex: 0,
      message,
      totalPayout,
    };
  }

  return {
    phase: 'player',
    deck,
    dealerCards: dCards,
    hands: [hand],
    activeHandIndex: 0,
    message: 'Lượt của bạn: Rút (Hit), Dừng (Stand), Gấp đôi hoặc Tách bài.',
    totalPayout: 0,
  };
}

export function blackjackHit(state: BlackjackState): BlackjackState {
  if (state.phase !== 'player') return state;
  const deck = [...state.deck];
  const hands = state.hands.map((h) => ({ ...h, cards: [...h.cards] }));
  const hand = hands[state.activeHandIndex];
  hand.cards.push(deck.pop()!);
  const { score } = evalBlackjackScore(hand.cards);
  if (score > 21) {
    hand.busted = true;
    hand.stood = true;
    return advanceBlackjackTurn({ ...state, deck, hands });
  }
  if (score === 21) {
    hand.stood = true;
    return advanceBlackjackTurn({ ...state, deck, hands });
  }
  return { ...state, deck, hands };
}

export function blackjackStand(state: BlackjackState): BlackjackState {
  if (state.phase !== 'player') return state;
  const hands = state.hands.map((h, idx) =>
    idx === state.activeHandIndex ? { ...h, stood: true } : h
  );
  return advanceBlackjackTurn({ ...state, hands });
}

export function blackjackDouble(state: BlackjackState): BlackjackState {
  if (state.phase !== 'player') return state;
  const hand = state.hands[state.activeHandIndex];
  if (hand.cards.length !== 2) return state;
  const deck = [...state.deck];
  const hands = state.hands.map((h, idx) => {
    if (idx !== state.activeHandIndex) return h;
    const nextCards = [...h.cards, deck.pop()!];
    const { score } = evalBlackjackScore(nextCards);
    return {
      ...h,
      cards: nextCards,
      bet: h.bet * 2,
      doubled: true,
      stood: true,
      busted: score > 21,
    };
  });
  return advanceBlackjackTurn({ ...state, deck, hands });
}

export function blackjackSplit(state: BlackjackState): BlackjackState {
  if (state.phase !== 'player' || state.hands.length > 1) return state;
  const hand = state.hands[0];
  if (hand.cards.length !== 2) return state;
  const v0 = hand.cards[0].rank >= 10 && hand.cards[0].rank < 14 ? 10 : hand.cards[0].rank;
  const v1 = hand.cards[1].rank >= 10 && hand.cards[1].rank < 14 ? 10 : hand.cards[1].rank;
  if (v0 !== v1) return state;

  const deck = [...state.deck];
  const h1: BlackjackHand = {
    cards: [hand.cards[0], deck.pop()!],
    bet: hand.bet,
    stood: false,
    busted: false,
    isBlackjack: false,
    doubled: false,
  };
  const h2: BlackjackHand = {
    cards: [hand.cards[1], deck.pop()!],
    bet: hand.bet,
    stood: false,
    busted: false,
    isBlackjack: false,
    doubled: false,
  };
  return {
    ...state,
    deck,
    hands: [h1, h2],
    activeHandIndex: 0,
    message: 'Đã tách bài! Chơi tụ 1 trước.',
  };
}

function advanceBlackjackTurn(state: BlackjackState): BlackjackState {
  const nextIdx = state.hands.findIndex((h, idx) => idx > state.activeHandIndex && !h.stood);
  if (nextIdx !== -1) {
    return {
      ...state,
      activeHandIndex: nextIdx,
      message: `Chuyển sang tụ ${nextIdx + 1}.`,
    };
  }
  // Dealer turn
  const deck = [...state.deck];
  const dealerCards = [...state.dealerCards];
  const anyAlive = state.hands.some((h) => !h.busted);
  if (anyAlive) {
    while (evalBlackjackScore(dealerCards).score < 17) {
      dealerCards.push(deck.pop()!);
    }
  }
  const dScore = evalBlackjackScore(dealerCards).score;
  let totalPayout = 0;
  const summaries: string[] = [];

  state.hands.forEach((h, i) => {
    const pScore = evalBlackjackScore(h.cards).score;
    const prefix = state.hands.length > 1 ? `Tụ ${i + 1}: ` : '';
    if (h.busted) {
      summaries.push(`${prefix}Quắc (${pScore})`);
    } else if (dScore > 21 || pScore > dScore) {
      totalPayout += h.bet * 2;
      summaries.push(`${prefix}Thắng (${pScore} vs ${dScore})`);
    } else if (pScore === dScore) {
      totalPayout += h.bet;
      summaries.push(`${prefix}Hòa (${pScore})`);
    } else {
      summaries.push(`${prefix}Thua (${pScore} vs ${dScore})`);
    }
  });

  return {
    ...state,
    phase: 'settled',
    deck,
    dealerCards,
    totalPayout,
    message: summaries.join(' | '),
  };
}

// ==================== 2. XÌ DÁCH (VIỆT NAM) ====================
export type XiDachRankType = 'xi-bang' | 'xi-dach' | 'ngu-linh' | 'normal' | 'quac' | 'non';

export interface XiDachEval {
  type: XiDachRankType;
  score: number;
  label: string;
}

export function evalXiDach(cards: Card[]): XiDachEval {
  if (cards.length === 2) {
    const aces = cards.filter((c) => c.rank === 14).length;
    const tens = cards.filter((c) => c.rank >= 10 && c.rank <= 13).length;
    if (aces === 2) return { type: 'xi-bang', score: 21, label: 'Xì Bàng!' };
    if (aces === 1 && tens === 1) return { type: 'xi-dach', score: 21, label: 'Xì Dách!' };
  }

  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 14) {
      aces++;
      total += 11;
    } else if (c.rank >= 10) {
      total += 10;
    } else {
      total += c.rank;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  // In Vietnamese Xi Dach, with 4+ cards A can also count as 1
  if (total > 21) return { type: 'quac', score: total, label: `Quắc (${total})` };
  if (cards.length === 5) return { type: 'ngu-linh', score: total, label: `Ngũ Linh (${total})` };
  if (total < 16) return { type: 'non', score: total, label: `${total} điểm (Chưa đủ 16)` };
  return { type: 'normal', score: total, label: `${total} điểm` };
}

export interface XiDachState {
  phase: 'player' | 'settled';
  deck: Card[];
  playerCards: Card[];
  dealerCards: Card[];
  bet: number;
  payout: number;
  message: string;
}

export function startXiDach(bet: number): XiDachState {
  const deck = createDeck(1);
  const playerCards = [deck.pop()!, deck.pop()!];
  const dealerCards = [deck.pop()!, deck.pop()!];
  const pEval = evalXiDach(playerCards);
  const dEval = evalXiDach(dealerCards);

  if (pEval.type === 'xi-bang' || pEval.type === 'xi-dach' || dEval.type === 'xi-bang' || dEval.type === 'xi-dach') {
    return settleXiDach({
      phase: 'player',
      deck,
      playerCards,
      dealerCards,
      bet,
      payout: 0,
      message: '',
    });
  }

  return {
    phase: 'player',
    deck,
    playerCards,
    dealerCards,
    bet,
    payout: 0,
    message: 'Rút thêm hoặc Dừng khi đạt >= 16 điểm.',
  };
}

export function xiDachHit(state: XiDachState): XiDachState {
  if (state.phase !== 'player' || state.playerCards.length >= 5) return state;
  const deck = [...state.deck];
  const playerCards = [...state.playerCards, deck.pop()!];
  const ev = evalXiDach(playerCards);
  if (ev.type === 'quac' || ev.type === 'ngu-linh') {
    return settleXiDach({ ...state, deck, playerCards });
  }
  return { ...state, deck, playerCards };
}

export function settleXiDach(state: XiDachState): XiDachState {
  const deck = [...state.deck];
  const dealerCards = [...state.dealerCards];

  const pEval = evalXiDach(state.playerCards);
  let dEval = evalXiDach(dealerCards);

  if (pEval.type !== 'xi-bang' && pEval.type !== 'xi-dach') {
    while (
      dealerCards.length < 5 &&
      (dEval.score < 15 || (dEval.type === 'normal' && dEval.score < 17 && pEval.type !== 'quac'))
    ) {
      dealerCards.push(deck.pop()!);
      dEval = evalXiDach(dealerCards);
      if (dEval.type === 'quac' || dEval.type === 'ngu-linh') break;
    }
  }

  const rankWeight: Record<XiDachRankType, number> = {
    quac: 0,
    non: 0,
    normal: 1,
    'ngu-linh': 2,
    'xi-dach': 3,
    'xi-bang': 4,
  };

  let payout = 0;
  let message = '';
  const pw = rankWeight[pEval.type];
  const dw = rankWeight[dEval.type];

  if (pEval.type === 'non' || pEval.type === 'quac') {
    if (dEval.type === 'quac' && pEval.type === 'quac') {
      payout = state.bet;
      message = `Cả hai cùng Quắc — Hòa tiền!`;
    } else {
      payout = 0;
      message = `Bạn ${pEval.label} — Thua Nhà cái (${dEval.label})`;
    }
  } else if (pw > dw) {
    payout = pEval.type === 'xi-bang' ? state.bet * 3 : state.bet * 2;
    message = `Thắng! Bạn: ${pEval.label} vs Cái: ${dEval.label}`;
  } else if (pw < dw) {
    payout = 0;
    message = `Thua! Bạn: ${pEval.label} vs Cái: ${dEval.label}`;
  } else {
    // Same category
    if (pEval.type === 'ngu-linh') {
      // Ngu Linh: smaller score wins in VN rules
      if (pEval.score < dEval.score) {
        payout = state.bet * 2;
        message = `Ngũ Linh thắng (${pEval.score} vs ${dEval.score})!`;
      } else if (pEval.score > dEval.score) {
        payout = 0;
        message = `Thua Ngũ Linh (${pEval.score} vs ${dEval.score})`;
      } else {
        payout = state.bet;
        message = `Hòa Ngũ Linh!`;
      }
    } else if (pEval.score > dEval.score) {
      payout = state.bet * 2;
      message = `Thắng (${pEval.score} vs ${dEval.score})!`;
    } else if (pEval.score < dEval.score) {
      payout = 0;
      message = `Thua (${pEval.score} vs ${dEval.score})`;
    } else {
      payout = state.bet;
      message = `Hòa (${pEval.label})!`;
    }
  }

  return { ...state, phase: 'settled', deck, dealerCards, payout, message };
}

// ==================== 3. BACCARAT ====================
export type BaccaratBetZone = 'player' | 'banker' | 'tie' | 'player-pair' | 'banker-pair';

export interface BaccaratResult {
  playerCards: Card[];
  bankerCards: Card[];
  playerScore: number;
  bankerScore: number;
  winner: 'player' | 'banker' | 'tie';
  totalBet: number;
  payout: number;
  net: number;
}

function baccaratCardVal(c: Card): number {
  if (c.rank >= 10 && c.rank <= 13) return 0;
  if (c.rank === 14) return 1;
  return c.rank;
}

function baccaratScore(cards: Card[]): number {
  return cards.reduce((sum, c) => sum + baccaratCardVal(c), 0) % 10;
}

export function playBaccarat(
  bets: Partial<Record<BaccaratBetZone, number>>
): BaccaratResult {
  const deck = createDeck(8);
  const playerCards = [deck.pop()!, deck.pop()!];
  const bankerCards = [deck.pop()!, deck.pop()!];

  let pScore = baccaratScore(playerCards);
  let bScore = baccaratScore(bankerCards);

  // Natural 8 or 9
  if (pScore < 8 && bScore < 8) {
    let pThirdVal: number | null = null;
    if (pScore <= 5) {
      const c3 = deck.pop()!;
      playerCards.push(c3);
      pThirdVal = baccaratCardVal(c3);
    }

    if (pThirdVal === null) {
      if (bScore <= 5) bankerCards.push(deck.pop()!);
    } else {
      const bankerDraws =
        bScore <= 2 ||
        (bScore === 3 && pThirdVal !== 8) ||
        (bScore === 4 && pThirdVal >= 2 && pThirdVal <= 7) ||
        (bScore === 5 && pThirdVal >= 4 && pThirdVal <= 7) ||
        (bScore === 6 && (pThirdVal === 6 || pThirdVal === 7));
      if (bankerDraws) bankerCards.push(deck.pop()!);
    }
    pScore = baccaratScore(playerCards);
    bScore = baccaratScore(bankerCards);
  }

  const winner: 'player' | 'banker' | 'tie' =
    pScore > bScore ? 'player' : bScore > pScore ? 'banker' : 'tie';
  const pPair = playerCards[0].rank === playerCards[1].rank;
  const bPair = bankerCards[0].rank === bankerCards[1].rank;

  let totalBet = 0;
  let payout = 0;
  for (const [zone, amt] of Object.entries(bets) as [BaccaratBetZone, number][]) {
    if (!amt || amt <= 0) continue;
    totalBet += amt;
    if (zone === 'player') {
      if (winner === 'player') payout += amt * 2;
      else if (winner === 'tie') payout += amt;
    } else if (zone === 'banker') {
      if (winner === 'banker') payout += Math.floor(amt * 1.95);
      else if (winner === 'tie') payout += amt;
    } else if (zone === 'tie' && winner === 'tie') {
      payout += amt * 9;
    } else if (zone === 'player-pair' && pPair) {
      payout += amt * 12;
    } else if (zone === 'banker-pair' && bPair) {
      payout += amt * 12;
    }
  }

  return {
    playerCards,
    bankerCards,
    playerScore: pScore,
    bankerScore: bScore,
    winner,
    totalBet,
    payout,
    net: payout - totalBet,
  };
}

// ==================== 4. BÀI CÀO (3 CÂY) ====================
export interface BaiCaoEval {
  type: 'sap' | 'ba-tay' | 'points';
  points: number; // 0..9
  power: number;
  label: string;
}

export function evalBaiCao(cards: Card[]): BaiCaoEval {
  const isSap = cards[0].rank === cards[1].rank && cards[1].rank === cards[2].rank;
  if (isSap) {
    return { type: 'sap', points: 9, power: 200 + cards[0].rank, label: 'SÁP!' };
  }
  const isBaTay = cards.every((c) => c.rank >= 11 && c.rank <= 13);
  if (isBaTay) {
    return { type: 'ba-tay', points: 9, power: 100, label: 'BA TÂY!' };
  }
  const sum = cards.reduce((acc, c) => {
    if (c.rank >= 10 && c.rank <= 13) return acc;
    if (c.rank === 14) return acc + 1;
    return acc + c.rank;
  }, 0);
  const pts = sum % 10;
  return {
    type: 'points',
    points: pts,
    power: pts,
    label: pts === 0 ? 'Bù (0 nút)' : `${pts} nút`,
  };
}

export interface BaiCaoSeatResult {
  name: string;
  cards: Card[];
  eval: BaiCaoEval;
}

export interface BaiCaoResult {
  seats: BaiCaoSeatResult[];
  winnerIndex: number;
  bet: number;
  payout: number;
  net: number;
}

export function playBaiCao(bet: number, botCount = 3): BaiCaoResult {
  const deck = createDeck(1);
  const names = ['Bạn', 'Đức Minh', 'Khánh Linh', 'Quốc Huy'];
  const seats: BaiCaoSeatResult[] = [];
  for (let i = 0; i <= botCount; i++) {
    const cards = [deck.pop()!, deck.pop()!, deck.pop()!];
    seats.push({ name: names[i] ?? `Bot ${i}`, cards, eval: evalBaiCao(cards) });
  }

  let bestPower = -1;
  seats.forEach((s) => {
    if (s.eval.power > bestPower) bestPower = s.eval.power;
  });
  const winners = seats
    .map((s, idx) => (s.eval.power === bestPower ? idx : -1))
    .filter((i) => i !== -1);
  const winnerIndex = winners[0];
  const playerWon = winners.includes(0);
  const payout = playerWon ? Math.floor((bet * (botCount + 1)) / winners.length) : 0;

  return {
    seats,
    winnerIndex,
    bet,
    payout,
    net: payout - bet,
  };
}
