import React, { useEffect, useRef, useState } from 'react';
import { playXocDia, PlayMode, runWithWinBias, XocDiaResult } from '@casino/core';
import { TurnTimerBadge } from './TurnTimerBadge';
import { sound } from '../utils/sound';

type XocDiaPhase = 'betting' | 'shaking' | 'opening' | 'result';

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

const ZONES = [
  { id: 'chan', label: 'CHẴN (1:1)', sub: '0, 2, 4 Đỏ' },
  { id: 'le', label: 'LẺ (1:1)', sub: '1, 3 Đỏ' },
  { id: '4-do', label: '4 ĐỎ (1:12)', sub: 'Tứ tử Đỏ' },
  { id: '4-trang', label: '4 TRẮNG (1:12)', sub: 'Tứ tử Trắng' },
  { id: '3-do', label: '3 ĐỎ 1 TRẮNG (1:3)', sub: 'Lẻ 3 Đỏ' },
  { id: '3-trang', label: '3 TRẮNG 1 ĐỎ (1:3)', sub: 'Lẻ 3 Trắng' },
];

interface XocDiaBoardProps {
  mode: PlayMode;
  winRateBias: number;
  bets: Record<string, number>;
  result: XocDiaResult | null;
  onAddBet: (zone: string) => void;
  onClearBets: () => void;
  onWager: (amount: number, desc: string) => boolean;
  onSettle: (wagered: number, payout: number, gameName: string) => void;
  onResult: (res: XocDiaResult, betSnapshot: Record<string, number>) => void;
  onlineSendRound?: (gameId: 'xoc-dia', bets: Record<string, number>, stake: number) => void;
  renderBetBadge: (zone: string) => React.ReactNode;
}

