import { createDeck, SUIT_WEIGHT } from '../deck.js';
import { Card, Difficulty } from '../types.js';

export type TienLenComboType =
  | 'single'
  | 'pair'
  | 'triple'
  | 'straight'
  | 'consec-pairs'
  | 'four-kind';

export interface TienLenCombo {
  type: TienLenComboType;
  cards: Card[];
  length: number;
  topPower: number; // tlPower of the highest card in combo
}

export function tlRankValue(rank: number): number {
  return rank === 2 ? 15 : rank;
}

export function tlPower(card: Card): number {
  return tlRankValue(card.rank) * 4 + SUIT_WEIGHT[card.suit];
}

export function sortTienLenHand(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => tlPower(a) - tlPower(b));
}

export function detectTienLenCombo(rawCards: Card[]): TienLenCombo | null {
  if (rawCards.length === 0) return null;
  const cards = sortTienLenHand(rawCards);
  const n = cards.length;
  const ranks = cards.map((c) => tlRankValue(c.rank));
  const topPower = tlPower(cards[n - 1]);

  if (n === 1) return { type: 'single', cards, length: 1, topPower };
  if (n === 2 && ranks[0] === ranks[1]) return { type: 'pair', cards, length: 2, topPower };
  if (n === 3 && ranks.every((r) => r === ranks[0])) {
    return { type: 'triple', cards, length: 3, topPower };
  }
  if (n === 4 && ranks.every((r) => r === ranks[0])) {
    return { type: 'four-kind', cards, length: 4, topPower };
  }

  // Straight: >= 3 cards, no 2s (rank 15), strictly consecutive ranks
  if (n >= 3 && !ranks.includes(15)) {
    let isStraight = true;
    for (let i = 1; i < n; i++) {
      if (ranks[i] !== ranks[i - 1] + 1) {
        isStraight = false;
        break;
      }
    }
    if (isStraight) return { type: 'straight', cards, length: n, topPower };
  }

  // Consecutive pairs: even length >= 6, no 2s
  if (n >= 6 && n % 2 === 0 && !ranks.includes(15)) {
    let isConsecPairs = true;
    for (let i = 0; i < n; i += 2) {
      if (ranks[i] !== ranks[i + 1]) {
        isConsecPairs = false;
        break;
      }
      if (i >= 2 && ranks[i] !== ranks[i - 2] + 1) {
        isConsecPairs = false;
        break;
      }
    }
    if (isConsecPairs) return { type: 'consec-pairs', cards, length: n, topPower };
  }

  return null;
}

export function canBeatTienLen(
  candidate: TienLenCombo,
  target: TienLenCombo | null
): boolean {
  if (!target) return true;

  // Normal same-type comparison
  if (candidate.type === target.type && candidate.length === target.length) {
    return candidate.topPower > target.topPower;
  }

  // Special Chopping (Chặt Heo / Hàng)
  const targetIsSingleTwo = target.type === 'single' && tlRankValue(target.cards[0].rank) === 15;
  const targetIsPairTwo = target.type === 'pair' && tlRankValue(target.cards[0].rank) === 15;

  if (candidate.type === 'consec-pairs' && candidate.length === 6) {
    // 3 đôi thông chặt 1 heo
    if (targetIsSingleTwo) return true;
  }
  if (candidate.type === 'four-kind') {
    // Tứ quý chặt 1 heo, đôi heo, 3 đôi thông
    if (targetIsSingleTwo || targetIsPairTwo) return true;
    if (target.type === 'consec-pairs' && target.length === 6) return true;
  }
  if (candidate.type === 'consec-pairs' && candidate.length >= 8) {
    // 4 đôi thông chặt 1 heo, đôi heo, 3 đôi thông, tứ quý
    if (targetIsSingleTwo || targetIsPairTwo) return true;
    if (target.type === 'consec-pairs' && target.length === 6) return true;
    if (target.type === 'four-kind') return true;
  }

  return false;
}

export function checkTienLenInstantWin(hand: Card[]): string | null {
  const sorted = sortTienLenHand(hand);
  const rankCounts = new Map<number, number>();
  for (const c of sorted) {
    const r = tlRankValue(c.rank);
    rankCounts.set(r, (rankCounts.get(r) ?? 0) + 1);
  }
  if (rankCounts.get(15) === 4) return 'Tứ quý Heo!';
  // 6 pairs
  let pairs = 0;
  for (const cnt of rankCounts.values()) {
    pairs += Math.floor(cnt / 2);
  }
  if (pairs >= 6) return '6 Đôi (Tới trắng)!';
  // Sảnh rồng 3..A
  const uniqueNonTwo = Array.from(rankCounts.keys()).filter((r) => r >= 3 && r <= 14);
  if (uniqueNonTwo.length === 12) return 'Sảnh Rồng 3–A!';
  return null;
}

