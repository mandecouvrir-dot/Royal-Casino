import React, { useEffect, useState } from 'react';
import {
  applyPokerAction,
  evalBestPokerHand,
  pickPokerAIAction,
  PokerState,
  ROOM_TIERS,
  startPoker,
} from '@casino/core';
import { PlayingCard } from '../components/PlayingCard';
import { BotAvatar, BotGender, BotMood } from '../components/BotAvatar';
import { DealingStage } from '../components/DealingStage';
import { CasinoWebGL3D, CharacterAction, Seat3DInfo } from '../components/CasinoWebGL3D';
import { SpecialEffect, SpecialEffectsOverlay } from '../components/SpecialEffectsOverlay';
import { TurnTimerBadge } from '../components/TurnTimerBadge';
import { sound } from '../utils/sound';
import { voice } from '../utils/voice';
import { GameTableProps } from './types';

const POKER_BOTS: { gender: BotGender; hair: string; shirt: string }[] = [
  { gender: 'male', hair: '#0f172a', shirt: '#334155' },
  { gender: 'female', hair: '#92400e', shirt: '#7c3aed' },
  { gender: 'male', hair: '#451a03', shirt: '#b91c1c' },
];

export const PokerView: React.FC<GameTableProps> = ({
  balance,
  difficulty,
  tier,
  onWager,
  onSettle,
  onOutcome,
}) => {
  const tierCfg = ROOM_TIERS[tier];
  const buyIn = Math.min(balance, tierCfg.baseStake * 40);
  const [state, setState] = useState<PokerState | null>(null);
  const [dealing, setDealing] = useState(false);
  const [raiseVal, setRaiseVal] = useState<number>(tierCfg.baseStake * 2);
  const [show3D, setShow3D] = useState(false);
  const [specialFx, setSpecialFx] = useState<SpecialEffect | null>(null);
  const [turnSec, setTurnSec] = useState(15);

  const triggerPokerWinFx = (payout: number) => {
    const id = Date.now();
    setSpecialFx({
      id,
      type: 'dragon-phoenix',
      title: 'THẮNG POT POKER!',
      subtitle: `Thu về +${payout.toLocaleString()} Coin!`,
    });
    setTimeout(() => setSpecialFx((curr) => (curr?.id === id ? null : curr)), 2650);
  };

  const handleStart = () => {
    if (buyIn <= 0 || !onWager(buyIn, 'Buy-in Poker')) return;
    const st = startPoker(buyIn, Math.max(10, Math.floor(tierCfg.baseStake / 2)), 4);
    setState(st);
    setRaiseVal(st.highBet + st.bigBlind * 2);
    setDealing(true);
  };

  useEffect(() => {
    if (dealing || !state || state.phase !== 'playing') return;
    const curr = state.players[state.currentTurn];
    if (!curr.isAI) return;

    const timer = setTimeout(() => {
      const act = pickPokerAIAction(state, difficulty);
      if (act.type === 'raise' || act.type === 'call') sound.playChip();
      const next = applyPokerAction(state, act);
      setState(next);
      setRaiseVal(next.highBet + next.bigBlind * 2);
      if (next.phase === 'settled') {
        onSettle(buyIn, next.playerPayout, 'Poker');
        if (next.winnerIds.includes(0)) {
          sound.playWin();
          voice.speak('thang');
          triggerPokerWinFx(next.playerPayout);
          onOutcome('win', '🎉 THẮNG POT POKER!', `+${next.playerPayout.toLocaleString()} Coin`);
        } else {
          sound.playLose();
          onOutcome('lose', 'THUA VÁN POKER', `-${buyIn.toLocaleString()} Coin`);
        }
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [dealing, state, difficulty, buyIn]);

  const human = state?.players[0];
  const isHumanTurn = Boolean(state && state.phase === 'playing' && state.currentTurn === 0);
  const toCall = state && human ? state.highBet - human.currentBet : 0;

  const actHuman = (action: Parameters<typeof applyPokerAction>[1]) => {
    if (!state || !isHumanTurn) return;
    if (action.type === 'call' || action.type === 'raise') sound.playChip();
    const next = applyPokerAction(state, action);
    setState(next);
    setRaiseVal(next.highBet + next.bigBlind * 2);
    if (next.phase === 'settled') {
      onSettle(buyIn, next.playerPayout, 'Poker');
      if (next.winnerIds.includes(0)) {
        sound.playWin();
        voice.speak('thang');
        triggerPokerWinFx(next.playerPayout);
        onOutcome('win', '🎉 THẮNG POT POKER!', `+${next.playerPayout.toLocaleString()} Coin`);
      } else {
        sound.playLose();
        onOutcome('lose', 'THUA VÁN POKER', `-${buyIn.toLocaleString()} Coin`);
      }
    }
  };

  useEffect(() => {
    if (!isHumanTurn || dealing) {
      setTurnSec(15);
      return;
    }
    const id = window.setInterval(() => setTurnSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [isHumanTurn, dealing, state?.currentTurn, state?.street, state?.highBet]);

  useEffect(() => {
    if (!isHumanTurn || dealing || turnSec > 0) return;
    actHuman({ type: toCall === 0 ? 'check' : 'fold' });
  }, [turnSec, isHumanTurn, dealing]);

  if (!state || !human) {
    return (
      <div className="club-poker-stage">
        <div className="club-poker-table" style={{ gridTemplateRows: '1fr', justifyItems: 'center', textAlign: 'center' }}>
          <div style={{ zIndex: 2 }}>
            <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047', marginBottom: 12 }}>
              ♦️ TEXAS HOLD&apos;EM POKER CLUB
            </div>
            <h3 style={{ margin: '0 0 8px', color: '#fff', fontSize: 26, fontWeight: 900 }}>
              Royal Casino — Poker Club VIP
            </h3>
            <p style={{ color: '#cbd5e1', marginBottom: 22, fontSize: 14 }}>
              Buy-in bàn: <strong style={{ color: '#fde047' }}>{buyIn.toLocaleString()} Coin</strong> • Độ khó:{' '}
              <strong>{difficulty.toUpperCase()}</strong>
            </p>
            <button className="gold-btn" disabled={balance < 100} onClick={handleStart}>
              ▶ Ngồi Vào Bàn Poker
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (dealing) {
    return (
      <div className="club-poker-stage">
        <div className="club-poker-table" style={{ gridTemplateRows: '1fr' }}>
          <DealingStage seatCount={4} cardsPerSeat={2} onComplete={() => setDealing(false)} />
        </div>
      </div>
    );
  }

  const myEval = evalBestPokerHand([...human!.holeCards, ...state.communityCards]);
  const minRaise = state.highBet + state.bigBlind;
  const maxRaise = human!.currentBet + human!.chips;

  const seats3D: Seat3DInfo[] = state.players.slice(1).map((p, idx) => {
    const prof = POKER_BOTS[idx % POKER_BOTS.length];
    const isTurn = state.currentTurn === p.id && state.phase === 'playing';
    let action: CharacterAction = 'idle';
    if (state.phase === 'settled') {
      action = state.winnerIds.includes(p.id) ? 'win_celebrate' : 'disappointed';
    } else if (p.folded) {
      action = 'pass';
    } else if (isTurn) {
      action = 'determined';
    } else if (state.highBet > p.chips * 0.4) {
      action = 'scared';
    } else if (p.currentBet > 0) {
      action = 'play_card';
    }
    return { name: p.name, gender: prof.gender, active: isTurn, action };
  });

  const renderOpponentPod = (p: PokerState['players'][number], idx: number) => {
    const prof = POKER_BOTS[idx % POKER_BOTS.length];
    const isTurn = state.currentTurn === p.id && state.phase === 'playing';
    let mood: BotMood = 'idle';
    let bubble: string | undefined;
    if (state.phase === 'settled') {
      mood = state.winnerIds.includes(p.id) ? 'happy' : 'angry';
      bubble = state.winnerIds.includes(p.id) ? 'Thắng Pot!' : undefined;
    } else if (p.folded) {
      mood = 'passed';
      bubble = 'Úp bài';
    } else if (isTurn) {
      mood = 'thinking';
      bubble = 'Đang tính...';
    }

    return (
      <div
        key={p.id}
        className={`club-seat-pod ${isTurn ? 'is-active' : ''}`}
        style={{ opacity: p.folded ? 0.55 : 1 }}
      >
        <BotAvatar
          name={p.name}
          gender={prof.gender}
          mood={mood}
          active={isTurn}
          bubble={bubble}
          hairColor={prof.hair}
          shirtColor={prof.shirt}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontSize: 12.5, color: '#fde047', fontWeight: 800 }}>
            🪙 {p.chips.toLocaleString()}
          </div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 999,
              background: p.folded ? 'rgba(239,68,68,0.24)' : 'rgba(59,130,246,0.24)',
              color: p.folded ? '#fca5a5' : '#93c5fd',
              width: 'fit-content',
            }}
          >
            {p.folded ? 'FOLD' : p.currentBet > 0 ? `Cược ${p.currentBet}` : 'Chờ'}
          </div>
          <div style={{ display: 'flex', gap: 3, marginTop: 2 }}>
            {p.holeCards.map((c) => (
              <PlayingCard
                key={c.id}
                card={c}
                faceDown={state.phase !== 'settled' || p.folded}
                size="sm"
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  const oppLeft = state.players[1];
  const oppTop = state.players[2];
  const oppRight = state.players[3];

  return (
    <div className="club-poker-stage">
      <SpecialEffectsOverlay effect={specialFx} />
      {/* Top Club Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div className="pill" style={{ borderColor: 'rgba(245,197,66,0.4)', color: '#fde047' }}>
          ♦️ Texas Hold&apos;em Club • Blinds {state.smallBlind}/{state.bigBlind} • {state.street.toUpperCase()}
        </div>
        <button
          className={show3D ? 'gold-btn' : 'secondary-btn'}
          style={{ padding: '6px 12px', fontSize: 12 }}
          onClick={() => setShow3D(!show3D)}
        >
          {show3D ? '✕ Ẩn Góc Nhìn 3D' : '🌐 Xem Sòng Bạc 3D'}
        </button>
      </div>

      {show3D && <CasinoWebGL3D seats={seats3D} />}

      {/* UNIFIED OVAL CLUB POKER TABLE */}
      <div className="club-poker-table">
        {/* TOP SEAT (Center) */}
        <div style={{ display: 'flex', justifyContent: 'center', zIndex: 3 }}>
          {oppTop && renderOpponentPod(oppTop, 1)}
        </div>

        {/* MIDDLE ROW: LEFT SEAT + CENTER COMMUNITY CARDS + RIGHT SEAT */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
            zIndex: 3,
          }}
        >
          {oppLeft && renderOpponentPod(oppLeft, 0)}

          {/* CENTER FELT: POT + 5 COMMUNITY CARDS */}
          <div
            style={{
              flex: '1 1 320px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
            }}
          >
            <div
              className="pill"
              style={{
                background: 'rgba(7, 11, 20, 0.9)',
                borderColor: '#f5c542',
                color: '#fde047',
                fontSize: 14,
                padding: '6px 18px',
              }}
            >
              💰 POT: {state.pot.toLocaleString()} Coin • {state.message}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              {Array.from({ length: 5 }, (_, idx) => {
                const card = state.communityCards[idx];
                return card ? (
                  <div key={card.id} className="card-slam-in">
                    <PlayingCard card={card} size="md" />
                  </div>
                ) : (
                  <div
                    key={`slot-${idx}`}
                    style={{
                      width: 70,
                      height: 102,
                      borderRadius: 9,
                      border: '1.5px dashed rgba(245, 197, 66, 0.35)',
                      background: 'rgba(0, 0, 0, 0.2)',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {oppRight && renderOpponentPod(oppRight, 2)}
        </div>

        {/* BOTTOM CENTER: PLAYER SEAT */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 3 }}>
          {isHumanTurn && <TurnTimerBadge secondsLeft={turnSec} maxSeconds={15} />}
          <div
            className={`club-seat-pod ${isHumanTurn ? 'is-active' : ''}`}
            style={{ padding: '10px 20px', gap: 16 }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              {human.holeCards.map((c) => (
                <PlayingCard key={c.id} card={c} size="md" />
              ))}
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 15, color: '#fff' }}>
                Bạn • <span style={{ color: '#fde047' }}>{human.chips.toLocaleString()} Coin</span>
              </div>
              <div style={{ fontSize: 12.5, color: '#4ade80', fontWeight: 700, marginTop: 3 }}>
                {myEval.label}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM POKER CLUB BETTING DOCK */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          background: 'rgba(9, 13, 24, 0.92)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 16,
          padding: '12px 18px',
        }}
      >
        <div style={{ fontSize: 13, color: '#94a3b8', fontWeight: 600 }}>
          {isHumanTurn ? '⚡ Đến lượt bạn hành động!' : state.phase === 'playing' ? 'Đang chờ đối thủ...' : 'Ván đấu kết thúc'}
        </div>

        {state.phase === 'playing' ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            {isHumanTurn && human.chips > toCall && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  className="secondary-btn"
                  style={{ padding: '5px 10px', fontSize: 11 }}
                  onClick={() => setRaiseVal(Math.min(maxRaise, Math.max(minRaise, Math.floor(state.pot * 0.5))))}
                >
                  1/2 Pot
                </button>
                <button
                  className="secondary-btn"
                  style={{ padding: '5px 10px', fontSize: 11 }}
                  onClick={() => setRaiseVal(Math.min(maxRaise, Math.max(minRaise, state.pot)))}
                >
                  Pot
                </button>
                <button
                  className="secondary-btn"
                  style={{ padding: '5px 10px', fontSize: 11 }}
                  onClick={() => setRaiseVal(maxRaise)}
                >
                  All-in
                </button>
                <input
                  type="range"
                  min={minRaise}
                  max={Math.max(minRaise, maxRaise)}
                  step={state.smallBlind}
                  value={Math.min(Math.max(raiseVal, minRaise), Math.max(minRaise, maxRaise))}
                  onChange={(e) => setRaiseVal(Number(e.target.value))}
                  style={{ width: 120, accentColor: '#f5c542' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button className="danger-btn" disabled={!isHumanTurn} onClick={() => actHuman({ type: 'fold' })}>
                Úp (Fold)
              </button>
              {toCall === 0 ? (
                <button className="secondary-btn" disabled={!isHumanTurn} onClick={() => actHuman({ type: 'check' })}>
                  Xem (Check)
                </button>
              ) : (
                <button className="secondary-btn" disabled={!isHumanTurn} onClick={() => actHuman({ type: 'call' })}>
                  Theo ({Math.min(human.chips, toCall).toLocaleString()})
                </button>
              )}
              <button
                className="gold-btn"
                disabled={!isHumanTurn || human.chips <= toCall}
                onClick={() => actHuman({ type: 'raise', amount: raiseVal })}
              >
                Tố {Math.min(maxRaise, Math.max(minRaise, raiseVal)).toLocaleString()}
              </button>
            </div>
          </div>
        ) : (
          <button className="gold-btn" onClick={() => setState(null)}>
            ▶ Ván Mới
          </button>
        )}
      </div>
    </div>
  );
};
