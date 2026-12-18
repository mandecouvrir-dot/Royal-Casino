import React, { useEffect, useRef, useState } from 'react';
import { Card, createDeck, ROOM_TIERS, shuffleDeck } from '@casino/core';
import { ChipRack } from '../components/ChipRack';
import { PlayingCard } from '../components/PlayingCard';
import { TurnTimerBadge } from '../components/TurnTimerBadge';
import { SpecialEffect, SpecialEffectsOverlay } from '../components/SpecialEffectsOverlay';
import { CasinoChipSVG } from '../assets/CasinoAssets';
import { sound } from '../utils/sound';
import { voice } from '../utils/voice';
import { useI18n } from '../utils/i18n';
import { GameTableProps } from './types';

type DTPhase = 'betting' | 'dealing' | 'result';
type DTZone = 'dragon' | 'tie' | 'tiger';

const CROWD_NAMES = [
  'Budi_Jakarta',
  'WangLei_TW',
  'Daniel_NY',
  'LiNa_Beijing',
  'Siti_Bali',
  'Kevin_Taipei',
  'Emma_UK',
  'ChenXiao_HK',
];

export const DragonTigerView: React.FC<GameTableProps> = ({
  balance,
  tier,
  winRateBias,
  onWager,
  onSettle,
  onOutcome,
}) => {
  const { lang } = useI18n();
  const baseStake = ROOM_TIERS[tier].baseStake;
  const [selectedChip, setSelectedChip] = useState(baseStake);
  const [bets, setBets] = useState<Partial<Record<DTZone, number>>>({});
  const [sessionNum, setSessionNum] = useState(2088);
  const [phase, setPhase] = useState<DTPhase>('betting');
  const [secLeft, setSecLeft] = useState(15);
  const [dragonCard, setDragonCard] = useState<Card | null>(null);
  const [tigerCard, setTigerCard] = useState<Card | null>(null);
  const [winner, setWinner] = useState<DTZone | null>(null);
  const [road, setRoad] = useState<DTZone[]>(['dragon', 'tiger', 'dragon', 'dragon', 'tie', 'tiger', 'dragon']);
  const [crowd, setCrowd] = useState<Record<DTZone, { count: number; total: number }>>({
    dragon: { count: 16, total: 32500 },
    tie: { count: 4, total: 4200 },
    tiger: { count: 14, total: 29800 },
  });
  const [feed, setFeed] = useState('🔥 Budi_Jakarta bet 2,000 Coins on DRAGON');
  const [specialFx, setSpecialFx] = useState<SpecialEffect | null>(null);

  const betsRef = useRef(bets);
  betsRef.current = bets;

  const totalBet = Object.values(bets).reduce((s, v) => s + (v ?? 0), 0);

  const addBet = (zone: DTZone) => {
    if (phase !== 'betting') return;
    if (totalBet + selectedChip > balance) return;
    sound.playChip();
    setBets((p) => ({ ...p, [zone]: (p[zone] ?? 0) + selectedChip }));
  };

  useEffect(() => {
    if (phase !== 'betting') return;
    const id = window.setInterval(() => {
      const p = CROWD_NAMES[Math.floor(Math.random() * CROWD_NAMES.length)];
      const zones: DTZone[] = ['dragon', 'dragon', 'tiger', 'tiger', 'tie'];
      const z = zones[Math.floor(Math.random() * zones.length)];
      const amt = [500, 1000, 2000, 5000][Math.floor(Math.random() * 4)];
      setCrowd((prev) => ({
        ...prev,
        [z]: { count: prev[z].count + 1, total: prev[z].total + amt },
      }));
      setFeed(`🔥 ${p} bet ${amt.toLocaleString()} Coins on ${z.toUpperCase()}`);
    }, 850);
    return () => window.clearInterval(id);
  }, [phase, sessionNum]);

  useEffect(() => {
    if (phase !== 'betting' && phase !== 'result') return;
    const id = window.setInterval(() => setSecLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [phase, sessionNum]);

  const cardVal = (c: Card) => (c.rank === 14 ? 1 : c.rank);

  useEffect(() => {
    if (secLeft > 0) return;
    if (phase === 'betting') {
      const snap = { ...betsRef.current };
      const stake = Object.values(snap).reduce((s, v) => s + (v ?? 0), 0);
      if (stake > 0 && !onWager(stake, 'Dragon Tiger Bet')) {
        setBets({});
      }
      setPhase('dealing');
      sound.playCard();

      const deck = shuffleDeck(createDeck());
      let dCard = deck[0];
      let tCard = deck[1];
      if (stake > 0 && Math.random() * 100 < winRateBias - 50) {
        const fav: DTZone = (snap.dragon ?? 0) >= (snap.tiger ?? 0) ? 'dragon' : 'tiger';
        if (fav === 'dragon' && cardVal(dCard) < cardVal(tCard)) [dCard, tCard] = [tCard, dCard];
        if (fav === 'tiger' && cardVal(tCard) < cardVal(dCard)) [dCard, tCard] = [tCard, dCard];
      }

      window.setTimeout(() => {
        setDragonCard(dCard);
        setTigerCard(tCard);
        const dv = cardVal(dCard);
        const tv = cardVal(tCard);
        const win: DTZone = dv > tv ? 'dragon' : tv > dv ? 'tiger' : 'tie';
        setWinner(win);
        setRoad((r) => [win, ...r].slice(0, 18));
        setPhase('result');
        setSecLeft(4);

        if (stake > 0) {
          let payout = 0;
          if (win === 'dragon') payout = (snap.dragon ?? 0) * 2;
          else if (win === 'tiger') payout = (snap.tiger ?? 0) * 2;
          else payout = (snap.tie ?? 0) * 9 + Math.floor(((snap.dragon ?? 0) + (snap.tiger ?? 0)) * 0.5);

          onSettle(stake, payout, 'Dragon Tiger');
          if (payout > stake) {
            sound.playWin();
            voice.speak('thang');
            if (payout >= stake * 3) {
              const id = Date.now();
              setSpecialFx({ id, type: 'dragon-phoenix', title: 'DRAGON TIGER BIG WIN!', subtitle: `+${payout.toLocaleString()} Coins` });
              setTimeout(() => setSpecialFx((c) => (c?.id === id ? null : c)), 2550);
            }
            onOutcome('win', `🎉 ${win.toUpperCase()} WINS!`, `+${payout.toLocaleString()} Coins`);
          } else {
            sound.playLose();
            onOutcome('lose', `${win.toUpperCase()} WINS`, `-${stake.toLocaleString()} Coins`);
          }
        }
      }, 950);
    } else if (phase === 'result') {
      setBets({});
      setDragonCard(null);
      setTigerCard(null);
      setWinner(null);
      setSessionNum((n) => n + 1);
      setCrowd({
        dragon: { count: 8 + Math.floor(Math.random() * 8), total: 12000 + Math.floor(Math.random() * 14000) },
        tie: { count: 2 + Math.floor(Math.random() * 3), total: 2400 },
        tiger: { count: 8 + Math.floor(Math.random() * 8), total: 12000 + Math.floor(Math.random() * 14000) },
      });
      setPhase('betting');
      setSecLeft(15);
    }
  }, [secLeft, phase]);

  const renderChip = (z: DTZone) =>
    bets[z] ? (
      <div className="pop-in" style={{ marginTop: 4 }}>
        <CasinoChipSVG
          label={bets[z]! >= 1000 ? `${Math.round(bets[z]! / 1000)}K` : String(bets[z])}
          color="#dc2626"
          rim="#fde047"
          size={30}
        />
      </div>
    ) : null;

  return (
    <div className="club-poker-stage">
      <SpecialEffectsOverlay effect={specialFx} />
      <div className="vip-betting-table" style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div className="pill" style={{ borderColor: '#fde047', color: '#fde047', fontSize: 12.5 }}>
            🐉 {lang === 'zh' ? `龙虎斗 VIP • 第 #${sessionNum} 局` : `Dragon Tiger VIP • Round #${sessionNum}`}
          </div>
          {(phase === 'betting' || phase === 'result') && (
            <TurnTimerBadge
              secondsLeft={secLeft}
              maxSeconds={phase === 'betting' ? 15 : 4}
              label={phase === 'betting' ? (lang === 'zh' ? '下注倒计时' : 'Betting') : (lang === 'zh' ? '下一局' : 'Next Round')}
            />
          )}
        </div>

        {/* Live Imperial Dragon vs Tiger Duel Arena */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 40,
            padding: '18px 28px',
            borderRadius: 18,
            width: '100%',
            background: 'linear-gradient(90deg, rgba(153,27,27,0.38) 0%, rgba(15,23,42,0.85) 50%, rgba(30,64,175,0.38) 100%)',
            border: '2px solid rgba(251,191,36,0.55)',
            boxShadow: 'inset 0 0 32px rgba(0,0,0,0.75)',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#fca5a5', letterSpacing: '0.12em', marginBottom: 8 }}>
              🐉 {lang === 'zh' ? '龙 DRAGON' : 'DRAGON'} {dragonCard ? `(${cardVal(dragonCard)})` : ''}
            </div>
            <PlayingCard card={dragonCard ?? undefined} faceDown={!dragonCard} highlight={winner === 'dragon'} />
          </div>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #fde047, #b45309)',
              color: '#451a03',
              fontSize: 22,
              fontWeight: 900,
              boxShadow: '0 0 24px rgba(251,191,36,0.75)',
            }}
          >
            VS
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#93c5fd', letterSpacing: '0.12em', marginBottom: 8 }}>
              🐯 {lang === 'zh' ? '虎 TIGER' : 'TIGER'} {tigerCard ? `(${cardVal(tigerCard)})` : ''}
            </div>
            <PlayingCard card={tigerCard ?? undefined} faceDown={!tigerCard} highlight={winner === 'tiger'} />
          </div>
        </div>

        {/* 3 Betting Doors */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 0.72fr 1fr', gap: 12, width: '100%' }}>
          {(['dragon', 'tie', 'tiger'] as DTZone[]).map((z) => {
            const isWin = phase === 'result' && winner === z;
            const isLose = phase === 'result' && winner !== z && Boolean(bets[z]);
            const bg =
              z === 'dragon'
                ? 'linear-gradient(155deg, rgba(153,27,27,0.75), rgba(15,23,42,0.92))'
                : z === 'tiger'
                ? 'linear-gradient(155deg, rgba(30,64,175,0.75), rgba(15,23,42,0.92))'
                : 'linear-gradient(155deg, rgba(21,128,61,0.75), rgba(15,23,42,0.92))';
            const title =
              z === 'dragon'
                ? lang === 'zh'
                  ? '龙 DRAGON'
                  : 'DRAGON'
                : z === 'tiger'
                ? lang === 'zh'
                  ? '虎 TIGER'
                  : 'TIGER'
                : lang === 'zh'
                ? '和 TIE'
                : 'TIE';
            return (
              <button
                key={z}
                disabled={phase !== 'betting'}
                onClick={() => addBet(z)}
                className={`felt-zone ${isWin ? 'is-winner win-blink' : isLose ? 'lose-blink' : ''}`}
                style={{
                  minHeight: 136,
                  borderRadius: 18,
                  padding: 14,
                  background: bg,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}
              >
                <span style={{ fontSize: 22, fontWeight: 900, color: '#fde047' }}>{title}</span>
                <span style={{ fontSize: 11, color: '#cbd5e1', fontWeight: 700 }}>{z === 'tie' ? '1 : 8' : '1 : 1'}</span>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>
                  👥 {crowd[z].count} • {crowd[z].total.toLocaleString()}
                </span>
                {renderChip(z)}
              </button>
            );
          })}
        </div>

        {/* Live Crowd Feed & Road */}
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ fontSize: 12, color: '#fde047', fontWeight: 700 }}>{feed}</span>
          <div style={{ display: 'flex', gap: 4 }}>
            {road.map((r, i) => (
              <span
                key={i}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 10,
                  fontWeight: 900,
                  color: '#fff',
                  background: r === 'dragon' ? '#dc2626' : r === 'tiger' ? '#2563eb' : '#16a34a',
                }}
              >
                {r === 'dragon' ? 'D' : r === 'tiger' ? 'T' : '='}
              </span>
            ))}
          </div>
        </div>

        <ChipRack selectedChip={selectedChip} onSelect={setSelectedChip} balance={balance} />
      </div>
    </div>
  );
};