export interface TienLenPlayer {
  id: number;
  name: string;
  isAI: boolean;
  hand: Card[];
  passed: boolean;
  finishedRank: number | null; // 1 = Nhất, 2 = Nhì...
}

export interface TienLenState {
  phase: 'playing' | 'settled';
  players: TienLenPlayer[];
  currentTurn: number;
  lastCombo: TienLenCombo | null;
  lastPlayerId: number | null;
  stake: number;
  winnerId: number | null;
  message: string;
  payout: number; // total returned to player 0
}

export function startTienLen(stake: number, playerCount = 4): TienLenState {
  const deck = createDeck(1);
  const names = ['Bạn', 'Minh Thư', 'Hoàng Nam', 'Bảo Châu'];
  const players: TienLenPlayer[] = [];
  for (let i = 0; i < playerCount; i++) {
    players.push({
      id: i,
      name: names[i] ?? `Bot ${i}`,
      isAI: i !== 0,
      hand: sortTienLenHand(deck.slice(i * 13, (i + 1) * 13)),
      passed: false,
      finishedRank: null,
    });
  }

  // Check instant win
  for (const p of players) {
    const winReason = checkTienLenInstantWin(p.hand);
    if (winReason) {
      const payout = p.id === 0 ? stake * playerCount : 0;
      return {
        phase: 'settled',
        players,
        currentTurn: p.id,
        lastCombo: null,
        lastPlayerId: p.id,
        stake,
        winnerId: p.id,
        message: `${p.name} Tới Trắng: ${winReason}`,
        payout,
      };
    }
  }

  // Player with 3 spades starts (or smallest card)
  let starter = 0;
  let minPow = Infinity;
  players.forEach((p, idx) => {
    const pow = tlPower(p.hand[0]);
    if (pow < minPow) {
      minPow = pow;
      starter = idx;
    }
  });

  return {
    phase: 'playing',
    players,
    currentTurn: starter,
    lastCombo: null,
    lastPlayerId: null,
    stake,
    winnerId: null,
    message: `${players[starter].name} đi trước!`,
    payout: 0,
  };
}

export function playTienLenTurn(
  state: TienLenState,
  playerId: number,
  cardsToPlay: Card[] | null // null = pass
): TienLenState {
  if (state.phase !== 'playing' || state.currentTurn !== playerId) return state;

  const players = state.players.map((p) => ({ ...p, hand: [...p.hand] }));
  const player = players[playerId];

  if (cardsToPlay === null) {
    // Cannot pass on free lead
    if (!state.lastCombo) return state;
    player.passed = true;
    return advanceTienLenTurn({ ...state, players, message: `${player.name} bỏ lượt.` });
  }

  const combo = detectTienLenCombo(cardsToPlay);
  if (!combo || !canBeatTienLen(combo, state.lastCombo)) {
    return state; // invalid play
  }

  // Remove played cards from hand
  const playedIds = new Set(combo.cards.map((c) => c.id));
  player.hand = player.hand.filter((c) => !playedIds.has(c.id));

  if (player.hand.length === 0) {
    player.finishedRank = 1;
    const payout = playerId === 0 ? state.stake * players.length : 0;
    return {
      ...state,
      phase: 'settled',
      players,
      lastCombo: combo,
      lastPlayerId: playerId,
      winnerId: playerId,
      payout,
      message: `${player.name} đã hết bài — NHẤT!`,
    };
  }

  return advanceTienLenTurn({
    ...state,
    players,
    lastCombo: combo,
    lastPlayerId: playerId,
    message: `${player.name} đánh ${combo.cards.length} lá.`,
  });
}

