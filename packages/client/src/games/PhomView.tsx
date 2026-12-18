import React, { useEffect, useState } from 'react';
import {
  canEatForPhom,
  extractPhomMelds,
  phomDiscard,
  phomDraw,
  phomEat,
  PhomState,
  ROOM_TIERS,
  runPhomAIStep,
  startPhom,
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

const PHOM_BOTS: { gender: BotGender; hair: string; shirt: string }[] = [
  { gender: 'male', hair: '#1e293b', shirt: '#0369a1' },
  { gender: 'female', hair: '#7c2d12', shirt: '#be185d' },
  { gender: 'male', hair: '#3f3f46', shirt: '#4338ca' },
];

export const PhomView: React.FC<GameTableProps> = ({
  balance,
  difficulty,
  tier,
  onWager,
  onSettle,
  onOutcome,
}) => {
  const stake = ROOM_TIERS[tier].baseStake;
  const [state, setState] = useState<PhomState | null>(null);
  const [dealing, setDealing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [show3D, setShow3D] = useState(false);
  const [specialFx, setSpecialFx] = useState<SpecialEffect | null>(null);
  const [turnSec, setTurnSec] = useState(15);

  const triggerWinFx = (title: string, subtitle: string) => {
    const id = Date.now();
    setSpecialFx({ id, type: 'dragon-phoenix', title, subtitle });
    setTimeout(() => setSpecialFx((curr) => (curr?.id === id ? null : curr)), 2650);
  };

  const handleStart = () => {
    if (!onWager(stake, 'Cược Phỏm')) return;
    setState(startPhom(stake, 4));
    setDealing(true);
    setSelectedId(null);
  };

  useEffect(() => {
    if (dealing || !state || state.phase !== 'playing') return;
    const curr = state.players[state.currentTurn];
    if (!curr.isAI) return;

    const timer = setTimeout(() => {
      sound.playCard();
      const next = runPhomAIStep(state, difficulty);
      setState(next);
      if (next.phase === 'settled') {
        onSettle(stake, next.payout, 'Phỏm');
        if (next.payout > 0) {
          sound.playWin();
          voice.speak('thang');
          triggerWinFx('THẮNG PHỎM!', `Bạn thắng +${next.payout.toLocaleString()} Coin!`);
          onOutcome('win', '🎉 THẮNG PHỎM!', `+${next.payout.toLocaleString()} Coin`);
        } else {
          sound.playLose();
          onOutcome('lose', 'THUA VÁN PHỎM', `-${stake.toLocaleString()} Coin`);
        }
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [dealing, state, difficulty, stake]);

  const human = state?.players[0];
  const isHumanTurn = Boolean(state && state.phase === 'playing' && state.currentTurn === 0);
  const humanMelds = human ? extractPhomMelds(human.hand) : { melds: [], score: 0 };
  const meldCardIds = new Set(humanMelds.melds.flat().map((c) => c.id));

  useEffect(() => {
    if (!isHumanTurn || dealing) {
      setTurnSec(15);
      return;
    }
    const id = window.setInterval(() => setTurnSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [isHumanTurn, dealing, state?.subStep, state?.currentTurn]);

  useEffect(() => {
    if (!state || !human || !isHumanTurn || dealing || turnSec > 0) return;
    if (state.subStep === 'draw') {
      sound.playCard();
      setState(phomDraw(state));
    } else if (state.subStep === 'discard' && human.hand.length > 0) {
      const nonMeld = human.hand.find((c) => !meldCardIds.has(c.id)) ?? human.hand[0];
      sound.playCard();
      const next = phomDiscard(state, nonMeld.id);
      setSelectedId(null);
      setState(next);
      if (next.phase === 'settled') {
        onSettle(stake, next.payout, 'Phỏm');
        if (next.payout > 0) {
          sound.playWin();
          voice.speak('thang');
          triggerWinFx('THẮNG PHỎM!', `Bạn thắng +${next.payout.toLocaleString()} Coin!`);
          onOutcome('win', '🎉 THẮNG PHỎM!', `+${next.payout.toLocaleString()} Coin`);
        } else {
          sound.playLose();
          onOutcome('lose', 'THUA VÁN PHỎM', `-${stake.toLocaleString()} Coin`);
        }
      }
    }
  }, [turnSec, isHumanTurn, dealing]);

  if (!state || !human) {
    return (
      <div className="club-poker-stage">
        <div className="club-poker-table" style={{ gridTemplateRows: '1fr', justifyItems: 'center', textAlign: 'center' }}>
          <div style={{ zIndex: 2 }}>
            <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047', marginBottom: 12 }}>
              🀄 PHỎM / TÁ LẢ HOÀNG GIA
            </div>
            <h3 style={{ margin: '0 0 8px', color: '#fff', fontSize: 26, fontWeight: 900 }}>
              Royal Casino — Phỏm VIP 4 Người
            </h3>
            <p style={{ color: '#cbd5e1', marginBottom: 22, fontSize: 14 }}>
              Mức cược bàn: <strong style={{ color: '#fde047' }}>{stake.toLocaleString()} Coin</strong> • Độ khó:{' '}
              <strong>{difficulty.toUpperCase()}</strong>
            </p>
            <button className="gold-btn" disabled={balance < stake} onClick={handleStart}>
              ▶ Chia Bài Phỏm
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
          <DealingStage seatCount={4} cardsPerSeat={9} onComplete={() => setDealing(false)} />
        </div>
      </div>
    );
  }

  const canEat =
    isHumanTurn &&
    state.subStep === 'draw' &&
    state.lastDiscard !== null &&
    canEatForPhom(human!.hand, state.lastDiscard.card);

  const handleDiscard = () => {
    if (!isHumanTurn || state.subStep !== 'discard' || !selectedId) return;
    sound.playCard();
    const next = phomDiscard(state, selectedId);
    setSelectedId(null);
    setState(next);
    if (next.phase === 'settled') {
      onSettle(stake, next.payout, 'Phỏm');
      if (next.payout > 0) {
        sound.playWin();
        voice.speak('thang');
        triggerWinFx('THẮNG PHỎM!', `Bạn thắng +${next.payout.toLocaleString()} Coin!`);
        onOutcome('win', '🎉 THẮNG PHỎM!', `+${next.payout.toLocaleString()} Coin`);
      } else {
        sound.playLose();
        onOutcome('lose', 'THUA VÁN PHỎM', `-${stake.toLocaleString()} Coin`);
      }
    }
  };

  const seats3D: Seat3DInfo[] = state.players.slice(1).map((p, idx) => {
    const prof = PHOM_BOTS[idx % PHOM_BOTS.length];
    const isTurn = state.currentTurn === p.id && state.phase === 'playing';
    let action: CharacterAction = 'idle';
    if (state.phase === 'settled') {
      action = state.winnerId === p.id ? 'win_celebrate' : 'disappointed';
    } else if (isTurn) {
      action = 'determined';
    } else if (state.lastDiscard?.fromPlayerId === p.id) {
      action = 'play_card';
    } else if (state.round >= 4) {
      action = 'scared';
    }
    return { name: p.name, gender: prof.gender, active: isTurn, action };
  });

  const renderOpponentPod = (p: PhomState['players'][number], idx: number) => {
    const prof = PHOM_BOTS[idx % PHOM_BOTS.length];
    const isTurn = state.currentTurn === p.id && state.phase === 'playing';
    let mood: BotMood = 'idle';
    let bubble: string | undefined;
    if (state.phase === 'settled') {
      mood = state.winnerId === p.id ? 'happy' : 'angry';
      bubble = state.winnerId === p.id ? 'Thắng!' : p.isMom ? 'Móm rồi' : `${p.score}đ`;
    } else if (isTurn) {
      mood = 'thinking';
      bubble = 'Đang tính...';
    }

    return (
      <div
        key={p.id}
        className={`club-seat-pod ${isTurn ? 'is-active' : ''}`}
        style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 6, minWidth: 165 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 }}>
          <BotAvatar
            name={p.name}
            gender={prof.gender}
            mood={mood}
            active={isTurn}
            bubble={bubble}
            hairColor={prof.hair}
            shirtColor={prof.shirt}
          />
          <span className="pill" style={{ fontSize: 10.5, padding: '2px 8px' }}>
            Rác {p.discards.length}
          </span>
        </div>
        {p.discards.length > 0 && (
          <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', maxWidth: 210 }}>
            {p.discards.map((c) => (
              <PlayingCard key={c.id} card={c} size="sm" />
            ))}
          </div>
        )}
      </div>
    );
  };

  const oppLeft = state.players[1];
  const oppTop = state.players[2];
  const oppRight = state.players[3];

  return (
    <div className="club-poker-stage">
      <SpecialEffectsOverlay effect={specialFx} />

      {/* Top Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div className="pill" style={{ borderColor: 'rgba(245,197,66,0.45)', color: '#fde047' }}>
          🀄 Phỏm VIP • Vòng {state.round}/4 • Cược {stake.toLocaleString()} Coin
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

      {/* UNIFIED 4-SEAT OVAL PHỎM TABLE */}
      <div className="club-poker-table">
        {/* TOP SEAT */}
        <div style={{ display: 'flex', justifyContent: 'center', zIndex: 3 }}>
          {oppTop && renderOpponentPod(oppTop, 1)}
        </div>

        {/* MIDDLE ROW: LEFT SEAT + CENTER NỌC/DISCARD + RIGHT SEAT */}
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

          <div
            style={{
              flex: 1,
              minWidth: 220,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              padding: '14px 16px',
              borderRadius: 18,
              background: 'rgba(0, 0, 0, 0.28)',
              border: '1px solid rgba(245, 197, 66, 0.28)',
            }}
          >
            <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047', fontSize: 12 }}>
              {state.message}
            </div>
            <div style={{ display: 'flex', gap: 22, alignItems: 'center' }}>
              <div style={{ textAlign: 'center' }}>
                <PlayingCard faceDown size="md" />
                <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4, fontWeight: 700 }}>
                  Nọc ({state.deck.length})
                </div>
              </div>
              {state.lastDiscard && (
                <div style={{ textAlign: 'center' }}>
                  <PlayingCard card={state.lastDiscard.card} highlight={canEat} size="md" />
                  <div style={{ fontSize: 11, color: canEat ? '#4ade80' : '#fde047', marginTop: 4, fontWeight: 700 }}>
                    {canEat ? 'Ăn được!' : 'Bài vừa đánh'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {oppRight && renderOpponentPod(oppRight, 2)}
        </div>

        {/* BOTTOM HUMAN HAND & ACTIONS */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, zIndex: 3 }}>
          {isHumanTurn && (
            <TurnTimerBadge
              secondsLeft={turnSec}
              maxSeconds={15}
              label={state.subStep === 'draw' ? 'Bốc / Ăn bài' : 'Đánh bài'}
            />
          )}
          <div className="pill" style={{ borderColor: 'rgba(134,239,172,0.4)', color: '#86efac', fontSize: 12 }}>
            Phỏm hiện có: <strong>{humanMelds.melds.length}</strong> • Điểm rác: <strong>{humanMelds.score}</strong> (Viền xanh = Phỏm)
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 16px 4px', flexWrap: 'wrap' }}>
            {human.hand.map((c, idx) => {
              const mid = (human.hand.length - 1) / 2;
              return (
                <PlayingCard
                  key={c.id}
                  card={c}
                  angleDeg={(idx - mid) * 2.5}
                  overlapPx={idx === 0 ? 0 : 14}
                  highlight={meldCardIds.has(c.id)}
                  selected={selectedId === c.id}
                  onClick={() => isHumanTurn && state.subStep === 'discard' && setSelectedId(c.id)}
                />
              );
            })}
          </div>

          {state.phase === 'playing' ? (
            <div style={{ display: 'flex', gap: 10 }}>
              {state.subStep === 'draw' && isHumanTurn && (
                <>
                  <button
                    className="gold-btn"
                    onClick={() => {
                      sound.playCard();
                      setState(phomDraw(state));
                    }}
                  >
                    Bốc Nọc
                  </button>
                  <button
                    className="secondary-btn"
                    disabled={!canEat}
                    onClick={() => {
                      sound.playCard();
                      setState(phomEat(state));
                    }}
                  >
                    Ăn Bài
                  </button>
                </>
              )}
              {state.subStep === 'discard' && isHumanTurn && (
                <button className="gold-btn" disabled={!selectedId} onClick={handleDiscard}>
                  Đánh Lá Đã Chọn
                </button>
              )}
            </div>
          ) : (
            <button className="gold-btn" disabled={balance < stake} onClick={handleStart}>
              Chơi Ván Mới ({stake.toLocaleString()} Coin)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
