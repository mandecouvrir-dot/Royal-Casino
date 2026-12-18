import React, { useEffect, useRef, useState } from 'react';
import { playTaiXiu, PlayMode, runWithWinBias, TaiXiuResult } from '@casino/core';
import { Dice3D } from './Dice3D';
import { TurnTimerBadge } from './TurnTimerBadge';
import { sound } from '../utils/sound';

type TaiXiuPhase = 'betting' | 'shaking' | 'opening' | 'result';

interface SessionHistoryItem {
  sessionId: number;
  dice: [number, number, number];
  sum: number;
  outcome: 'tai' | 'xiu' | 'bao';
}

const VIRTUAL_PLAYERS = [
  'Daniel_NY',
  'WangLei_SH',
  'LiNa_Beijing',
  'Emma_London',
  'ZhangWei_HK',
  'MinhThư_VIP',
  'ChenXiao_TW',
  'Lucas_BR',
  'Alex_Moscow',
  'Jason_Vegas',
];

const INITIAL_TX_HISTORY: SessionHistoryItem[] = Array.from({ length: 16 }, (_, idx) => {
  const sid = 1026 + idx;
  const d1 = ((sid * 3) % 6) + 1;
  const d2 = ((sid * 5 + 2) % 6) + 1;
  const d3 = ((sid * 7 + 4) % 6) + 1;
  const sum = d1 + d2 + d3;
  const outcome: 'tai' | 'xiu' | 'bao' = d1 === d2 && d2 === d3 ? 'bao' : sum >= 11 ? 'tai' : 'xiu';
  return { sessionId: sid, dice: [d1, d2, d3] as [number, number, number], sum, outcome };
}).reverse();

const SUM_ODDS: Record<number, string> = {
  4: '1:50',
  5: '1:18',
  6: '1:14',
  7: '1:12',
  8: '1:8',
  9: '1:6',
  10: '1:6',
  11: '1:6',
  12: '1:6',
  13: '1:8',
  14: '1:12',
  15: '1:14',
  16: '1:18',
  17: '1:50',
};

interface TaiXiuBoardProps {
  mode: PlayMode;
  winRateBias: number;
  bets: Record<string, number>;
  result: TaiXiuResult | null;
  onAddBet: (zone: string) => void;
  onClearBets: () => void;
  onWager: (amount: number, desc: string) => boolean;
  onSettle: (wagered: number, payout: number, gameName: string) => void;
  onResult: (res: TaiXiuResult, betSnapshot: Record<string, number>) => void;
  onlineSendRound?: (gameId: 'tai-xiu', bets: Record<string, number>, stake: number) => void;
  renderBetBadge: (zone: string) => React.ReactNode;
}

