import React, { useEffect, useState } from 'react';
import {
  canBeatTienLen,
  detectTienLenCombo,
  pickTienLenAIMove,
  playTienLenTurn,
  ROOM_TIERS,
  sortTienLenHand,
  startTienLen,
  TienLenCombo,
  TienLenState,
} from '@casino/core';
import { PlayingCard } from '../components/PlayingCard';
import { DealingStage } from '../components/DealingStage';
import { TienLenStage3D } from '../components/TienLenStage3D';
import { CharacterAction, Seat3DInfo } from '../components/CasinoWebGL3D';
import { SpecialEffect, SpecialEffectsOverlay } from '../components/SpecialEffectsOverlay';
import { TurnTimerBadge } from '../components/TurnTimerBadge';
import { sound } from '../utils/sound';
import { voice } from '../utils/voice';
import { GameTableProps } from './types';

const BOT_PROFILES: { gender: 'male' | 'female' }[] = [
  { gender: 'female' },
  { gender: 'male' },
  { gender: 'female' },
];

const COMBO_LABELS: Record<TienLenCombo['type'], string> = {
  single: 'Cóc / Lẻ',
  pair: 'Đôi',
  triple: 'Sám Cô',
  straight: 'Sảnh',
  'consec-pairs': 'Đôi Thông',
  'four-kind': 'Tứ Quý',
};

