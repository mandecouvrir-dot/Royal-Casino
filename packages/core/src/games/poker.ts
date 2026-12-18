import { createDeck } from '../deck.js';
import { Card, Difficulty } from '../types.js';

export type PokerStreet = 'pre-flop' | 'flop' | 'turn' | 'river' | 'showdown';

export interface PokerEval {
  category: number; // 0=High Card .. 8=Straight Flush
  tiebreakers: number[];
  label: string;
}

const HAND_NAMES = [
  'Mậu Thầu (High Card)',
  'Một Đôi (One Pair)',
  'Hai Đôi (Two Pair)',
  'Sám Cô (Three of a Kind)',
  'Sảnh (Straight)',
  'Thùng (Flush)',
  'Cù Lũ (Full House)',
  'Tứ Quý (Four of a Kind)',
  'Thùng Phá Sảnh (Straight Flush)',
];

function eval5Cards(cards: Card[]): PokerEval {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const suits = cards.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  const uniqueRanks = Array.from(new Set(ranks));
  let isStraight = false;
  let straightHigh = 0;
  if (uniqueRanks.length === 5) {
    if (uniqueRanks[0] - uniqueRanks[4] === 4) {
      isStraight = true;
      straightHigh = uniqueRanks[0];
    } else if (
      uniqueRanks[0] === 14 &&
      uniqueRanks[1] === 5 &&
      uniqueRanks[2] === 4 &&
      uniqueRanks[3] === 3 &&
      uniqueRanks[4] === 2
    ) {
      // Wheel A-2-3-4-5
      isStraight = true;
      straightHigh = 5;
    }
  }

  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  let category = 0;
  let tiebreakers: number[] = [];

  if (isStraight && isFlush) {
    category = 8;
    tiebreakers = [straightHigh];
  } else if (groups[0][1] === 4) {
    category = 7;
    tiebreakers = [groups[0][0], groups[1][0]];
  } else if (groups[0][1] === 3 && groups[1][1] === 2) {
    category = 6;
    tiebreakers = [groups[0][0], groups[1][0]];
  } else if (isFlush) {
    category = 5;
    tiebreakers = ranks;
  } else if (isStraight) {
    category = 4;
    tiebreakers = [straightHigh];
  } else if (groups[0][1] === 3) {
    category = 3;
    tiebreakers = [groups[0][0], groups[1][0], groups[2][0]];
  } else if (groups[0][1] === 2 && groups[1][1] === 2) {
    category = 2;
    tiebreakers = [groups[0][0], groups[1][0], groups[2][0]];
  } else if (groups[0][1] === 2) {
    category = 1;
    tiebreakers = groups.map((g) => g[0]);
  } else {
    category = 0;
    tiebreakers = ranks;
  }

  return { category, tiebreakers, label: HAND_NAMES[category] };
}

export function comparePokerEval(a: PokerEval, b: PokerEval): number {
  if (a.category !== b.category) return a.category - b.category;
  for (let i = 0; i < Math.max(a.tiebreakers.length, b.tiebreakers.length); i++) {
    const va = a.tiebreakers[i] ?? 0;
    const vb = b.tiebreakers[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

export function evalBestPokerHand(cards: Card[]): PokerEval {
  if (cards.length < 5) {
    return { category: 0, tiebreakers: cards.map((c) => c.rank).sort((a, b) => b - a), label: 'Bài tẩy' };
  }
  let best: PokerEval | null = null;
  const n = cards.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        for (let l = k + 1; l < n; l++) {
          for (let m = l + 1; m < n; m++) {
            const ev = eval5Cards([cards[i], cards[j], cards[k], cards[l], cards[m]]);
            if (!best || comparePokerEval(ev, best) > 0) best = ev;
          }
        }
      }
    }
  }
  return best!;
}

export interface PokerPlayer {
  id: number;
  name: string;
  isAI: boolean;
  chips: number;
  holeCards: Card[];
  currentBet: number;
  totalCommitted: number;
  folded: boolean;
  allIn: boolean;
  actedThisStreet: boolean;
}

export interface PokerState {
  phase: 'playing' | 'settled';
  street: PokerStreet;
  deck: Card[];
  communityCards: Card[];
  players: PokerPlayer[];
  pot: number;
  currentTurn: number;
  highBet: number;
  smallBlind: number;
  bigBlind: number;
  winnerIds: number[];
  playerPayout: number;
  message: string;
}

