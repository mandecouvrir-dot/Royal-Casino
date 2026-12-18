import assert from 'node:assert/strict';
import {
  INITIAL_COINS,
  createWallet,
  lockBet,
  settleWin,
  resetWalletToDefault,
  GAME_CATALOG,
  playXocDia,
  playTaiXiu,
  playBauCua,
  playRoulette,
  playSlotSpin,
  startBlackjack,
  blackjackHit,
  blackjackStand,
  startXiDach,
  settleXiDach,
  playBaccarat,
  playBaiCao,
  startTienLen,
  pickTienLenAIMove,
  playTienLenTurn,
  startPhom,
  runPhomAIStep,
  startPoker,
  pickPokerAIAction,
  applyPokerAction,
} from '../dist/index.js';

// 1. Wallet 99,999 coin test
let w = createWallet();
assert.equal(w.balance, 99999);
assert.equal(INITIAL_COINS, 99999);
w = lockBet(w, 1000, 'Test bet');
assert.equal(w.balance, 98999);
assert.equal(w.locked, 1000);
w = settleWin(w, 1000, 2000, 'Win');
assert.equal(w.balance, 100999);
w = resetWalletToDefault();
assert.equal(w.balance, 99999);

// 2. Catalog has 12 games
assert.equal(GAME_CATALOG.length, 12);

// 3. Betting games
const xd = playXocDia({ chan: 100 });
assert.equal(xd.coins.length, 4);
assert.equal(xd.totalBet, 100);

const tx = playTaiXiu({ tai: 200 });
assert.equal(tx.dice.length, 3);
assert.ok(tx.sum >= 3 && tx.sum <= 18);

const bc = playBauCua({ bau: 100, cua: 100 });
assert.equal(bc.dice.length, 3);
assert.equal(bc.totalBet, 200);

const rl = playRoulette({ red: 500 });
assert.ok(rl.number >= 0 && rl.number <= 36);

const sl = playSlotSpin(100);
assert.equal(sl.grid.length, 5);
assert.equal(sl.grid[0].length, 3);

// 4. Dealer card games
let bj = startBlackjack(500);
if (bj.phase === 'player') {
  bj = blackjackHit(bj);
  if (bj.phase === 'player') bj = blackjackStand(bj);
}
assert.equal(bj.phase, 'settled');

let xdach = startXiDach(300);
if (xdach.phase === 'player') xdach = settleXiDach(xdach);
assert.equal(xdach.phase, 'settled');

const bac = playBaccarat({ player: 1000 });
assert.ok(bac.playerCards.length >= 2 && bac.bankerCards.length >= 2);

const bcao = playBaiCao(200, 3);
assert.equal(bcao.seats.length, 4);

// 5. Turn-based AI card games
let tl = startTienLen(100, 4);
let guard = 0;
while (tl.phase === 'playing' && guard < 200) {
  const move = pickTienLenAIMove(tl, 'hard');
  tl = playTienLenTurn(tl, tl.currentTurn, move);
  guard++;
}
assert.equal(tl.phase, 'settled');

let ph = startPhom(100, 4);
ph = { ...ph, players: ph.players.map((p) => ({ ...p, isAI: true })) };
guard = 0;
while (ph.phase === 'playing' && guard < 100) {
  ph = runPhomAIStep(ph, 'medium');
  guard++;
}
assert.equal(ph.phase, 'settled');

let pk = startPoker(2000, 25, 4);
guard = 0;
while (pk.phase === 'playing' && guard < 100) {
  const act = pickPokerAIAction(pk, 'hard');
  pk = applyPokerAction(pk, act);
  guard++;
}
assert.equal(pk.phase, 'settled');

console.log('All 12 casino game engines & 99,999 coin wallet tests passed!');