export const TienLenView: React.FC<GameTableProps> = ({
  balance,
  difficulty,
  tier,
  onWager,
  onSettle,
  onOutcome,
}) => {
  const stake = ROOM_TIERS[tier].baseStake;
  const [state, setState] = useState<TienLenState | null>(null);
  const [dealing, setDealing] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [specialFx, setSpecialFx] = useState<SpecialEffect | null>(null);
  const [calloutToast, setCalloutToast] = useState<string | null>(null);
  const [turnSec, setTurnSec] = useState(15);

  const triggerSpecial = (
    type: SpecialEffect['type'],
    title: string,
    subtitle: string
  ) => {
    const id = Date.now();
    setSpecialFx({ id, type, title, subtitle });
    const ms = type === 'dragon-phoenix' ? 2650 : 1950;
    setTimeout(() => setSpecialFx((curr) => (curr?.id === id ? null : curr)), ms);
  };

  const announcePlay = (
    playerName: string,
    playedCards: ReturnType<typeof detectTienLenCombo>,
    prevCombo: TienLenState['lastCombo']
  ) => {
    if (!playedCards) {
      const line = voice.speak('bo-luot');
      setCalloutToast(`${playerName}: "${line}"`);
      return;
    }

    const prevWasTwo = prevCombo && prevCombo.cards.some((c) => c.rank === 2);
    const isTwoPlay = playedCards.cards.some((c) => c.rank === 2);

    if (prevWasTwo && (playedCards.type === 'consec-pairs' || playedCards.type === 'four-kind')) {
      const line = voice.speak('chat-heo');
      setCalloutToast(`${playerName}: "${line}"`);
      triggerSpecial('chop-pig', 'CHẶT HEO!', `${playerName} chặt đẹp!`);
      return;
    }

    if (playedCards.type === 'consec-pairs' && playedCards.length >= 8) {
      const line = voice.speak('bon-doi-thong');
      setCalloutToast(`${playerName}: "${line}"`);
      triggerSpecial('bomb-combo', 'BỐN ĐÔI THÔNG!', `${playerName}: "${line}"`);
    } else if (playedCards.type === 'consec-pairs' && playedCards.length === 6) {
      const line = voice.speak('ba-doi-thong');
      setCalloutToast(`${playerName}: "${line}"`);
      triggerSpecial('bomb-combo', 'BA ĐÔI THÔNG!', `${playerName}: "${line}"`);
    } else if (playedCards.type === 'four-kind') {
      const line = voice.speak('tu-quy');
      setCalloutToast(`${playerName}: "${line}"`);
      triggerSpecial('bomb-combo', 'TỨ QUÝ!', `${playerName}: "${line}"`);
    } else if (playedCards.type === 'straight' && playedCards.length >= 6) {
      const line = voice.speak('rong-bay');
      setCalloutToast(`${playerName}: "${line}"`);
      triggerSpecial('dragon-phoenix', 'RỒNG BAY PHƯỢNG MÚA!', `${playerName} tung sảnh ${playedCards.length} lá!`);
    } else if (isTwoPlay && playedCards.type === 'pair') {
      const line = voice.speak('doi-heo');
      setCalloutToast(`${playerName}: "${line}"`);
    } else if (isTwoPlay && playedCards.type === 'single') {
      const line = voice.speak('heo');
      setCalloutToast(`${playerName}: "${line}"`);
    } else if (playedCards.type === 'straight' && playedCards.length >= 5) {
      const line = voice.speak('sanh-dai');
      setCalloutToast(`${playerName}: "${line}"`);
    }
  };

  const handleStart = () => {
    if (!onWager(stake, 'Cược Tiến Lên')) return;
    const st = startTienLen(stake, 4);
    setState(st);
    setDealing(true);
    setSelectedIds(new Set());
  };

  useEffect(() => {
    if (dealing || !state || state.phase !== 'playing') return;
    const curr = state.players[state.currentTurn];
    if (!curr.isAI) return;

    const timer = setTimeout(() => {
      const move = pickTienLenAIMove(state, difficulty);
      if (move) sound.playCard();
      announcePlay(curr.name, move ? detectTienLenCombo(move) : null, state.lastCombo);
      const next = playTienLenTurn(state, curr.id, move);
      setState(next);
      if (next.phase === 'settled') {
        onSettle(stake, next.payout, 'Tiến Lên');
        if (next.payout > 0) {
          sound.playWin();
          voice.speak('thang');
          triggerSpecial('dragon-phoenix', 'RỒNG BAY PHƯỢNG MÚA!', 'Bạn về Nhất ván Tiến Lên!');
          onOutcome('win', '🎉 VỀ NHẤT TIẾN LÊN!', `+${next.payout.toLocaleString()} Coin`);
        } else {
          sound.playLose();
          onOutcome('lose', 'THUA VÁN TIẾN LÊN', `-${stake.toLocaleString()} Coin`);
        }
      }
    }, 850);

    return () => clearTimeout(timer);
  }, [dealing, state, difficulty, stake]);

  const defaultSeats: Seat3DInfo[] = [
    { name: 'Minh Thư', gender: 'female', action: 'idle' },
    { name: 'Hoàng Nam', gender: 'male', action: 'idle' },
    { name: 'Bảo Châu', gender: 'female', action: 'idle' },
  ];

  const seats3D: Seat3DInfo[] = state
    ? state.players.slice(1).map((p, idx) => {
        const prof = BOT_PROFILES[idx % BOT_PROFILES.length];
        const isTurn = state.currentTurn === p.id && state.phase === 'playing';
        let action: CharacterAction = 'idle';
        if (state.phase === 'settled') {
          action = state.winnerId === p.id ? 'win_celebrate' : 'disappointed';
        } else if (isTurn) {
          action = 'determined';
        } else if (p.passed) {
          action = 'pass';
        } else if (state.lastPlayerId === p.id) {
          action = 'play_card';
        } else if (state.players[0].hand.length <= 3) {
          action = 'scared';
        }
        return { name: p.name, gender: prof.gender, active: isTurn, action };
      })
    : defaultSeats;

  const human = state?.players[0];
  const isHumanTurn = Boolean(state && state.phase === 'playing' && state.currentTurn === 0);

  useEffect(() => {
    if (!isHumanTurn || dealing) {
      setTurnSec(15);
      return;
    }
    const id = window.setInterval(() => {
      setTurnSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isHumanTurn, dealing, state?.currentTurn, state?.lastCombo]);

  useEffect(() => {
    if (!isHumanTurn || dealing || turnSec > 0 || !state) return;
    if (state.lastCombo) {
      handlePass();
    } else {
      const autoMove = pickTienLenAIMove(state, 'easy');
      if (autoMove && autoMove.length > 0) {
        sound.playCard();
        announcePlay('Bạn', detectTienLenCombo(autoMove), state.lastCombo);
        const next = playTienLenTurn(state, 0, autoMove);
        setSelectedIds(new Set());
        setState(next);
        if (next.phase === 'settled') {
          onSettle(stake, next.payout, 'Tiến Lên');
          if (next.payout > 0) {
            sound.playWin();
            voice.speak('thang');
            triggerSpecial('dragon-phoenix', 'RỒNG BAY PHƯỢNG MÚA!', 'Bạn về Nhất ván Tiến Lên!');
            onOutcome('win', '🎉 VỀ NHẤT TIẾN LÊN!', `+${next.payout.toLocaleString()} Coin`);
          } else {
            sound.playLose();
            onOutcome('lose', 'THUA VÁN TIẾN LÊN', `-${stake.toLocaleString()} Coin`);
          }
        }
      }
    }
  }, [turnSec, isHumanTurn, dealing]);
  const selectedCards = human ? human.hand.filter((c) => selectedIds.has(c.id)) : [];
  const candidateCombo = detectTienLenCombo(selectedCards);
  const canPlaySelected =
    Boolean(state && isHumanTurn && candidateCombo !== null && canBeatTienLen(candidateCombo, state.lastCombo));

  const toggleCard = (id: string) => {
    if (!isHumanTurn) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handlePlay = () => {
    if (!state || !canPlaySelected) return;
    sound.playCard();
    announcePlay('Bạn', candidateCombo, state.lastCombo);
    const next = playTienLenTurn(state, 0, selectedCards);
    setSelectedIds(new Set());
    setState(next);
    if (next.phase === 'settled') {
      onSettle(stake, next.payout, 'Tiến Lên');
      if (next.payout > 0) {
        sound.playWin();
        voice.speak('thang');
        triggerSpecial('dragon-phoenix', 'RỒNG BAY PHƯỢNG MÚA!', 'Bạn về Nhất ván Tiến Lên!');
        onOutcome('win', '🎉 VỀ NHẤT TIẾN LÊN!', `+${next.payout.toLocaleString()} Coin`);
      } else {
        sound.playLose();
        onOutcome('lose', 'THUA VÁN TIẾN LÊN', `-${stake.toLocaleString()} Coin`);
      }
    }
  };

  const handlePass = () => {
    if (!state || !isHumanTurn || !state.lastCombo) return;
    announcePlay('Bạn', null, state.lastCombo);
    const next = playTienLenTurn(state, 0, null);
    setSelectedIds(new Set());
    setState(next);
  };

  const handleHint = () => {
    if (!state || !isHumanTurn) return;
    const move = pickTienLenAIMove(state, 'medium');
    if (move && move.length > 0) {
      setSelectedIds(new Set(move.map((c) => c.id)));
    }
  };

  const renderSeatHUD = (
    p: TienLenState['players'][number],
    idx: number,
    posStyle: React.CSSProperties
  ) => {
    const isTurn = state?.currentTurn === p.id && state?.phase === 'playing';
    const gender = BOT_PROFILES[idx % BOT_PROFILES.length].gender;
    return (
      <div
        key={p.id}
        style={{
          position: 'absolute',
          zIndex: 4,
          background: 'rgba(10, 12, 18, 0.84)',
          backdropFilter: 'blur(8px)',
          border: isTurn ? '2px solid #f5c542' : '1px solid rgba(255,255,255,0.18)',
          borderRadius: 14,
          padding: '7px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          boxShadow: isTurn ? '0 0 20px rgba(245,197,66,0.5)' : '0 8px 20px rgba(0,0,0,0.6)',
          ...posStyle,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 11, color: gender === 'female' ? '#f9a8d4' : '#93c5fd' }}>
              {gender === 'female' ? '♀' : '♂'}
            </span>
            <span style={{ fontWeight: 800, fontSize: 13, color: '#fff' }}>{p.name}</span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: p.passed ? '#f87171' : '#fde047' }}>
            {p.passed ? 'Bỏ lượt' : isTurn ? 'Đang suy nghĩ...' : `${p.hand.length} lá bài`}
          </div>
        </div>
        <div
          style={{
            width: 28,
            height: 38,
            borderRadius: 5,
            background: 'linear-gradient(135deg, #7f1d1d, #3b0712)',
            border: '1.5px solid #f5c542',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            fontWeight: 900,
            color: '#fde047',
          }}
        >
          {p.hand.length}
        </div>
      </div>
    );
  };

  const sortedHand = human ? sortTienLenHand(human.hand) : [];

  return (
    <div
      style={{
        position: 'relative',
        minHeight: 620,
        borderRadius: 24,
        overflow: 'hidden',
        border: '1.5px solid rgba(245, 197, 66, 0.45)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
        background: '#100805',
      }}
    >
      {/* FULL-BLEED UNIFIED 3D VIP SALON & RIGGED 3D OPPONENTS */}
      <TienLenStage3D seats={seats3D} />

      {/* FOREGROUND HUD OVERLAY */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          minHeight: 620,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 18,
          pointerEvents: 'none',
        }}
      >
        {/* Top Info Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pointerEvents: 'auto' }}>
          <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047', background: 'rgba(10,12,18,0.85)' }}>
            🃏 Tiến Lên Miền Nam 3D • Cược {stake.toLocaleString()} Coin
          </div>
          {state && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div className="pill" style={{ background: 'rgba(10,12,18,0.85)', color: '#e2e8f0' }}>
                {state.message}
              </div>
              {calloutToast && (
                <div className="pill pop-in" style={{ background: 'rgba(245, 197, 66, 0.92)', color: '#1c1917', borderColor: '#fde047' }}>
                  🗣️ {calloutToast}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Opponent HUDs positioned cleanly around the 3D scene */}
        {state && !dealing && (
          <>
            {renderSeatHUD(state.players[1], 0, { top: 64, left: 18 })}
            {renderSeatHUD(state.players[2], 1, { top: 56, left: '50%', transform: 'translateX(-50%)' })}
            {renderSeatHUD(state.players[3], 2, { top: 64, right: 18 })}
          </>
        )}

        {/* Center Stage: Start Prompt, Dealing Animation, or Played Cards */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'auto',
            paddingTop: 60,
          }}
        >
          {!state ? (
            <div
              className="pop-in"
              style={{
                background: 'rgba(10, 14, 22, 0.88)',
                backdropFilter: 'blur(10px)',
                border: '1.5px solid rgba(245, 197, 66, 0.5)',
                borderRadius: 22,
                padding: '26px 36px',
                textAlign: 'center',
                boxShadow: '0 20px 50px rgba(0,0,0,0.75)',
              }}
            >
              <h3 style={{ margin: '0 0 8px', color: '#fde047', fontSize: 22, fontWeight: 900 }}>
                Tiến Lên Miền Nam 3D
              </h3>
              <p style={{ color: '#cbd5e1', margin: '0 0 18px', fontSize: 13.5 }}>
                Mức cược: <strong>{stake.toLocaleString()} Coin</strong> • Độ khó: <strong>{difficulty.toUpperCase()}</strong>
              </p>
              <button className="gold-btn" disabled={balance < stake} onClick={handleStart}>
                ▶ Bắt Đầu Ván Mới
              </button>
            </div>
          ) : dealing ? (
            <DealingStage
              seatCount={4}
              cardsPerSeat={13}
              onComplete={() => {
                setDealing(false);
                if (state.phase === 'settled') {
                  onSettle(stake, state.payout, 'Tiến Lên');
                  if (state.payout > 0) {
                    sound.playWin();
                    voice.speak('rong-bay');
                    triggerSpecial('dragon-phoenix', 'RỒNG BAY PHƯỢNG MÚA!', 'Tới Trắng ngay từ khi chia bài!');
                    onOutcome('win', '🎉 TỚI TRẮNG!', `+${state.payout.toLocaleString()} Coin`);
                  } else {
                    sound.playLose();
                    onOutcome('lose', 'ĐỐI THỦ TỚI TRẮNG!', `-${stake.toLocaleString()} Coin`);
                  }
                }
              }}
            />
          ) : (
            state.lastCombo && (
              <div
                key={state.lastCombo.cards.map((c) => c.id).join('-')}
                className="card-slam-in"
                style={{
                  display: 'flex',
                  gap: 6,
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  padding: '12px 18px',
                  borderRadius: 16,
                  background: 'rgba(0, 0, 0, 0.25)',
                  border: '1px solid rgba(245, 197, 66, 0.28)',
                }}
              >
                {state.lastCombo.cards.map((c) => (
                  <PlayingCard key={c.id} card={c} size="md" />
                ))}
              </div>
            )
          )}
        </div>

        {/* Bottom Player 13-Card Luxury Fan + Action Dock */}
        {state && !dealing && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              pointerEvents: 'auto',
              background: 'linear-gradient(180deg, transparent 0%, rgba(7, 9, 14, 0.88) 45%)',
              padding: '10px 14px 4px',
              borderRadius: 18,
            }}
          >
            {isHumanTurn && <TurnTimerBadge secondsLeft={turnSec} maxSeconds={15} />}
            {selectedCards.length > 0 && (
              <div
                className="pill"
                style={{
                  borderColor: canPlaySelected ? '#22c55e' : '#ef4444',
                  color: canPlaySelected ? '#4ade80' : '#fca5a5',
                }}
              >
                {candidateCombo
                  ? `${COMBO_LABELS[candidateCombo.type]} (${selectedCards.length} lá) ${
                      canPlaySelected ? '✓ Hợp lệ' : '✕ Chưa đủ lớn'
                    }`
                  : '✕ Bộ bài chưa hợp lệ'}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 16px 2px' }}>
              {sortedHand.map((c, idx) => {
                const mid = (sortedHand.length - 1) / 2;
                return (
                  <PlayingCard
                    key={c.id}
                    card={c}
                    angleDeg={(idx - mid) * 2.4}
                    overlapPx={idx === 0 ? 0 : 18}
                    selected={selectedIds.has(c.id)}
                    onClick={() => toggleCard(c.id)}
                  />
                );
              })}
            </div>

            {state.phase === 'playing' ? (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button className="gold-btn" disabled={!canPlaySelected} onClick={handlePlay}>
                  Đánh Bài ({selectedCards.length})
                </button>
                <button
                  className="secondary-btn"
                  disabled={!isHumanTurn || !state.lastCombo}
                  onClick={handlePass}
                >
                  Bỏ Lượt
                </button>
                <button className="secondary-btn" disabled={!isHumanTurn} onClick={handleHint}>
                  💡 Gợi Ý
                </button>
                <button className="secondary-btn" onClick={() => setSelectedIds(new Set())}>
                  Bỏ Chọn
                </button>
              </div>
            ) : (
              <button className="gold-btn" disabled={balance < stake} onClick={handleStart}>
                ▶ Chơi Ván Mới ({stake.toLocaleString()} Coin)
              </button>
            )}
          </div>
        )}
      </div>
      <SpecialEffectsOverlay effect={specialFx} />
    </div>
  );
};