export const XocDiaBoard: React.FC<XocDiaBoardProps> = ({
  mode,
  winRateBias,
  bets,
  result,
  onAddBet,
  onClearBets,
  onWager,
  onSettle,
  onResult,
  onlineSendRound,
  renderBetBadge,
}) => {
  const [sessionNum, setSessionNum] = useState(816);
  const [phase, setPhase] = useState<XocDiaPhase>('betting');
  const [secLeft, setSecLeft] = useState(15);
  const [localRes, setLocalRes] = useState<XocDiaResult | null>(result);

  const [crowdStats, setCrowdStats] = useState<Record<string, { count: number; total: number }>>({
    chan: { count: 6, total: 9200 },
    le: { count: 5, total: 8400 },
    '4-do': { count: 2, total: 1500 },
    '4-trang': { count: 1, total: 1000 },
    '3-do': { count: 2, total: 1600 },
    '3-trang': { count: 2, total: 1400 },
  });
  const [latestCrowdFeed, setLatestCrowdFeed] = useState<string>(
    '🔥 ZhangWei_HK vừa đặt 2,000 Coin vào CHẴN'
  );

  const betsRef = useRef(bets);
  betsRef.current = bets;
  const pendingRef = useRef<{ res: XocDiaResult; betSnapshot: Record<string, number> } | null>(null);

  useEffect(() => {
    if (result) setLocalRes(result);
  }, [result]);

  useEffect(() => {
    if (phase !== 'betting') return;
    const id = window.setInterval(() => {
      const player = VIRTUAL_PLAYERS[Math.floor(Math.random() * VIRTUAL_PLAYERS.length)];
      const pool = ['chan', 'chan', 'le', 'le', '3-do', '3-trang', '4-do', '4-trang'];
      const zone = pool[Math.floor(Math.random() * pool.length)];
      const amounts = [200, 500, 1000, 2000, 5000];
      const amt = amounts[Math.floor(Math.random() * amounts.length)];
      const label = ZONES.find((z) => z.id === zone)?.label.split(' ')[0] ?? zone.toUpperCase();
      setCrowdStats((prev) => ({
        ...prev,
        [zone]: {
          count: (prev[zone]?.count ?? 0) + 1,
          total: (prev[zone]?.total ?? 0) + amt,
        },
      }));
      setLatestCrowdFeed(`🔥 ${player} vừa đặt ${amt.toLocaleString()} Coin vào ${label}`);
    }, 850);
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
        onlineSendRound('xoc-dia', currentBets, totalStake);
        window.setTimeout(() => setPhase('opening'), 1350);
        window.setTimeout(() => {
          setPhase('result');
          setSecLeft(4);
        }, 2050);
        return;
      }

      if (!onWager(totalStake, 'Cược Xóc Đĩa')) {
        onClearBets();
        return;
      }
    }

    setPhase('shaking');
    sound.playChip();
    const computed = runWithWinBias(() => playXocDia(currentBets), winRateBias);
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
          onSettle(stake, res.payout, 'Xóc Đĩa');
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
        chan: { count: 3 + Math.floor(Math.random() * 5), total: 4000 + Math.floor(Math.random() * 6000) },
        le: { count: 3 + Math.floor(Math.random() * 5), total: 4000 + Math.floor(Math.random() * 6000) },
        '4-do': { count: 1, total: 800 },
        '4-trang': { count: 1, total: 600 },
        '3-do': { count: 2, total: 1200 },
        '3-trang': { count: 2, total: 1100 },
      });
      setPhase('betting');
      setSecLeft(15);
    }
  }, [secLeft, phase]);

  const coins = localRes?.coins ?? (['red', 'white', 'red', 'white'] as ('red' | 'white')[]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', width: '100%' }}>
      {/* Fixed Session Header & Countdown (No Skip) */}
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
          🥣 Phiên Xóc Đĩa #{sessionNum} •{' '}
          {phase === 'betting'
            ? 'Đang mở cửa đặt cược'
            : phase === 'shaking'
            ? 'Đóng bát & Đang xóc...'
            : phase === 'opening'
            ? 'Đang mở bát...'
            : localRes
            ? `${localRes.isEven ? 'CHẴN' : 'LẺ'} (${localRes.redCount} Đỏ)`
            : 'Kết quả'}
        </div>

        {(phase === 'betting' || phase === 'result') && (
          <TurnTimerBadge
            secondsLeft={secLeft}
            maxSeconds={phase === 'betting' ? 15 : 4}
            label={phase === 'betting' ? 'Đặt cược' : 'Phiên mới'}
          />
        )}
      </div>

      {/* Live Crowd Feed */}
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

      {/* 3D Ceramic Bowl & 4 Coins */}
      <div
        style={{
          position: 'relative',
          width: 280,
          height: 156,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 254,
            height: 128,
            borderRadius: '50%',
            background: 'radial-gradient(ellipse at 50% 42%, #f8fafc 0%, #e2e8f0 64%, #94a3b8 100%)',
            border: '6px solid #d97706',
            outline: '2px solid rgba(253, 224, 71, 0.75)',
            boxShadow: 'inset 0 8px 20px rgba(15, 23, 42, 0.35), 0 18px 34px rgba(0, 0, 0, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          {coins.map((c, i) => (
            <div
              key={i}
              className={phase === 'result' ? 'pop-in' : ''}
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background:
                  c === 'red'
                    ? 'radial-gradient(circle at 35% 30%, #f87171, #dc2626 70%, #7f1d1d)'
                    : 'radial-gradient(circle at 35% 30%, #ffffff, #e2e8f0 70%, #94a3b8)',
                border: '2.5px solid #334155',
                boxShadow: '0 4px 10px rgba(0,0,0,0.45)',
              }}
            />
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
              width: 222,
              height: 132,
              borderRadius: '50% 50% 46% 46%',
              background:
                'radial-gradient(circle at 38% 28%, #fbbf24 0%, #991b1b 48%, #450a0a 100%)',
              border: '4px solid #fde047',
              boxShadow: '0 20px 36px rgba(0,0,0,0.85), inset 0 -10px 20px rgba(0,0,0,0.5)',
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
                width: 32,
                height: 14,
                borderRadius: 999,
                background: 'linear-gradient(180deg, #fef08a, #d97706)',
                border: '1.5px solid #78350f',
                marginBottom: 4,
              }}
            />
            <span style={{ color: '#fef08a', fontWeight: 900, fontSize: 13.5, letterSpacing: 1 }}>
              {phase === 'shaking'
                ? 'ĐANG XÓC ĐĨA...'
                : phase === 'opening'
                ? 'MỞ BÁT!'
                : `ĐẶT CƯỢC (${secLeft}s)`}
            </span>
          </div>
        )}
      </div>

      {/* 6 Betting Doors with Win/Lose Blink */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, width: '100%' }}>
        {ZONES.map((z) => {
          const isWin =
            phase === 'result' && Boolean(localRes?.winningZones.includes(z.id as never));
          const isLostBet = phase === 'result' && !isWin && Boolean(bets[z.id]);
          const stat = crowdStats[z.id] ?? { count: 0, total: 0 };

          return (
            <button
              key={z.id}
              disabled={phase !== 'betting'}
              onClick={() => onAddBet(z.id)}
              className={`felt-zone ${isWin ? 'is-winner win-blink' : isLostBet ? 'lose-blink' : ''}`}
              style={{
                borderRadius: 12,
                padding: '12px 10px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <span style={{ fontWeight: 800, fontSize: 14 }}>{z.label}</span>
              <span style={{ fontSize: 11, color: '#94a3b8' }}>{z.sub}</span>
              <span style={{ fontSize: 10.5, color: '#cbd5e1' }}>
                👥 {stat.count} • {stat.total.toLocaleString()}
              </span>
              {renderBetBadge(z.id)}
            </button>
          );
        })}
      </div>
    </div>
  );
};
