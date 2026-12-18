import React, { useEffect, useState } from 'react';
import {
  BaccaratBetZone,
  BaccaratResult,
  BaiCaoResult,
  blackjackDouble,
  blackjackHit,
  blackjackSplit,
  blackjackStand,
  BlackjackState,
  evalBlackjackScore,
  evalXiDach,
  GameId,
  playBaccarat,
  playBaiCao,
  ROOM_TIERS,
  runWithWinBias,
  settleXiDach,
  startBlackjack,
  startXiDach,
  xiDachHit,
  XiDachState,
} from '@casino/core';
import { ChipRack } from '../components/ChipRack';
import { PlayingCard } from '../components/PlayingCard';
import { BotAvatar } from '../components/BotAvatar';
import { SpecialEffect, SpecialEffectsOverlay } from '../components/SpecialEffectsOverlay';
import { TurnTimerBadge } from '../components/TurnTimerBadge';
import { sound } from '../utils/sound';
import { voice } from '../utils/voice';
import { GameTableProps } from './types';

interface DealerCardGamesViewProps extends GameTableProps {
  gameId: Extract<GameId, 'xi-dach' | 'blackjack' | 'baccarat' | 'bai-cao'>;
}

export const DealerCardGamesView: React.FC<DealerCardGamesViewProps> = ({
  gameId,
  balance,
  tier,
  winRateBias,
  onWager,
  onSettle,
  onOutcome,
}) => {
  const tierCfg = ROOM_TIERS[tier];
  const [selectedChip, setSelectedChip] = useState<number>(tierCfg.baseStake);
  const [bet, setBet] = useState<number>(tierCfg.baseStake);

  // Blackjack
  const [bjState, setBjState] = useState<BlackjackState | null>(null);
  // Xi Dach
  const [xdState, setXdState] = useState<XiDachState | null>(null);
  // Baccarat
  const [bacBets, setBacBets] = useState<Partial<Record<BaccaratBetZone, number>>>({});
  const [bacRes, setBacRes] = useState<BaccaratResult | null>(null);
  const [bacRoad, setBacRoad] = useState<('P' | 'B' | 'T')[]>([]);
  // Bai Cao
  const [bcRes, setBcRes] = useState<BaiCaoResult | null>(null);
  const [bcRevealed, setBcRevealed] = useState<boolean[]>([false, false, false]);
  const [bcPeeking, setBcPeeking] = useState<boolean>(false);
  const [bcPeekSec, setBcPeekSec] = useState<number>(60);
  const [turnSec, setTurnSec] = useState<number>(15);
  const [specialFx, setSpecialFx] = useState<SpecialEffect | null>(null);

  const triggerDealerWinFx = (title: string, subtitle: string) => {
    const id = Date.now();
    setSpecialFx({ id, type: 'dragon-phoenix', title, subtitle });
    setTimeout(() => setSpecialFx((curr) => (curr?.id === id ? null : curr)), 2650);
  };

  useEffect(() => {
    setBjState(null);
    setXdState(null);
    setBacRes(null);
    setBcRes(null);
    setBcPeeking(false);
    setBcRevealed([false, false, false]);
    setBcPeekSec(60);
    setBacBets({});
    setBet(tierCfg.baseStake);
  }, [gameId, tierCfg.baseStake]);

  // 15s turn timer for Blackjack & Xì Dách
  const isCardTurn =
    (gameId === 'blackjack' && bjState?.phase === 'player') ||
    (gameId === 'xi-dach' && xdState?.phase === 'player');

  useEffect(() => {
    if (!isCardTurn) {
      setTurnSec(15);
      return;
    }
    const id = window.setInterval(() => setTurnSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [isCardTurn, bjState?.hands.length, bjState?.activeHandIndex, xdState?.playerCards.length]);

  useEffect(() => {
    if (!isCardTurn || turnSec > 0) return;
    if (gameId === 'blackjack' && bjState?.phase === 'player') {
      handleBJAction('stand');
    } else if (gameId === 'xi-dach' && xdState?.phase === 'player') {
      if (evalXiDach(xdState.playerCards).score < 16) handleXDHit();
      else handleXDStand();
    }
  }, [turnSec, isCardTurn]);

  // 60s Bài Cào Nặn Bài countdown
  useEffect(() => {
    if (gameId !== 'bai-cao' || !bcPeeking) {
      setBcPeekSec(60);
      return;
    }
    const id = window.setInterval(() => setBcPeekSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [gameId, bcPeeking]);

  useEffect(() => {
    if (gameId === 'bai-cao' && bcPeeking && bcPeekSec === 0) {
      revealAllBaiCao();
    }
  }, [bcPeekSec, bcPeeking, gameId]);

  // ---- BLACKJACK ----
  const handleStartBJ = () => {
    if (!onWager(bet, 'Blackjack Bet')) return;
    sound.playCard();
    const st = startBlackjack(bet);
    setBjState(st);
    if (st.phase === 'settled') {
      onSettle(bet, st.totalPayout, 'Blackjack');
      if (st.totalPayout > bet) {
        sound.playWin();
        voice.speak('thang');
        onOutcome('win', '🎉 BLACKJACK 21!', `+${st.totalPayout.toLocaleString()} Coins`);
      } else if (st.totalPayout === bet) {
        onOutcome('draw', 'BLACKJACK PUSH', `Refund ${bet.toLocaleString()} Coins`);
      } else {
        sound.playLose();
        onOutcome('lose', 'DEALER WINS', `-${bet.toLocaleString()} Coins`);
      }
    }
  };

  const handleBJAction = (action: 'hit' | 'stand' | 'double' | 'split') => {
    if (!bjState || bjState.phase !== 'player') return;
    let next = bjState;
    if (action === 'hit') {
      sound.playCard();
      next = blackjackHit(bjState);
    } else if (action === 'stand') {
      next = blackjackStand(bjState);
    } else if (action === 'double') {
      const currBet = bjState.hands[bjState.activeHandIndex].bet;
      if (!onWager(currBet, 'Double Blackjack')) return;
      sound.playChip();
      next = blackjackDouble(bjState);
    } else if (action === 'split') {
      const currBet = bjState.hands[0].bet;
      if (!onWager(currBet, 'Split Blackjack')) return;
      sound.playCard();
      next = blackjackSplit(bjState);
    }
    setBjState(next);
    if (next.phase === 'settled') {
      const totalStaked = next.hands.reduce((s, h) => s + h.bet, 0);
      onSettle(totalStaked, next.totalPayout, 'Blackjack');
      if (next.totalPayout > totalStaked) {
        sound.playWin();
        voice.speak('thang');
        onOutcome('win', '🎉 BLACKJACK WIN!', `+${next.totalPayout.toLocaleString()} Coins`);
      } else if (next.totalPayout > 0) {
        onOutcome('draw', 'PUSH', `Refund ${next.totalPayout.toLocaleString()} Coins`);
      } else {
        sound.playLose();
        onOutcome('lose', 'DEALER WINS', `-${totalStaked.toLocaleString()} Coins`);
      }
    }
  };

  // ---- XÌ DÁCH ----
  const handleStartXD = () => {
    if (!onWager(bet, 'Cược Xì Dách')) return;
    sound.playCard();
    const st = startXiDach(bet);
    setXdState(st);
    if (st.phase === 'settled') {
      onSettle(bet, st.payout, 'Xì Dách');
      if (st.payout > bet) sound.playWin();
    }
  };

  const handleXDHit = () => {
    if (!xdState || xdState.phase !== 'player') return;
    sound.playCard();
    const next = xiDachHit(xdState);
    setXdState(next);
    if (next.phase === 'settled') {
      onSettle(bet, next.payout, 'Xì Dách');
      if (next.payout > bet) sound.playWin();
      else if (next.payout === 0) sound.playLose();
    }
  };

  const handleXDStand = () => {
    if (!xdState || xdState.phase !== 'player') return;
    const next = settleXiDach(xdState);
    setXdState(next);
    onSettle(bet, next.payout, 'Xì Dách');
    if (next.payout > bet) {
      sound.playWin();
      onOutcome('win', '🎉 THẮNG XÌ DÁCH!', `+${next.payout.toLocaleString()} Coin`);
    } else if (next.payout === bet) {
      onOutcome('draw', 'HÒA XÌ DÁCH', `Hoàn ${bet.toLocaleString()} Coin`);
    } else {
      sound.playLose();
      onOutcome('lose', 'THUA XÌ DÁCH', `-${bet.toLocaleString()} Coin`);
    }
  };

  // ---- BACCARAT ----
  const totalBacBet = Object.values(bacBets).reduce((s, v) => s + (v ?? 0), 0);
  const addBacBet = (z: BaccaratBetZone) => {
    if (totalBacBet + selectedChip > balance) return;
    sound.playChip();
    setBacBets((prev) => ({ ...prev, [z]: (prev[z] ?? 0) + selectedChip }));
  };

  const handlePlayBaccarat = () => {
    if (totalBacBet <= 0 || !onWager(totalBacBet, 'Baccarat Bet')) return;
    sound.playCard();
    const res = runWithWinBias(() => playBaccarat(bacBets), winRateBias);
    setBacRes(res);
    const mark: 'P' | 'B' | 'T' =
      res.winner === 'player' ? 'P' : res.winner === 'banker' ? 'B' : 'T';
    setBacRoad((r) => [mark, ...r].slice(0, 18));
    onSettle(totalBacBet, res.payout, 'Baccarat');
    if (res.net > 0) {
      sound.playWin();
      if (res.payout >= bet * 2) {
        voice.speak('thang');
        triggerDealerWinFx(`${res.winner.toUpperCase()} WINS!`, `+${res.payout.toLocaleString()} Coins`);
      }
      onOutcome('win', `🎉 ${res.winner.toUpperCase()} WINS!`, `+${res.payout.toLocaleString()} Coins`);
    } else if (res.payout > 0) {
      onOutcome('draw', 'BACCARAT TIE', `Refund ${res.payout.toLocaleString()} Coins`);
    } else {
      sound.playLose();
      onOutcome('lose', 'NO WIN', `${res.net.toLocaleString()} Coins`);
    }
  };

  // ---- BÀI CÀO (60s NẶN BÀI) ----
  const finalizeBaiCao = (res: BaiCaoResult) => {
    setBcPeeking(false);
    setBcRevealed([true, true, true]);
    onSettle(bet, res.payout, 'Bài Cào');
    if (res.payout > bet) {
      sound.playWin();
      voice.speak('thang');
      triggerDealerWinFx('THẮNG BÀI CÀO!', `+${res.payout.toLocaleString()} Coin`);
      onOutcome('win', '🎉 THẮNG BÀI CÀO!', `+${res.payout.toLocaleString()} Coin`);
    } else {
      sound.playLose();
      onOutcome('lose', 'THUA BÀI CÀO', `-${bet.toLocaleString()} Coin`);
    }
  };

  const handlePlayBaiCao = () => {
    if (bcPeeking) return;
    if (!onWager(bet, 'Cược Bài Cào')) return;
    sound.playCard();
    const res = runWithWinBias(() => playBaiCao(bet, 3), winRateBias);
    setBcRes(res);
    setBcRevealed([false, false, false]);
    setBcPeekSec(60);
    setBcPeeking(true);
  };

  const revealBaiCaoCard = (cardIdx: number) => {
    if (!bcPeeking || !bcRes || bcRevealed[cardIdx]) return;
    sound.playCard();
    const next = [...bcRevealed];
    next[cardIdx] = true;
    setBcRevealed(next);
    if (next.every(Boolean)) {
      window.setTimeout(() => finalizeBaiCao(bcRes), 450);
    }
  };

  const revealAllBaiCao = () => {
    if (!bcPeeking || !bcRes) return;
    sound.playCard();
    finalizeBaiCao(bcRes);
  };

  const gameHeaderMap: Record<typeof gameId, { badge: string; rule: string }> = {
    blackjack: { badge: '🃏 BLACKJACK 21 VIP', rule: 'BLACKJACK PAYS 3 TO 2 • DEALER STANDS ON ALL 17' },
    'xi-dach': { badge: '🎴 ROYAL 21 VIP', rule: 'DOUBLE ACE • BLACKJACK • 5-CARD CHARLIE' },
    baccarat: { badge: '💎 BACCARAT VIP SALON', rule: 'PLAYER 1:1 • BANKER 0.95:1 • TIE 8:1' },
    'bai-cao': { badge: '🔥 3-CARD LUCKY 9', rule: 'THREE FACE CARDS • NATURAL 9 BIG WIN' },
  };

  return (
    <div className="club-poker-stage">
      <SpecialEffectsOverlay effect={specialFx} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="pill" style={{ borderColor: 'rgba(245,197,66,0.45)', color: '#fde047' }}>
          {gameHeaderMap[gameId].badge} • {tier.toUpperCase()} TABLE
        </div>
        <BotAvatar name="VIP Dealer Evelyn" gender="female" mood="happy" active hairColor="#451a03" shirtColor="#9f1239" />
      </div>

      <div className="vip-dealer-table">
        <div className="vip-dealer-banner" style={{ marginBottom: 14 }}>
          {gameHeaderMap[gameId].rule}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, position: 'relative', zIndex: 2 }}>
      {/* BLACKJACK */}
      {gameId === 'blackjack' && (
        <>
          {bjState ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 6, textAlign: 'center', fontWeight: 800 }}>
                  DEALER{' '}
                  {bjState.phase === 'settled'
                    ? `(${evalBlackjackScore(bjState.dealerCards).score} pts)`
                    : ''}
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                  {bjState.dealerCards.map((c, idx) => (
                    <PlayingCard
                      key={c.id}
                      card={c}
                      faceDown={bjState.phase === 'player' && idx === 1}
                    />
                  ))}
                </div>
              </div>

              <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047' }}>
                {bjState.phase === 'player'
                  ? 'Your Turn: Choose HIT, STAND, DOUBLE, or SPLIT'
                  : bjState.totalPayout > bjState.hands.reduce((s, h) => s + h.bet, 0)
                  ? `🎉 YOU WIN +${bjState.totalPayout.toLocaleString()} Coins!`
                  : bjState.totalPayout > 0
                  ? `PUSH • Refunded ${bjState.totalPayout.toLocaleString()} Coins`
                  : 'Dealer Wins this hand — Deal again!'}
              </div>

              <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
                {bjState.hands.map((h, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 12,
                      borderRadius: 14,
                      border:
                        bjState.phase === 'player' && bjState.activeHandIndex === i
                          ? '2px solid #f5c542'
                          : '1px solid rgba(255,255,255,0.15)',
                      background: 'rgba(15,23,42,0.45)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 6 }}>
                      {h.cards.map((c) => (
                        <PlayingCard key={c.id} card={c} />
                      ))}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#fde047' }}>
                      {evalBlackjackScore(h.cards).score} pts • Bet {h.bet.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>

              {bjState.phase === 'player' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                  <TurnTimerBadge secondsLeft={turnSec} maxSeconds={15} />
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button className="gold-btn" onClick={() => handleBJAction('hit')}>
                    HIT
                  </button>
                  <button className="secondary-btn" onClick={() => handleBJAction('stand')}>
                    STAND
                  </button>
                  {bjState.hands[bjState.activeHandIndex].cards.length === 2 && (
                    <button
                      className="secondary-btn"
                      disabled={balance < bjState.hands[bjState.activeHandIndex].bet}
                      onClick={() => handleBJAction('double')}
                    >
                      DOUBLE (2x)
                    </button>
                  )}
                  {bjState.hands.length === 1 &&
                    bjState.hands[0].cards.length === 2 &&
                    (bjState.hands[0].cards[0].rank >= 10 && bjState.hands[0].cards[0].rank < 14
                      ? 10
                      : bjState.hands[0].cards[0].rank) ===
                      (bjState.hands[0].cards[1].rank >= 10 && bjState.hands[0].cards[1].rank < 14
                        ? 10
                        : bjState.hands[0].cards[1].rank) && (
                      <button
                        className="secondary-btn"
                        disabled={balance < bjState.hands[0].bet}
                        onClick={() => handleBJAction('split')}
                      >
                        SPLIT
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button className="gold-btn" onClick={() => setBjState(null)}>
                  NEW HAND
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
              <ChipRack selectedChip={bet} onSelect={setBet} balance={balance} />
              <button className="gold-btn" disabled={balance < bet} onClick={handleStartBJ}>
                DEAL ({bet.toLocaleString()} Coins)
              </button>
            </div>
          )}
        </>
      )}

      {/* XÌ DÁCH */}
      {gameId === 'xi-dach' && (
        <>
          {xdState ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 6, textAlign: 'center' }}>
                  Nhà cái {xdState.phase === 'settled' ? `(${evalXiDach(xdState.dealerCards).label})` : ''}
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                  {xdState.dealerCards.map((c, idx) => (
                    <PlayingCard key={c.id} card={c} faceDown={xdState.phase === 'player' && idx > 0} />
                  ))}
                </div>
              </div>

              <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047' }}>
                {xdState.message}
              </div>

              <div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 6 }}>
                  {xdState.playerCards.map((c) => (
                    <PlayingCard key={c.id} card={c} />
                  ))}
                </div>
                <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 14 }}>
                  Bài của bạn: {evalXiDach(xdState.playerCards).label}
                </div>
              </div>

              {xdState.phase === 'player' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                  <TurnTimerBadge secondsLeft={turnSec} maxSeconds={15} />
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      className="gold-btn"
                      disabled={xdState.playerCards.length >= 5}
                      onClick={handleXDHit}
                    >
                      Rút bài
                    </button>
                    <button
                      className="secondary-btn"
                      disabled={evalXiDach(xdState.playerCards).score < 16}
                      onClick={handleXDStand}
                    >
                      Dừng / Xét bài
                    </button>
                  </div>
                </div>
              ) : (
                <button className="gold-btn" onClick={() => setXdState(null)}>
                  Chơi ván mới
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
              <ChipRack selectedChip={bet} onSelect={setBet} balance={balance} />
              <button className="gold-btn" disabled={balance < bet} onClick={handleStartXD}>
                Chia bài Xì Dách ({bet.toLocaleString()} Coin)
              </button>
            </div>
          )}
        </>
      )}

      {/* BACCARAT */}
      {gameId === 'baccarat' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047' }}>
              {bacRes
                ? `${bacRes.winner.toUpperCase()} WINS (P:${bacRes.playerScore} - B:${bacRes.bankerScore}) | ${
                    bacRes.net >= 0 ? `+${bacRes.net}` : bacRes.net
                  } Coins`
                : 'Place your chips on Player, Banker, or Tie'}
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              {bacRoad.map((r, i) => (
                <span
                  key={i}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    fontSize: 11,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: r === 'P' ? '#2563eb' : r === 'B' ? '#dc2626' : '#16a34a',
                  }}
                >
                  {r}
                </span>
              ))}
            </div>
          </div>

          {bacRes && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, textAlign: 'center' }}>
              <div style={{ background: 'rgba(37, 99, 235, 0.2)', padding: 12, borderRadius: 12 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>PLAYER ({bacRes.playerScore})</div>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                  {bacRes.playerCards.map((c) => (
                    <PlayingCard key={c.id} card={c} size="sm" />
                  ))}
                </div>
              </div>
              <div style={{ background: 'rgba(220, 38, 38, 0.2)', padding: 12, borderRadius: 12 }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>BANKER ({bacRes.bankerScore})</div>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                  {bacRes.bankerCards.map((c) => (
                    <PlayingCard key={c.id} card={c} size="sm" />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {[
              { id: 'player' as BaccaratBetZone, label: 'PLAYER (1:1)', bg: 'linear-gradient(155deg, rgba(37,99,235,0.6), rgba(15,23,42,0.9))' },
              { id: 'tie' as BaccaratBetZone, label: 'TIE (1:8)', bg: 'linear-gradient(155deg, rgba(22,163,74,0.6), rgba(15,23,42,0.9))' },
              { id: 'banker' as BaccaratBetZone, label: 'BANKER (1:0.95)', bg: 'linear-gradient(155deg, rgba(220,38,38,0.6), rgba(15,23,42,0.9))' },
            ].map((z) => {
              const isWin = bacRes?.winner === z.id;
              return (
                <button
                  key={z.id}
                  onClick={() => addBacBet(z.id)}
                  className={isWin ? 'felt-zone is-winner win-blink' : 'felt-zone'}
                  style={{
                    background: z.bg,
                    border: isWin ? '2px solid #fde047' : '1.5px solid rgba(251,191,36,0.35)',
                    borderRadius: 14,
                    padding: 18,
                    color: '#fff',
                    fontWeight: 900,
                    fontSize: 15,
                  }}
                >
                  <div>{z.label}</div>
                  {bacBets[z.id] ? (
                    <div style={{ color: '#fde047', marginTop: 6, fontSize: 16 }}>
                      {bacBets[z.id]?.toLocaleString()}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>

          <ChipRack selectedChip={selectedChip} onSelect={setSelectedChip} balance={balance} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 800 }}>
              Total Bet: <strong style={{ color: '#fde047' }}>{totalBacBet.toLocaleString()} Coins</strong>
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="secondary-btn" onClick={() => setBacBets({})}>
                Clear
              </button>
              <button className="gold-btn" disabled={totalBacBet === 0} onClick={handlePlayBaccarat}>
                DEAL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BÀI CÀO 3 CÂY (60s NẶN BÀI) */}
      {gameId === 'bai-cao' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
          {bcPeeking && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <TurnTimerBadge secondsLeft={bcPeekSec} maxSeconds={60} label="Nặn bài" />
              <div style={{ fontSize: 12.5, color: '#fde047', fontWeight: 700 }}>
                Chạm vào từng lá bài úp của bạn để nặn bài (hoặc bấm Mở Hết)!
              </div>
            </div>
          )}

          {bcRes && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, width: '100%' }}>
              {bcRes.seats.map((s, idx) => {
                const isPlayer = idx === 0;
                const isWinner = !bcPeeking && bcRes.winnerIndex === idx;
                return (
                  <div
                    key={idx}
                    style={{
                      padding: 12,
                      borderRadius: 14,
                      background: isWinner ? 'rgba(245, 197, 66, 0.22)' : 'rgba(15, 23, 42, 0.72)',
                      border: isWinner ? '2px solid #f5c542' : '1px solid rgba(255,255,255,0.12)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    {idx > 0 && (
                      <BotAvatar
                        name={s.name}
                        gender={idx === 2 ? 'female' : 'male'}
                        mood={bcPeeking ? 'thinking' : isWinner ? 'happy' : 'angry'}
                        active={isWinner}
                        bubble={bcPeeking ? 'Đang chờ...' : isWinner ? '9 nút!' : undefined}
                      />
                    )}
                    <div style={{ fontWeight: 800, fontSize: 14 }}>
                      {isPlayer ? `${s.name} — ` : ''}
                      <span style={{ color: '#fde047' }}>
                        {bcPeeking ? (isPlayer ? 'Đang nặn bài...' : 'Chờ mở bài') : s.eval.label}
                      </span>
                    </div>
                    <div className="card-slam-in" style={{ display: 'flex', gap: 8 }}>
                      {s.cards.map((c, cIdx) => {
                        const faceDown = bcPeeking && (!isPlayer || !bcRevealed[cIdx]);
                        return (
                          <div
                            key={c.id}
                            style={{
                              cursor: bcPeeking && isPlayer && faceDown ? 'pointer' : 'default',
                              transform: bcPeeking && isPlayer && faceDown ? 'translateY(-3px)' : 'none',
                              transition: 'transform 0.2s ease',
                            }}
                          >
                            <PlayingCard
                              card={c}
                              faceDown={faceDown}
                              highlight={bcPeeking && isPlayer && faceDown}
                              size={isPlayer ? 'md' : 'sm'}
                              onClick={() => isPlayer && revealBaiCaoCard(cIdx)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {bcPeeking ? (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                className="gold-btn"
                onClick={() => {
                  const nextIdx = bcRevealed.findIndex((r) => !r);
                  if (nextIdx >= 0) revealBaiCaoCard(nextIdx);
                }}
              >
                🤏 Nặn Lá Tiếp Theo ({bcRevealed.filter(Boolean).length}/3)
              </button>
              <button className="secondary-btn" onClick={revealAllBaiCao}>
                ⚡ Mở Hết Bài
              </button>
            </div>
          ) : (
            <>
              <ChipRack selectedChip={bet} onSelect={setBet} balance={balance} />
              <button className="gold-btn" disabled={balance < bet} onClick={handlePlayBaiCao}>
                {bcRes ? 'Chơi tiếp' : 'Chia Bài Cào'} ({bet.toLocaleString()} Coin)
              </button>
            </>
          )}
        </div>
      )}
        </div>
      </div>
    </div>
  );
};