function advanceTienLenTurn(state: TienLenState): TienLenState {
  const n = state.players.length;
  let next = (state.currentTurn + 1) % n;
  for (let step = 0; step < n; step++) {
    if (next === state.lastPlayerId) {
      // Everyone else passed -> new round!
      const resetPlayers = state.players.map((p) => ({ ...p, passed: false }));
      return {
        ...state,
        players: resetPlayers,
        currentTurn: next,
        lastCombo: null,
        message: `${resetPlayers[next].name} giành được cái — Đánh tự do!`,
      };
    }
    if (!state.players[next].passed) {
      return { ...state, currentTurn: next };
    }
    next = (next + 1) % n;
  }
  return state;
}

// Enumerate candidate combos for AI
function enumerateCombos(hand: Card[]): TienLenCombo[] {
  const sorted = sortTienLenHand(hand);
  const combos: TienLenCombo[] = [];

  // Singles
  for (const c of sorted) {
    combos.push(detectTienLenCombo([c])!);
  }
  // Group by rank
  const byRank = new Map<number, Card[]>();
  for (const c of sorted) {
    const r = tlRankValue(c.rank);
    const list = byRank.get(r) ?? [];
    list.push(c);
    byRank.set(r, list);
  }
  for (const list of byRank.values()) {
    if (list.length >= 2) combos.push(detectTienLenCombo(list.slice(0, 2))!);
    if (list.length >= 3) combos.push(detectTienLenCombo(list.slice(0, 3))!);
    if (list.length === 4) combos.push(detectTienLenCombo(list)!);
  }
  // Straights (3..6 length)
  const uniqueRanks = Array.from(byRank.keys())
    .filter((r) => r < 15)
    .sort((a, b) => a - b);
  for (let i = 0; i < uniqueRanks.length; i++) {
    const seq: Card[] = [byRank.get(uniqueRanks[i])![0]];
    for (let j = i + 1; j < uniqueRanks.length; j++) {
      if (uniqueRanks[j] === uniqueRanks[j - 1] + 1) {
        seq.push(byRank.get(uniqueRanks[j])![0]);
        if (seq.length >= 3) {
          const det = detectTienLenCombo(seq);
          if (det) combos.push(det);
        }
      } else {
        break;
      }
    }
  }
  // 3+ consecutive pairs
  const pairRanks = uniqueRanks.filter((r) => (byRank.get(r)?.length ?? 0) >= 2);
  for (let i = 0; i < pairRanks.length; i++) {
    const seq: Card[] = [...byRank.get(pairRanks[i])!.slice(0, 2)];
    for (let j = i + 1; j < pairRanks.length; j++) {
      if (pairRanks[j] === pairRanks[j - 1] + 1) {
        seq.push(...byRank.get(pairRanks[j])!.slice(0, 2));
        if (seq.length >= 6) {
          const det = detectTienLenCombo(seq);
          if (det) combos.push(det);
        }
      } else {
        break;
      }
    }
  }

  return combos;
}

export function pickTienLenAIMove(
  state: TienLenState,
  difficulty: Difficulty
): Card[] | null {
  const player = state.players[state.currentTurn];
  if (!player) return null;

  const allCombos = enumerateCombos(player.hand);
  const valid = allCombos.filter((c) => canBeatTienLen(c, state.lastCombo));

  if (valid.length === 0) return null;

  if (difficulty === 'easy') {
    if (state.lastCombo && Math.random() < 0.25) return null;
    return valid[Math.floor(Math.random() * valid.length)].cards;
  }

  if (difficulty === 'medium') {
    // Prefer shedding multi-card combos when leading, or smallest valid when following
    if (!state.lastCombo) {
      valid.sort((a, b) => b.length - a.length || a.topPower - b.topPower);
      return valid[0].cards;
    }
    valid.sort((a, b) => a.topPower - b.topPower);
    return valid[0].cards;
  }

  // Hard: aggressive when an opponent is low on cards, otherwise shed longest low combo
  const minOpponentCards = Math.min(
    ...state.players.filter((p) => p.id !== player.id).map((p) => p.hand.length)
  );
  if (!state.lastCombo) {
    // Lead with longest non-2 combo
    const nonTwo = valid.filter((c) => tlRankValue(c.cards[c.cards.length - 1].rank) < 15);
    const pool = nonTwo.length > 0 ? nonTwo : valid;
    pool.sort((a, b) => b.length - a.length || a.topPower - b.topPower);
    return pool[0].cards;
  }
  valid.sort((a, b) => a.topPower - b.topPower);
  // If opponent has <= 3 cards, play strongest valid to steal lead
  if (minOpponentCards <= 3) {
    return valid[valid.length - 1].cards;
  }
  return valid[0].cards;
}
