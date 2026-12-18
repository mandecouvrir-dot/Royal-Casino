import React, { useEffect, useRef, useState } from 'react';
import {
  BAU_CUA_MASCOTS,
  BauCuaMascot,
  BauCuaResult,
  playBauCua,
  PlayMode,
  runWithWinBias,
} from '@casino/core';
import { BauCuaArt } from '../assets/CasinoAssets';
import { TurnTimerBadge } from './TurnTimerBadge';
import { sound } from '../utils/sound';

type BauCuaPhase = 'betting' | 'shaking' | 'opening' | 'result';

const VIRTUAL_PLAYERS = [
  'Daniel_NY',
  'WangLei_SH',
  'LiNa_Beijing',
  'Emma_London',
  'ZhangWei_HK',
  'MinhThư_VIP',
  'ChenXiao_TW',
  'Lucas_BR',
];

interface BauCuaBoardProps {
  mode: PlayMode;
  winRateBias: number;
  bets: Record<string, number>;
  result: BauCuaResult | null;
  onBet: (mascot: BauCuaMascot) => void;
  onClearBets: () => void;
  onWager: (amount: number, desc: string) => boolean;
  onSettle: (wagered: number, payout: number, gameName: string) => void;
  onResult: (res: BauCuaResult, betSnapshot: Record<string, number>) => void;
  onlineSendRound?: (gameId: 'bau-cua', bets: Record<string, number>, stake: number) => void;
  renderBetBadge: (zone: string) => React.ReactNode;
}