export const TaiXiuBoard: React.FC<TaiXiuBoardProps> = ({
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
  const [sessionNum, setSessionNum] = useState(1042);
  const [phase, setPhase] = useState<TaiXiuPhase>('betting');
  const [secLeft, setSecLeft] = useState(15);
  const [localRes, setLocalRes] = useState<TaiXiuResult | null>(result);
  const [sessionHistory, setSessionHistory] = useState<SessionHistoryItem[]>(INITIAL_TX_HISTORY);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const [crowdStats, setCrowdStats] = useState<Record<string, { count: number; total: number }>>({
    tai: { count: 14, total: 24500 },
    xiu: { count: 12, total: 21800 },
    chan: { count: 4, total: 3200 },
    le: { count: 5, total: 4100 },
    bao: { count: 2, total: 1500 },
  });
  const [latestCrowdFeed, setLatestCrowdFeed] = useState<string>(
    '🔥 Daniel_NY bet 2,000 Coins on BIG (大)'
  );

  const betsRef = useRef(bets);
  betsRef.current = bets;
  const pendingRef = useRef<{ res: TaiXiuResult; betSnapshot: Record<string, number> } | null>(null);

  useEffect(() => {
    if (result) setLocalRes(result);
  }, [result]);

  // Virtual international players placing live bets during betting phase
  useEffect(() => {
    if (phase !== 'betting') return;
    const id = window.setInterval(() => {
      const player = VIRTUAL_PLAYERS[Math.floor(Math.random() * VIRTUAL_PLAYERS.length)];
      const zones = ['tai', 'tai', 'tai', 'xiu', 'xiu', 'xiu', 'chan', 'le', 'bao'];
      const zone = zones[Math.floor(Math.random() * zones.length)];
      const amounts = [500, 1000, 2000, 5000, 10000];
      const amt = amounts[Math.floor(Math.random() * amounts.length)];
      const zoneLabel: Record<string, string> = {
        tai: 'BIG (大)',
        xiu: 'SMALL (小)',
        chan: 'EVEN (双)',
        le: 'ODD (单)',
        bao: 'TRIPLE (豹子)',
      };
      setCrowdStats((prev) => ({
        ...prev,
        [zone]: {
          count: (prev[zone]?.count ?? 0) + 1,
          total: (prev[zone]?.total ?? 0) + amt,
        },
      }));
      setLatestCrowdFeed(`🔥 ${player} bet ${amt.toLocaleString()} Coins on ${zoneLabel[zone]}`);
    }, 750);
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
        onlineSendRound('tai-xiu', currentBets, totalStake);
        window.setTimeout(() => setPhase('opening'), 1350);
        window.setTimeout(() => {
          setPhase('result');
          setSecLeft(4);
        }, 2050);
        return;
      }

      if (!onWager(totalStake, 'Cược Tài Xỉu')) {
        onClearBets();
        return;
      }
    }

    setPhase('shaking');
    sound.playChip();
    const computed = runWithWinBias(() => playTaiXiu(currentBets), winRateBias);
    pendingRef.current = { res: computed, betSnapshot: currentBets };

    window.setTimeout(() => {
      setLocalRes(computed);
      setPhase('opening');
      sound.playCard();
    }, 1350);

    window.setTimeout(() => {
      setPhase('result');
      setSecLeft(4);
      setSessionHistory((prev) =>
        [
          {
            sessionId: sessionNum,
            dice: computed.dice as [number, number, number],
            sum: computed.sum,
            outcome: computed.outcome,
          },
          ...prev,
        ].slice(0, 30)
      );

      if (pendingRef.current) {
        const { res, betSnapshot } = pendingRef.current;
        const stake = Object.values(betSnapshot).reduce((s, v) => s + v, 0);
        if (stake > 0) {
          onSettle(stake, res.payout, 'Tài Xỉu');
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
        tai: { count: 6 + Math.floor(Math.random() * 8), total: 8000 + Math.floor(Math.random() * 14000) },
        xiu: { count: 6 + Math.floor(Math.random() * 8), total: 8000 + Math.floor(Math.random() * 14000) },
        chan: { count: 2 + Math.floor(Math.random() * 3), total: 1800 },
        le: { count: 2 + Math.floor(Math.random() * 3), total: 2100 },
        bao: { count: 1, total: 800 },
      });
      setPhase('betting');
      setSecLeft(15);
    }
  }, [secLeft, phase]);

  const totalBet = Object.values(bets).reduce((s, v) => s + v, 0);

  const isZoneWin = (id: string) => {
    if (phase !== 'result' || !localRes) return false;
    if (id === 'tai') return localRes.outcome === 'tai';
    if (id === 'xiu') return localRes.outcome === 'xiu';
    if (id === 'bao') return localRes.outcome === 'bao';
    if (id === 'chan') return localRes.sum % 2 === 0;
    if (id === 'le') return localRes.sum % 2 === 1;
    if (id.startsWith('sum-')) return localRes.sum === Number(id.slice(4));
    return false;
  };

  const getZoneClass = (id: string) => {
    if (phase !== 'result' || !localRes) return 'felt-zone';
    if (isZoneWin(id)) return 'felt-zone is-winner win-blink';
    if (bets[id]) return 'felt-zone lose-blink';
    return 'felt-zone';
  };

  const taiTotal = (crowdStats.tai?.total ?? 0) + (bets.tai ?? 0);
  const xiuTotal = (crowdStats.xiu?.total ?? 0) + (bets.xiu ?? 0);
  const bothTotal = Math.max(1, taiTotal + xiuTotal);
  const taiPct = Math.round((taiTotal / bothTotal) * 100);
  const xiuPct = 100 - taiPct;

  const taiHistCount = sessionHistory.filter((h) => h.outcome === 'tai').length;
  const xiuHistCount = sessionHistory.filter((h) => h.outcome === 'xiu').length;
  const md5Tag = `MD5-${((sessionNum * 2654435761) >>> 0).toString(16).toUpperCase().slice(0, 8)}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', width: '100%' }}>
      {/* Top Session & MD5 Header */}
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
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="pill" style={{ borderColor: '#fde047', color: '#fde047', fontSize: 12.5 }}>
            🎲 Round #{sessionNum} • {md5Tag}
          </div>
          <div className="pill" style={{ borderColor: 'rgba(148,163,184,0.35)', color: '#e2e8f0', fontSize: 12 }}>
            {phase === 'betting'
              ? '🟢 Betting Open'
              : phase === 'shaking'
              ? '🟡 Shaking Dice...'
              : phase === 'opening'
              ? '🟠 Opening Bowl...'
              : localRes
              ? `🎯 ${localRes.outcome === 'tai' ? 'BIG 大' : localRes.outcome === 'xiu' ? 'SMALL 小' : 'TRIPLE 豹子'} (${localRes.sum})`
              : 'Result'}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {(phase === 'betting' || phase === 'result') && (
            <TurnTimerBadge
              secondsLeft={secLeft}
              maxSeconds={phase === 'betting' ? 15 : 4}
              label={phase === 'betting' ? 'Betting' : 'Next Round'}
            />
          )}
          <button
            className="secondary-btn"
            style={{ padding: '7px 12px', fontSize: 12 }}
            onClick={() => setShowHistoryModal(!showHistoryModal)}
          >
            📊 {showHistoryModal ? 'Hide History' : `History (${sessionHistory.length})`}
          </button>
        </div>
      </div>

      {/* Expandable Session History & Stats */}
      {showHistoryModal && (
        <div
          className="pop-in"
          style={{
            width: '100%',
            maxHeight: 220,
            overflowY: 'auto',
            borderRadius: 16,
            background: 'rgba(9, 13, 24, 0.94)',
            border: '1.5px solid rgba(245, 197, 66, 0.45)',
            padding: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12, fontWeight: 800 }}>
            <span style={{ color: '#f87171' }}>🔴 TÀI: {taiHistCount} phiên</span>
            <span style={{ color: '#60a5fa' }}>🔵 XỈU: {xiuHistCount} phiên</span>
            <span style={{ color: '#fbbf24' }}>🟡 BÃO: {sessionHistory.length - taiHistCount - xiuHistCount}</span>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'left' }}>
            <thead>
              <tr style={{ color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <th style={{ padding: '6px 8px' }}>Phiên</th>
                <th style={{ padding: '6px 8px' }}>Xúc Xắc</th>
                <th style={{ padding: '6px 8px' }}>Tổng</th>
                <th style={{ padding: '6px 8px' }}>Kết Quả</th>
              </tr>
            </thead>
            <tbody>
              {sessionHistory.map((h) => (
                <tr key={h.sessionId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '6px 8px', color: '#fde047', fontWeight: 700 }}>#{h.sessionId}</td>
                  <td style={{ padding: '6px 8px', color: '#fff' }}>🎲 {h.dice.join(' - ')}</td>
                  <td style={{ padding: '6px 8px', fontWeight: 800, color: '#e2e8f0' }}>{h.sum}</td>
                  <td
                    style={{
                      padding: '6px 8px',
                      fontWeight: 900,
                      color:
                        h.outcome === 'tai' ? '#f87171' : h.outcome === 'xiu' ? '#60a5fa' : '#fbbf24',
                    }}
                  >
                    {h.outcome === 'tai' ? 'TÀI' : h.outcome === 'xiu' ? 'XỈU' : 'BÃO'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ICONIC SPLIT-HERO TÀI XỈU ARENA: [GIANT TÀI] — [3D BOWL] — [GIANT XỈU] */}
      <div
        style={{
          width: '100%',
          display: 'grid',
          gridTemplateColumns: 'minmax(160px, 1fr) auto minmax(160px, 1fr)',
          gap: 14,
          alignItems: 'center',
        }}
      >
        {/* LEFT GIANT WING: TÀI */}
        <button
          disabled={phase !== 'betting'}
          onClick={() => onAddBet('tai')}
          className={getZoneClass('tai')}
          style={{
            minHeight: 168,
            borderRadius: 22,
            padding: '16px 14px',
            background:
              'linear-gradient(155deg, rgba(153, 27, 27, 0.72) 0%, rgba(15, 23, 42, 0.92) 100%)',
            border: isZoneWin('tai')
              ? '3px solid #fde047'
              : '2px solid rgba(248, 113, 113, 0.55)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            boxShadow: 'inset 0 0 28px rgba(220, 38, 38, 0.25), 0 12px 26px rgba(0,0,0,0.55)',
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 800, color: '#fca5a5', letterSpacing: 1 }}>
            11 – 17 • 1:1
          </span>
          <span
            style={{
              fontSize: 32,
              fontWeight: 900,
              color: '#fde047',
              textShadow: '0 4px 16px rgba(220, 38, 38, 0.85)',
              letterSpacing: 1.5,
            }}
          >
            BIG 大
          </span>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#fff' }}>
            🪙 {taiTotal.toLocaleString()}
          </div>
          <div style={{ fontSize: 11, color: '#cbd5e1' }}>
            👥 {(crowdStats.tai?.count ?? 0) + (bets.tai ? 1 : 0)} players
          </div>
          {renderBetBadge('tai')}
        </button>

        {/* CENTER: 3D CERAMIC BOWL & PLATE */}
        <div
          style={{
            position: 'relative',
            width: 248,
            height: 168,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 236,
              height: 136,
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at 50% 42%, #f8fafc 0%, #e2e8f0 65%, #94a3b8 100%)',
              border: '6px solid #d97706',
              outline: '2px solid rgba(253, 224, 71, 0.8)',
              boxShadow: 'inset 0 8px 20px rgba(15, 23, 42, 0.35), 0 18px 34px rgba(0, 0, 0, 0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
            }}
          >
            {(localRes?.dice ?? [2, 4, 6]).map((d, i) => (
              <Dice3D key={i} value={d} rolling={phase === 'shaking'} />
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
                width: 204,
                height: 136,
                borderRadius: '50% 50% 46% 46%',
                background:
                  'radial-gradient(circle at 38% 28%, #fbbf24 0%, #991b1b 48%, #450a0a 100%)',
                border: '4px solid #fde047',
                boxShadow: '0 20px 36px rgba(0,0,0,0.88), inset 0 -10px 20px rgba(0,0,0,0.5)',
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
                  height: 15,
                  borderRadius: 999,
                  background: 'linear-gradient(180deg, #fef08a, #d97706)',
                  border: '1.5px solid #78350f',
                  marginBottom: 4,
                }}
              />
              <span style={{ color: '#fef08a', fontWeight: 900, fontSize: 13, letterSpacing: 1 }}>
                {phase === 'shaking'
                  ? 'SHAKING...'
                  : phase === 'opening'
                  ? 'OPENING!'
                  : `BETTING (${secLeft}s)`}
              </span>
            </div>
          )}
        </div>

        {/* RIGHT GIANT WING: XỈU */}
        <button
          disabled={phase !== 'betting'}
          onClick={() => onAddBet('xiu')}
          className={getZoneClass('xiu')}
          style={{
            minHeight: 168,
            borderRadius: 22,
            padding: '16px 14px',
            background:
              'linear-gradient(155deg, rgba(30, 64, 175, 0.72) 0%, rgba(15, 23, 42, 0.92) 100%)',
            border: isZoneWin('xiu')
              ? '3px solid #fde047'
              : '2px solid rgba(96, 165, 250, 0.55)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            boxShadow: 'inset 0 0 28px rgba(37, 99, 235, 0.25), 0 12px 26px rgba(0,0,0,0.55)',
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 800, color: '#93c5fd', letterSpacing: 1 }}>
            4 – 10 • 1:1
          </span>
          <span
            style={{
              fontSize: 30,
              fontWeight: 900,
              color: '#38bdf8',
              textShadow: '0 4px 16px rgba(37, 99, 235, 0.85)',
              letterSpacing: 1.5,
            }}
          >
            SMALL 小
          </span>
          <div style={{ fontSize: 13, fontWeight: 900, color: '#fff' }}>
            🪙 {xiuTotal.toLocaleString()}
          </div>
          <div style={{ fontSize: 11, color: '#cbd5e1' }}>
            👥 {(crowdStats.xiu?.count ?? 0) + (bets.xiu ? 1 : 0)} players
          </div>
          {renderBetBadge('xiu')}
        </button>
      </div>

      {/* Live BIG vs SMALL Tug-of-War Power Bar */}
      <div style={{ width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, marginBottom: 4 }}>
          <span style={{ color: '#f87171' }}>BIG {taiPct}%</span>
          <span style={{ color: '#fde047' }}>{latestCrowdFeed}</span>
          <span style={{ color: '#60a5fa' }}>{xiuPct}% SMALL</span>
        </div>
        <div
          style={{
            height: 8,
            borderRadius: 999,
            background: '#1d4ed8',
            overflow: 'hidden',
            display: 'flex',
            border: '1px solid rgba(255,255,255,0.18)',
          }}
        >
          <div
            style={{
              width: `${taiPct}%`,
              background: 'linear-gradient(90deg, #dc2626, #f59e0b)',
              transition: 'width 0.4s ease',
            }}
          />
        </div>
      </div>

      {/* Side Bets: EVEN / ODD / TRIPLE */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, width: '100%' }}>
        {[
          { id: 'chan', label: 'EVEN 双 (1:1)' },
          { id: 'le', label: 'ODD 单 (1:1)' },
          { id: 'bao', label: 'ANY TRIPLE 豹子 (1:30)' },
        ].map((z) => {
          const stat = crowdStats[z.id] ?? { count: 0, total: 0 };
          return (
            <button
              key={z.id}
              disabled={phase !== 'betting'}
              onClick={() => onAddBet(z.id)}
              className={getZoneClass(z.id)}
              style={{
                borderRadius: 12,
                padding: '10px 8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
              }}
            >
              <span style={{ fontWeight: 900, fontSize: 13 }}>{z.label}</span>
              <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                👥 {stat.count} • {stat.total.toLocaleString()}
              </span>
              {renderBetBadge(z.id)}
            </button>
          );
        })}
      </div>

      {/* Sum 4..17 Grid with Exact Odds */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
        {Array.from({ length: 14 }, (_, idx) => idx + 4).map((sum) => {
          const zoneId = `sum-${sum}`;
          const won = isZoneWin(zoneId);
          return (
            <button
              key={sum}
              disabled={phase !== 'betting'}
              onClick={() => onAddBet(zoneId)}
              className={won ? 'win-blink' : bets[zoneId] ? 'lose-blink' : ''}
              style={{
                minWidth: 64,
                padding: '6px 8px',
                borderRadius: 10,
                background: won ? '#f5c542' : 'rgba(15,23,42,0.78)',
                color: won ? '#0f172a' : '#fff',
                border: bets[zoneId] ? '1.5px solid #fde047' : '1px solid rgba(255,255,255,0.15)',
                fontSize: 11.5,
                fontWeight: 800,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <span>Sum {sum}</span>
              <span style={{ fontSize: 9.5, color: won ? '#0f172a' : '#fde047' }}>
                {bets[zoneId] ? `Bet ${bets[zoneId]}` : SUM_ODDS[sum]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live Soi Cầu Strip */}
      <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
        <span style={{ fontSize: 11.5, color: '#94a3b8', fontWeight: 700, marginRight: 4 }}>Recent 16 Rounds:</span>
        {sessionHistory.slice(0, 16).map((h) => (
          <span
            key={h.sessionId}
            title={`Round #${h.sessionId}: ${h.dice.join('-')} (${h.sum})`}
            style={{
              width: 23,
              height: 23,
              borderRadius: '50%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10.5,
              fontWeight: 900,
              background:
                h.outcome === 'tai' ? '#dc2626' : h.outcome === 'xiu' ? '#2563eb' : '#d97706',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.28)',
            }}
          >
            {h.outcome === 'tai' ? 'B' : h.outcome === 'xiu' ? 'S' : 'T'}
          </span>
        ))}
      </div>

      {phase === 'result' && totalBet > 0 && localRes && (
        <div
          className={`pill ${localRes.payout > 0 ? 'win-blink' : 'lose-blink'}`}
          style={{
            borderColor: localRes.payout > 0 ? '#4ade80' : '#ef4444',
            color: localRes.payout > 0 ? '#86efac' : '#fca5a5',
            fontSize: 13.5,
            padding: '7px 18px',
          }}
        >
          {localRes.payout > 0
            ? `🎉 WIN +${localRes.payout.toLocaleString()} Coins!`
            : `No win this round (-${totalBet.toLocaleString()} Coins)`}
        </div>
      )}
    </div>
  );
};
