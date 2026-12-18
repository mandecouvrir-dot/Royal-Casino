import { createDeck } from '../deck.js';
import { Card, Difficulty } from '../types.js';

export function phomCardPoint(card: Card): number {
  if (card.rank === 14) return 1; // Ace = 1 in Phom
  return card.rank; // 2..13
}

export function sortPhomHand(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => phomCardPoint(a) - phomCardPoint(b) || a.suit.localeCompare(b.suit));
}

// Greedy + exact-ish meld finder: finds disjoint Phoms maximizing melded card count
export function extractPhomMelds(hand: Card[]): { melds: Card[][]; deadwood: Card[]; score: number } {
  const cards = sortPhomHand(hand);
  const used = new Set<string>();
  const melds: Card[][] = [];

  // 1. Find same-rank triples/quads first
  const byRank = new Map<number, Card[]>();
  for (const c of cards) {
    const pt = phomCardPoint(c);
    const list = byRank.get(pt) ?? [];
    list.push(c);
    byRank.set(pt, list);
  }
  for (const list of byRank.values()) {
    if (list.length >= 3) {
      melds.push(list);
      list.forEach((c) => used.add(c.id));
    }
  }

  // 2. Find same-suit straights among remaining cards
  const bySuit = new Map<string, Card[]>();
  for (const c of cards) {
    if (used.has(c.id)) continue;
    const list = bySuit.get(c.suit) ?? [];
    list.push(c);
    bySuit.set(c.suit, list);
  }
  for (const list of bySuit.values()) {
    list.sort((a, b) => phomCardPoint(a) - phomCardPoint(b));
    let run: Card[] = [];
    for (const c of list) {
      if (run.length === 0 || phomCardPoint(c) === phomCardPoint(run[run.length - 1]) + 1) {
        run.push(c);
      } else {
        if (run.length >= 3) {
          melds.push(run);
          run.forEach((x) => used.add(x.id));
        }
        run = [c];
      }
    }
    if (run.length >= 3) {
      melds.push(run);
      run.forEach((x) => used.add(x.id));
    }
  }

  const deadwood = cards.filter((c) => !used.has(c.id));
  const score = deadwood.reduce((sum, c) => sum + phomCardPoint(c), 0);
  return { melds, deadwood, score };
}

export function canEatForPhom(hand: Card[], candidate: Card): boolean {
  const before = extractPhomMelds(hand);
  const after = extractPhomMelds([...hand, candidate]);
  // Candidate must be part of a meld in `after`
  const inMeld = after.melds.some((m) => m.some((c) => c.id === candidate.id));
  return inMeld && after.melds.length >= before.melds.length;
}

export interface PhomPlayer {
  id: number;
  name: string;
  isAI: boolean;
  hand: Card[];
  discards: Card[];
  eatenCards: Card[];
  melds: Card[][];
  score: number;
  isMom: boolean; // 0 melds
}

export interface PhomState {
  phase: 'playing' | 'settled';
  subStep: 'draw' | 'discard';
  players: PhomPlayer[];
  deck: Card[];
  currentTurn: number;
  round: number; // 1..4
  lastDiscard: { card: Card; fromPlayerId: number } | null;
  stake: number;
  winnerId: number | null;
  payout: number;
  message: string;
}

export function startPhom(stake: number, playerCount = 4): PhomState {
  const deck = createDeck(1);
  const names = ['Bạn', 'Tuấn Anh', 'Ngọc Hà', 'Quốc Bảo'];
  const players: PhomPlayer[] = [];
  let idx = 0;
  for (let i = 0; i < playerCount; i++) {
    const count = i === 0 ? 10 : 9;
    players.push({
      id: i,
      name: names[i] ?? `Bot ${i}`,
      isAI: i !== 0,
      hand: sortPhomHand(deck.slice(idx, idx + count)),
      discards: [],
      eatenCards: [],
      melds: [],
      score: 0,
      isMom: false,
    });
    idx += count;
  }

  return {
    phase: 'playing',
    subStep: 'discard', // Player 0 starts with 10 cards so they discard first
    players,
    deck: deck.slice(idx),
    currentTurn: 0,
    round: 1,
    lastDiscard: null,
    stake,
    winnerId: null,
    payout: 0,
    message: 'Vòng 1: Bạn có 10 lá, hãy đánh ra 1 lá rác.',
  };
}

export function phomDraw(state: PhomState): PhomState {
  if (state.phase !== 'playing' || state.subStep !== 'draw') return state;
  if (state.deck.length === 0) return settlePhom(state);

  const deck = [...state.deck];
  const drawn = deck.pop()!;
  const players = state.players.map((p, idx) =>
    idx === state.currentTurn ? { ...p, hand: sortPhomHand([...p.hand, drawn]) } : p
  );

  // Check instant U (0 deadwood)
  const curr = players[state.currentTurn];
  const evalCurr = extractPhomMelds(curr.hand);
  if (evalCurr.deadwood.length === 0 && evalCurr.melds.length >= 1) {
    return settlePhom({ ...state, deck, players }, curr.id, `${curr.name} Ù!`);
  }

  return {
    ...state,
    deck,
    players,
    subStep: 'discard',
    message: `${curr.name} đã bốc bài từ Nọc.`,
  };
}