export function startPoker(buyIn: number, smallBlind = 25, playerCount = 4): PokerState {
  const deck = createDeck(1);
  const bigBlind = smallBlind * 2;
  const names = ['Bạn', 'Alex Nguyễn', 'Sophia Trần', 'Victor Lê'];

  const players: PokerPlayer[] = Array.from({ length: playerCount }, (_, i) => ({
    id: i,
    name: names[i] ?? `Bot ${i}`,
    isAI: i !== 0,
    chips: buyIn,
    holeCards: [deck.pop()!, deck.pop()!],
    currentBet: 0,
    totalCommitted: 0,
    folded: false,
    allIn: false,
    actedThisStreet: false,
  }));

  // Post blinds: player 1 = SB, player 2 = BB (or 1 if 2 players)
  const sbIdx = 1 % playerCount;
  const bbIdx = 2 % playerCount;
  const sbAmt = Math.min(smallBlind, players[sbIdx].chips);
  const bbAmt = Math.min(bigBlind, players[bbIdx].chips);

  players[sbIdx].chips -= sbAmt;
  players[sbIdx].currentBet = sbAmt;
  players[sbIdx].totalCommitted = sbAmt;

  players[bbIdx].chips -= bbAmt;
  players[bbIdx].currentBet = bbAmt;
  players[bbIdx].totalCommitted = bbAmt;

  const firstTurn = (bbIdx + 1) % playerCount;

  return {
    phase: 'playing',
    street: 'pre-flop',
    deck,
    communityCards: [],
    players,
    pot: sbAmt + bbAmt,
    currentTurn: firstTurn,
    highBet: bbAmt,
    smallBlind,
    bigBlind,
    winnerIds: [],
    playerPayout: 0,
    message: `Pre-Flop: Big Blind ${bigBlind} coin.`,
  };
}

export type PokerAction =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  | { type: 'raise'; amount: number }; // total bet to reach

export function applyPokerAction(state: PokerState, action: PokerAction): PokerState {
  if (state.phase !== 'playing') return state;

  const players = state.players.map((p) => ({ ...p }));
  const p = players[state.currentTurn];
  let pot = state.pot;
  let highBet = state.highBet;
  let msg = '';

  if (action.type === 'fold') {
    p.folded = true;
    p.actedThisStreet = true;
    msg = `${p.name} Fold (Úp bài).`;
  } else if (action.type === 'check') {
    if (p.currentBet < highBet) return state;
    p.actedThisStreet = true;
    msg = `${p.name} Check.`;
  } else if (action.type === 'call') {
    const toCall = Math.min(p.chips, highBet - p.currentBet);
    p.chips -= toCall;
    p.currentBet += toCall;
    p.totalCommitted += toCall;
    pot += toCall;
    if (p.chips === 0) p.allIn = true;
    p.actedThisStreet = true;
    msg = `${p.name} Call ${toCall}.`;
  } else if (action.type === 'raise') {
    const targetBet = Math.max(highBet + state.bigBlind, action.amount);
    const added = Math.min(p.chips, targetBet - p.currentBet);
    p.chips -= added;
    p.currentBet += added;
    p.totalCommitted += added;
    pot += added;
    if (p.currentBet > highBet) {
      highBet = p.currentBet;
      players.forEach((other, idx) => {
        if (idx !== state.currentTurn && !other.folded && !other.allIn) {
          other.actedThisStreet = false;
        }
      });
    }
    if (p.chips === 0) p.allIn = true;
    p.actedThisStreet = true;
    msg = `${p.name} Raise lên ${p.currentBet}.`;
  }

  // Check if only 1 non-folded player remains
  const active = players.filter((pl) => !pl.folded);
  if (active.length === 1) {
    const winner = active[0];
    winner.chips += pot;
    return {
      ...state,
      phase: 'settled',
      street: 'showdown',
      players,
      pot,
      highBet,
      winnerIds: [winner.id],
      playerPayout: players[0].chips,
      message: `${winner.name} thắng ${pot} coin (mọi người khác đã Fold)!`,
    };
  }

  // Check if street betting is complete
  const needToAct = players.some(
    (pl) => !pl.folded && !pl.allIn && (!pl.actedThisStreet || pl.currentBet < highBet)
  );

  if (!needToAct) {
    return advancePokerStreet({ ...state, players, pot, highBet, message: msg });
  }

  let nextTurn = (state.currentTurn + 1) % players.length;
  while (players[nextTurn].folded || players[nextTurn].allIn) {
    nextTurn = (nextTurn + 1) % players.length;
  }

  return { ...state, players, pot, highBet, currentTurn: nextTurn, message: msg };
}