export const BauCuaBoard: React.FC<BauCuaBoardProps> = ({
  mode,
  winRateBias,
  bets,
  result,
  onBet,
  onClearBets,
  onWager,
  onSettle,
  onResult,
  onlineSendRound,
  renderBetBadge,
}) => {
  const [sessionNum, setSessionNum] = useState(508);
  const [phase, setPhase] = useState<BauCuaPhase>('betting');
  const [secLeft, setSecLeft] = useState(15);
  const [localRes, setLocalRes] = useState<BauCuaResult | null>(result);

  const [crowdStats, setCrowdStats] = useState<Record<BauCuaMascot, { count: number; total: number }>>({
    bau: { count: 2, total: 1500 },
    cua: { count: 3, total: 2200 },
    tom: { count: 2, total: 1400 },
    ca: { count: 1, total: 800 },
    ga: { count: 2, total: 1100 },
    nai: { count: 1, total: 600 },
  });
  const [latestCrowdFeed, setLatestCrowdFeed] = useState<string>(
    '🔥 WangLei_SH vừa đặt 1,000 Coin vào cửa CUA'
  );

  const betsRef = useRef(bets);
  betsRef.current = bets;
  const pendingRef = useRef<{ res: BauCuaResult; betSnapshot: Record<string, number> } | null>(null);

  useEffect(() => {
    if (result) setLocalRes(result);
  }, [result]);

  // Virtual international players betting during betting phase
  useEffect(() => {
    if (phase !== 'betting') return;
    const id = window.setInterval(() => {
      const player = VIRTUAL_PLAYERS[Math.floor(Math.random() * VIRTUAL_PLAYERS.length)];
      const m = BAU_CUA_MASCOTS[Math.floor(Math.random() * BAU_CUA_MASCOTS.length)];
      const amounts = [200, 500, 1000, 2000];
      const amt = amounts[Math.floor(Math.random() * amounts.length)];
      setCrowdStats((prev) => ({
        ...prev,
        [m.id]: {
          count: (prev[m.id]?.count ?? 0) + 1,
          total: (prev[m.id]?.total ?? 0) + amt,
        },
      }));
      setLatestCrowdFeed(`🔥 ${player} vừa đặt ${amt.toLocaleString()} Coin vào ${m.label.toUpperCase()}`);
    }, 900);
    return () => window.clearInterval(id);
  }, [phase, sessionNum]);

  useEffect(() => {
    if (phase !== 'betting' && phase !== 'result') return;
    const id = window.setInterval(() => setSecLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [phase, sessionNum]);

  const startShakeAndRoll = () => {
    if (phase !== 'betting') return;
    const currentBets = { ...betsRef.current };
    const totalStake = Object.values(currentBets).reduce((s, v) => s + v, 0);

    if (totalStake > 0) {
      if (mode === 'online' && onlineSendRound) {
        setPhase('shaking');
        sound.playChip();
        onlineSendRound('bau-cua', currentBets, totalStake);
        window.setTimeout(() => setPhase('opening'), 1350);
        window.setTimeout(() => {
          setPhase('result');
          setSecLeft(4);
        }, 2050);
        return;
      }

      if (!onWager(totalStake, 'Cược Bầu Cua')) {
        onClearBets();
        return;
      }
    }

    setPhase('shaking');
    sound.playChip();
    const computed = runWithWinBias(() => playBauCua(currentBets), winRateBias);
    pendingRef.current = { res: computed, betSnapshot: currentBets };

    window.setTimeout(() => {
      setLocalRes(computed);
      setPhase('opening');
      sound.playCard();
    }, 1350);

    window.setTimeout(() => {
      setPhase('result');
      setSecLeft(4);
      if (pendingRef.current) {
        const { res, betSnapshot } = pendingRef.current;
        const stake = Object.values(betSnapshot).reduce((s, v) => s + v, 0);
        if (stake > 0) {
          onSettle(stake, res.payout, 'Bầu Cua');
          onResult(res, betSnapshot);
        }
        pendingRef.current = null;
      }
    }, 2050);
  };

  useEffect(() => {
    if (secLeft > 0) return;
    if (phase === 'betting') {
      startShakeAndRoll();
    } else if (phase === 'result') {
      onClearBets();
      setSessionNum((n) => n + 1);
      setCrowdStats({
        bau: { count: 1 + Math.floor(Math.random() * 3), total: 800 + Math.floor(Math.random() * 1200) },
        cua: { count: 1 + Math.floor(Math.random() * 3), total: 800 + Math.floor(Math.random() * 1200) },
        tom: { count: 1 + Math.floor(Math.random() * 3), total: 600 + Math.floor(Math.random() * 1000) },
        ca: { count: 1 + Math.floor(Math.random() * 3), total: 600 + Math.floor(Math.random() * 1000) },
        ga: { count: 1 + Math.floor(Math.random() * 2), total: 500 + Math.floor(Math.random() * 900) },
        nai: { count: 1 + Math.floor(Math.random() * 2), total: 500 + Math.floor(Math.random() * 900) },
      });
      setPhase('betting');
      setSecLeft(15);
    }
  }, [secLeft, phase]);

  const dice = localRes?.dice ?? (['bau', 'cua', 'tom'] as BauCuaMascot[]);

  const hitCounts: Partial<Record<BauCuaMascot, number>> = {};
  if (localRes && phase === 'result') {
    for (const d of localRes.dice) {
      hitCounts[d] = (hitCounts[d] ?? 0) + 1;
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', width: '100%' }}>
      {/* Session Header & Timer */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div className="pill" style={{ borderColor: '#fde047', color: '#fde047', fontSize: 12.5 }}>
          🦀 Phiên Bầu Cua #{sessionNum} •{' '}
          {phase === 'betting'
            ? 'Đang mở cửa đặt cược'
            : phase === 'shaking'
            ? 'Đang lắc Bầu Cua...'
            : phase === 'opening'
            ? 'Đang mở bát...'
            : 'Kết quả phiên'}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {(phase === 'betting' || phase === 'result') && (
            <TurnTimerBadge
              secondsLeft={secLeft}
              maxSeconds={phase === 'betting' ? 15 : 4}
              label={phase === 'betting' ? 'Đặt cược' : 'Phiên mới'}
            />
          )}
        </div>
      </div>

      {/* Live Virtual Players Feed */}
      <div
        style={{
          width: '100%',
          padding: '8px 12px',
          borderRadius: 12,
          background: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(255,255,255,0.1)',
          fontSize: 12,
          color: '#fde047',
          fontWeight: 700,
        }}
      >
        {latestCrowdFeed}
      </div>

      {/* 3D Ceramic Bowl & Plate Stage */}
      <div
        style={{
          position: 'relative',
          width: 290,
          height: 158,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 274,
            height: 132,
            borderRadius: '50%',
            background: 'radial-gradient(ellipse at 50% 42%, #f8fafc 0%, #e2e8f0 64%, #94a3b8 100%)',
            border: '6px solid #d97706',
            outline: '2px solid rgba(253, 224, 71, 0.7)',
            boxShadow: 'inset 0 8px 20px rgba(15, 23, 42, 0.35), 0 18px 34px rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: '0 18px',
          }}
        >
          {dice.map((d, i) => (
            <div
              key={i}
              className={phase === 'result' ? 'pop-in' : ''}
              style={{
                width: 62,
                height: 62,
                borderRadius: 14,
                background: 'linear-gradient(145deg, #ffffff 0%, #f1f5f9 65%, #cbd5e1 100%)',
                border: '2px solid #f5c542',
                boxShadow:
                  '0 8px 16px rgba(15, 23, 42, 0.45), inset 0 2px 4px rgba(255, 255, 255, 0.95)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform:
                  i === 0 ? 'rotate(-7deg)' : i === 2 ? 'rotate(7deg)' : 'translateY(-4px)',
              }}
            >
              <BauCuaArt mascot={d} size={46} />
            </div>
          ))}
        </div>

        {phase !== 'result' && (
          <div
            className={
              phase === 'shaking'
                ? 'animate-shake'
                : phase === 'opening'
                ? 'bowl-lift-open'
                : ''
            }
            style={{
              position: 'absolute',
              inset: 0,
              margin: 'auto',
              width: 236,
              height: 138,
              borderRadius: '50% 50% 46% 46%',
              background:
                'radial-gradient(circle at 38% 30%, #fbbf24 0%, #b91c1c 45%, #450a0a 100%)',
              border: '4px solid #fde047',
              boxShadow: '0 20px 36px rgba(0, 0, 0, 0.85), inset 0 -10px 20px rgba(0,0,0,0.5)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              zIndex: 5,
            }}
          >
            <div
              style={{
                width: 34,
                height: 16,
                borderRadius: 999,
                background: 'linear-gradient(180deg, #fef08a, #d97706)',
                border: '1.5px solid #78350f',
                marginBottom: 4,
              }}
            />
            <span
              style={{
                color: '#fef08a',
                fontWeight: 900,
                fontSize: 14,
                letterSpacing: 1.2,
                textShadow: '0 2px 8px rgba(0,0,0,0.8)',
              }}
            >
              {phase === 'shaking'
                ? 'ĐANG LẮC BẦU CUA...'
                : phase === 'opening'
                ? 'MỞ BÁT!'
                : `ĐẶT CƯỢC (${secLeft}s)`}
            </span>
          </div>
        )}
      </div>

      {/* 6 Royal Bầu Cua Felt Doors */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, width: '100%' }}>
        {BAU_CUA_MASCOTS.map((m) => {
          const hits = hitCounts[m.id] ?? 0;
          const isWin = hits > 0;
          const isLostBet = phase === 'result' && !isWin && Boolean(bets[m.id]);
          const stat = crowdStats[m.id] ?? { count: 0, total: 0 };

          return (
            <button
              key={m.id}
              disabled={phase !== 'betting'}
              onClick={() => onBet(m.id)}
              className={`felt-zone ${isWin ? 'is-winner win-blink' : isLostBet ? 'lose-blink' : ''}`}
              style={{
                position: 'relative',
                borderRadius: 16,
                padding: '14px 10px 12px',
                background: isWin
                  ? 'linear-gradient(160deg, rgba(180, 83, 9, 0.45), rgba(15, 23, 42, 0.88))'
                  : 'linear-gradient(160deg, rgba(15, 23, 42, 0.72), rgba(6, 78, 59, 0.55))',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {isWin && (
                <span
                  className="pop-in"
                  style={{
                    position: 'absolute',
                    top: 7,
                    right: 8,
                    background: 'linear-gradient(135deg, #fde047, #f59e0b)',
                    color: '#0f172a',
                    fontSize: 10.5,
                    fontWeight: 900,
                    padding: '2px 7px',
                    borderRadius: 999,
                    boxShadow: '0 2px 10px rgba(245, 197, 66, 0.7)',
                  }}
                >
                  TRÚNG x{hits}
                </span>
              )}
              <BauCuaArt mascot={m.id} size={56} />
              <span style={{ fontWeight: 900, fontSize: 15, color: isWin ? '#fde047' : '#fff' }}>
                {m.label}
              </span>
              <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                👥 {stat.count} • {stat.total.toLocaleString()}
              </span>
              {renderBetBadge(m.id)}
            </button>
          );
        })}
      </div>
    </div>
  );
};