export function phomEat(state: PhomState): PhomState {
  if (state.phase !== 'playing' || state.subStep !== 'draw' || !state.lastDiscard) return state;
  const curr = state.players[state.currentTurn];
  if (!canEatForPhom(curr.hand, state.lastDiscard.card)) return state;

  const eaten = state.lastDiscard.card;
  const fromId = state.lastDiscard.fromPlayerId;
  const players = state.players.map((p, idx) => {
    if (idx === state.currentTurn) {
      return {
        ...p,
        hand: sortPhomHand([...p.hand, eaten]),
        eatenCards: [...p.eatenCards, eaten],
      };
    }
    if (idx === fromId) {
      return { ...p, discards: p.discards.filter((c) => c.id !== eaten.id) };
    }
    return p;
  });

  const updatedCurr = players[state.currentTurn];
  const evalCurr = extractPhomMelds(updatedCurr.hand);
  if (evalCurr.deadwood.length === 0 && evalCurr.melds.length >= 1) {
    return settlePhom({ ...state, players, lastDiscard: null }, updatedCurr.id, `${updatedCurr.name} Ù!`);
  }

  return {
    ...state,
    players,
    lastDiscard: null,
    subStep: 'discard',
    message: `${updatedCurr.name} đã ăn lá bài!`,
  };
}

export function phomDiscard(state: PhomState, cardId: string): PhomState {
  if (state.phase !== 'playing' || state.subStep !== 'discard') return state;
  const curr = state.players[state.currentTurn];
  const card = curr.hand.find((c) => c.id === cardId);
  if (!card) return state;

  const players = state.players.map((p, idx) =>
    idx === state.currentTurn
      ? { ...p, hand: p.hand.filter((c) => c.id !== cardId), discards: [...p.discards, card] }
      : p
  );

  // Check if everyone has 4 discards -> settle
  const allFinished = players.every((p) => p.discards.length >= 4);
  if (allFinished) {
    return settlePhom({
      ...state,
      players,
      lastDiscard: { card, fromPlayerId: curr.id },
    });
  }

  const nextTurn = (state.currentTurn + 1) % players.length;
  const nextRound = nextTurn === 0 ? state.round + 1 : state.round;
  return {
    ...state,
    players,
    currentTurn: nextTurn,
    round: nextRound,
    subStep: 'draw',
    lastDiscard: { card, fromPlayerId: curr.id },
    message: `Lượt ${players[nextTurn].name}: Bốc bài hoặc Ăn bài.`,
  };
}

function settlePhom(state: PhomState, forcedWinnerId?: number, forcedMsg?: string): PhomState {
  const players = state.players.map((p) => {
    const res = extractPhomMelds(p.hand);
    return {
      ...p,
      melds: res.melds,
      score: res.score,
      isMom: res.melds.length === 0,
    };
  });

  let winnerId = forcedWinnerId ?? 0;
  if (forcedWinnerId === undefined) {
    // Non-Mom players rank ahead of Mom players; lowest score wins
    const sorted = [...players].sort((a, b) => {
      if (a.isMom !== b.isMom) return a.isMom ? 1 : -1;
      return a.score - b.score;
    });
    winnerId = sorted[0].id;
  }

  const payout = winnerId === 0 ? state.stake * players.length : 0;
  const winner = players[winnerId];
  return {
    ...state,
    phase: 'settled',
    players,
    winnerId,
    payout,
    message:
      forcedMsg ??
      `${winner.name} thắng ván Phỏm (${winner.isMom ? 'Móm' : `${winner.score} điểm`})!`,
  };
}

export function runPhomAIStep(state: PhomState, difficulty: Difficulty): PhomState {
  const curr = state.players[state.currentTurn];
  if (!curr || !curr.isAI || state.phase !== 'playing') return state;

  if (state.subStep === 'draw') {
    if (state.lastDiscard && canEatForPhom(curr.hand, state.lastDiscard.card)) {
      if (difficulty !== 'easy' || Math.random() < 0.6) {
        return phomEat(state);
      }
    }
    return phomDraw(state);
  }

  // Discard step
  const { deadwood } = extractPhomMelds(curr.hand);
  const pool = deadwood.length > 0 ? deadwood : curr.hand;
  let chosen = pool[0];
  if (difficulty === 'easy') {
    chosen = pool[Math.floor(Math.random() * pool.length)];
  } else {
    // Discard highest deadwood card
    chosen = [...pool].sort((a, b) => phomCardPoint(b) - phomCardPoint(a))[0];
  }
  return phomDiscard(state, chosen.id);
}