function advancePokerStreet(state: PokerState): PokerState {
  const deck = [...state.deck];
  const communityCards = [...state.communityCards];
  const players = state.players.map((p) => ({
    ...p,
    currentBet: 0,
    actedThisStreet: false,
  }));

  let nextStreet: PokerStreet = 'flop';
  if (state.street === 'pre-flop') {
    communityCards.push(deck.pop()!, deck.pop()!, deck.pop()!);
    nextStreet = 'flop';
  } else if (state.street === 'flop') {
    communityCards.push(deck.pop()!);
    nextStreet = 'turn';
  } else if (state.street === 'turn') {
    communityCards.push(deck.pop()!);
    nextStreet = 'river';
  } else {
    // Showdown
    const contenders = players.filter((p) => !p.folded);
    let bestEval: PokerEval | null = null;
    let winners: PokerPlayer[] = [];
    for (const c of contenders) {
      const ev = evalBestPokerHand([...c.holeCards, ...communityCards]);
      if (!bestEval) {
        bestEval = ev;
        winners = [c];
      } else {
        const cmp = comparePokerEval(ev, bestEval);
        if (cmp > 0) {
          bestEval = ev;
          winners = [c];
        } else if (cmp === 0) {
          winners.push(c);
        }
      }
    }
    const share = Math.floor(state.pot / winners.length);
    winners.forEach((w) => {
      w.chips += share;
    });
    return {
      ...state,
      phase: 'settled',
      street: 'showdown',
      deck,
      communityCards,
      players,
      winnerIds: winners.map((w) => w.id),
      playerPayout: players[0].chips,
      message: `Showdown: ${winners.map((w) => w.name).join(', ')} thắng ${state.pot} coin (${bestEval?.label})!`,
    };
  }

  // If <= 1 player can still bet (others all-in), auto-advance to showdown
  const canBetCount = players.filter((p) => !p.folded && !p.allIn).length;
  if (canBetCount <= 1) {
    return advancePokerStreet({
      ...state,
      street: nextStreet,
      deck,
      communityCards,
      players,
      highBet: 0,
    });
  }

  let firstTurn = 0;
  while (players[firstTurn].folded || players[firstTurn].allIn) {
    firstTurn = (firstTurn + 1) % players.length;
  }

  return {
    ...state,
    street: nextStreet,
    deck,
    communityCards,
    players,
    highBet: 0,
    currentTurn: firstTurn,
    message: `Vòng ${nextStreet.toUpperCase()}!`,
  };
}

export function pickPokerAIAction(state: PokerState, difficulty: Difficulty): PokerAction {
  const p = state.players[state.currentTurn];
  const toCall = state.highBet - p.currentBet;
  const handEval = evalBestPokerHand([...p.holeCards, ...state.communityCards]);
  const highHole = Math.max(p.holeCards[0].rank, p.holeCards[1].rank);
  const isPairHole = p.holeCards[0].rank === p.holeCards[1].rank;

  if (difficulty === 'easy') {
    if (toCall === 0) return { type: 'check' };
    if (toCall > p.chips * 0.4 && Math.random() < 0.5) return { type: 'fold' };
    return { type: 'call' };
  }

  const strength = handEval.category + (isPairHole ? 1 : 0) + (highHole >= 12 ? 0.5 : 0);

  if (difficulty === 'medium') {
    if (toCall === 0) {
      if (strength >= 2 && Math.random() < 0.45) {
        return { type: 'raise', amount: state.highBet + state.bigBlind * 2 };
      }
      return { type: 'check' };
    }
    if (toCall > p.chips * 0.5 && strength < 1.5) return { type: 'fold' };
    if (strength >= 3 && Math.random() < 0.35) {
      return { type: 'raise', amount: state.highBet + state.bigBlind * 2 };
    }
    return { type: 'call' };
  }

  // Hard: occasional bluff + value raise
  const bluff = Math.random() < 0.15;
  if (toCall === 0) {
    if (strength >= 2 || bluff) {
      return { type: 'raise', amount: state.highBet + state.bigBlind * 3 };
    }
    return { type: 'check' };
  }
  if (toCall > p.chips * 0.6 && strength < 2 && !bluff) return { type: 'fold' };
  if (strength >= 3.5) {
    return { type: 'raise', amount: state.highBet + state.bigBlind * 3 };
  }
  return { type: 'call' };
}
