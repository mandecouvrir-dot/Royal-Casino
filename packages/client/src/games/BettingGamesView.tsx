import React, { useEffect, useState } from 'react';
import {
  BAU_CUA_MASCOTS,
  BauCuaResult,
  GameId,
  getRouletteColor,
  playBauCua,
  playRoulette,
  playSlotSpin,
  playTaiXiu,
  playXocDia,
  ROOM_TIERS,
  RouletteResult,
  runWithWinBias,
  SlotSpinResult,
  TaiXiuResult,
  XocDiaResult,
} from '@casino/core';
import { ChipRack } from '../components/ChipRack';
import { RouletteWheel3D } from '../components/RouletteWheel3D';
import { SlotMachineView } from '../components/SlotMachineView';
import { BauCuaBoard } from '../components/BauCuaBoard';
import { TaiXiuBoard } from '../components/TaiXiuBoard';
import { XocDiaBoard } from '../components/XocDiaBoard';
import { SpecialEffect, SpecialEffectsOverlay } from '../components/SpecialEffectsOverlay';
import { CasinoChipSVG } from '../assets/CasinoAssets';
import { sound } from '../utils/sound';
import { voice } from '../utils/voice';
import { GameTableProps } from './types';

interface BettingGamesViewProps extends GameTableProps {
  gameId: Extract<GameId, 'xoc-dia' | 'tai-xiu' | 'bau-cua' | 'roulette' | 'slot'>;
}

export const BettingGamesView: React.FC<BettingGamesViewProps> = ({
  gameId,
  balance,
  tier,
  mode,
  winRateBias,
  onWager,
  onSettle,
  onOutcome,
  onlineSendRound,
  lastOnlineResult,
}) => {
  const tierCfg = ROOM_TIERS[tier];
  const [selectedChip, setSelectedChip] = useState<number>(tierCfg.baseStake);
  const [bets, setBets] = useState<Record<string, number>>({});
  const [prevBets, setPrevBets] = useState<Record<string, number>>({});
  const [spinning, setSpinning] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [slotBet, setSlotBet] = useState<number>(tierCfg.baseStake * 2);

  // Results
  const [xocDiaRes, setXocDiaRes] = useState<XocDiaResult | null>(null);
  const [taiXiuRes, setTaiXiuRes] = useState<TaiXiuResult | null>(null);
  const [bauCuaRes, setBauCuaRes] = useState<BauCuaResult | null>(null);
  const [rouletteRes, setRouletteRes] = useState<RouletteResult | null>(null);
  const [slotRes, setSlotRes] = useState<SlotSpinResult | null>(null);
  const [banner, setBanner] = useState<string>('Select chips and place your bets below!');
  const [specialFx, setSpecialFx] = useState<SpecialEffect | null>(null);

  const triggerBigWinFx = (label: string, payout: number) => {
    const id = Date.now();
    setSpecialFx({
      id,
      type: 'dragon-phoenix',
      title: label,
      subtitle: `${label} • BIG WIN +${payout.toLocaleString()} Coins!`,
    });
    setTimeout(() => setSpecialFx((curr) => (curr?.id === id ? null : curr)), 2650);
  };

  useEffect(() => {
    setBets({});
    setHistory([]);
    setXocDiaRes(null);
    setTaiXiuRes(null);
    setBauCuaRes(null);
    setRouletteRes(null);
    setSlotRes(null);
    setBanner('Select chips and place your bets below!');
  }, [gameId]);

  // Receive online server result
  useEffect(() => {
    if (mode !== 'online' || !lastOnlineResult || lastOnlineResult.gameId !== gameId) return;
    setSpinning(false);
    const r = lastOnlineResult.result as Record<string, unknown>;
    applyResult(r);
  }, [lastOnlineResult]);

  const totalBet = Object.values(bets).reduce((s, v) => s + v, 0);

  const addBet = (zone: string) => {
    if (spinning) return;
    if (totalBet + selectedChip > balance) {
      setBanner('Insufficient balance for more bets!');
      return;
    }
    sound.playChip();
    setBets((prev) => ({ ...prev, [zone]: (prev[zone] ?? 0) + selectedChip }));
  };

  const applyResult = (raw: unknown) => {
    if (gameId === 'xoc-dia') {
      const r = raw as XocDiaResult;
      setXocDiaRes(r);
      setHistory((h) => [r.isEven ? 'E' : 'O', ...h].slice(0, 18));
      finishAudioAndBanner(r.payout, r.net, `${r.isEven ? 'EVEN' : 'ODD'} (${r.redCount} Red)`);
    } else if (gameId === 'tai-xiu') {
      const r = raw as TaiXiuResult;
      setTaiXiuRes(r);
      setHistory((h) => [`${r.sum}${r.outcome === 'tai' ? 'B' : r.outcome === 'xiu' ? 'S' : 'T'}`, ...h].slice(0, 18));
      finishAudioAndBanner(r.payout, r.net, `${r.outcome === 'tai' ? 'BIG' : r.outcome === 'xiu' ? 'SMALL' : 'TRIPLE'} — Total ${r.sum}`);
    } else if (gameId === 'bau-cua') {
      const r = raw as BauCuaResult;
      setBauCuaRes(r);
      finishAudioAndBanner(
        r.payout,
        r.net,
        r.dice.map((d) => BAU_CUA_MASCOTS.find((m) => m.id === d)?.label).join(' - ')
      );
    } else if (gameId === 'roulette') {
      const r = raw as RouletteResult;
      setRouletteRes(r);
      setHistory((h) => [`${r.number}`, ...h].slice(0, 18));
      finishAudioAndBanner(r.payout, r.net, `#${r.number} (${r.color.toUpperCase()})`);
    } else if (gameId === 'slot') {
      const r = raw as SlotSpinResult;
      setSlotRes(r);
      finishAudioAndBanner(
        r.payout,
        r.net,
        r.isJackpot ? 'JACKPOT 777!' : `${r.winLines.length} Winning Lines`
      );
    }
  };

  const finishAudioAndBanner = (payout: number, net: number, label: string) => {
    if (net > 0) {
      sound.playWin();
      if (net >= payout * 0.5 && payout >= tierCfg.baseStake * 4) {
        voice.speak('thang');
        triggerBigWinFx(label, payout);
      }
      setBanner(`🎉 ${label} — WIN +${payout.toLocaleString()} Coins!`);
      onOutcome('win', `🎉 ${label}`, `+${payout.toLocaleString()} Coins`);
    } else if (payout > 0) {
      sound.playChip();
      setBanner(`${label} — Push ${payout.toLocaleString()} Coins.`);
      onOutcome('draw', `PUSH • ${label}`, `Refund ${payout.toLocaleString()} Coins`);
    } else {
      sound.playLose();
      setBanner(`${label} — Better luck next round!`);
      onOutcome('lose', `NO WIN • ${label}`, `${net.toLocaleString()} Coins`);
    }
  };

  const handlePlay = () => {
    if (spinning) return;
    const stake = gameId === 'slot' ? slotBet : totalBet;
    if (stake <= 0) {
      setBanner('Please place a bet first!');
      return;
    }

    if (mode === 'online' && onlineSendRound) {
      setSpinning(true);
      setPrevBets(bets);
      setBanner('Sending bet to server...');
      onlineSendRound(gameId, bets, stake);
      return;
    }

    if (!onWager(stake, `Bet ${gameId}`)) {
      setBanner('Insufficient balance!');
      return;
    }
    setPrevBets(bets);
    setSpinning(true);
    setBanner('Spinning wheel...');

    setTimeout(() => {
      let res: { payout: number } | null = null;
      if (gameId === 'xoc-dia') res = runWithWinBias(() => playXocDia(bets), winRateBias);
      else if (gameId === 'tai-xiu') res = runWithWinBias(() => playTaiXiu(bets), winRateBias);
      else if (gameId === 'bau-cua') res = runWithWinBias(() => playBauCua(bets), winRateBias);
      else if (gameId === 'roulette') res = runWithWinBias(() => playRoulette(bets), winRateBias);
      else if (gameId === 'slot') res = runWithWinBias(() => playSlotSpin(slotBet), winRateBias);

      if (res) {
        onSettle(stake, res.payout, `Win ${gameId}`);
        applyResult(res);
      }
      setSpinning(false);
    }, 1150);
  };

  const renderBetBadge = (zone: string) =>
    bets[zone] ? (
      <div className="pop-in" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
        <CasinoChipSVG
          label={bets[zone] >= 1000 ? `${Math.round(bets[zone] / 1000)}K` : String(bets[zone])}
          color="#dc2626"
          rim="#fde047"
          size={30}
        />
      </div>
    ) : null;

  const bettingTitleMap: Record<typeof gameId, string> = {
    'xoc-dia': '🥣 SHAKE PLATE VIP',
    'tai-xiu': '🎲 SIC BO MD5 VIP (骰宝)',
    'bau-cua': '🦀 FISH PRAWN CRAB 3D',
    roulette: '🎡 EUROPEAN ROULETTE 3D',
    slot: '🎰 VEGAS SLOT 777',
  };

  return (
    <div className="club-poker-stage">
      <SpecialEffectsOverlay effect={specialFx} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div className="pill" style={{ borderColor: 'rgba(245,197,66,0.45)', color: '#fde047' }}>
          {bettingTitleMap[gameId]} • {tier.toUpperCase()} TABLE
        </div>
        <div className="pill" style={{ borderColor: 'rgba(148,163,184,0.35)', color: '#e2e8f0', fontSize: 12 }}>
          Selected Chip: <strong style={{ color: '#fde047' }}>{selectedChip.toLocaleString()}</strong>
        </div>
      </div>

      <div className="vip-betting-table">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, position: 'relative', zIndex: 2 }}>
      {/* Top Status & Roadmap */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div className="pill" style={{ borderColor: '#f5c542', color: '#fde047', fontSize: 13 }}>
          {banner}
        </div>
        {history.length > 0 && (
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#94a3b8', marginRight: 4 }}>Road:</span>
            {history.map((h, i) => (
              <span
                key={i}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  fontSize: 11,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background:
                    h === 'C' || h.endsWith('T')
                      ? '#ef4444'
                      : h === 'L' || h.endsWith('X')
                      ? '#3b82f6'
                      : '#1e293b',
                  color: '#fff',
                }}
              >
                {h}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* GAME-SPECIFIC 3D VISUALIZER & BOARD */}
      {gameId === 'xoc-dia' && (
        <XocDiaBoard
          mode={mode}
          winRateBias={winRateBias}
          bets={bets}
          result={xocDiaRes}
          onAddBet={addBet}
          onClearBets={() => setBets({})}
          onWager={onWager}
          onSettle={onSettle}
          onlineSendRound={onlineSendRound}
          onResult={(r, betSnapshot) => {
            setPrevBets(betSnapshot);
            setXocDiaRes(r);
            setHistory((h) => [r.isEven ? 'C' : 'L', ...h].slice(0, 18));
            finishAudioAndBanner(r.payout, r.net, `${r.isEven ? 'CHẴN' : 'LẺ'} (${r.redCount} Đỏ)`);
          }}
          renderBetBadge={renderBetBadge}
        />
      )}

      {gameId === 'tai-xiu' && (
        <TaiXiuBoard
          mode={mode}
          winRateBias={winRateBias}
          bets={bets}
          result={taiXiuRes}
          onAddBet={addBet}
          onClearBets={() => setBets({})}
          onWager={onWager}
          onSettle={onSettle}
          onlineSendRound={onlineSendRound}
          onResult={(r, betSnapshot) => {
            setPrevBets(betSnapshot);
            setTaiXiuRes(r);
            setHistory((h) => [
              `${r.sum}${r.outcome === 'tai' ? 'T' : r.outcome === 'xiu' ? 'X' : 'B'}`,
              ...h,
            ].slice(0, 18));
            finishAudioAndBanner(r.payout, r.net, `${r.outcome.toUpperCase()} — Tổng ${r.sum}`);
          }}
          renderBetBadge={renderBetBadge}
        />
      )}

      {gameId === 'bau-cua' && (
        <BauCuaBoard
          mode={mode}
          winRateBias={winRateBias}
          bets={bets}
          result={bauCuaRes}
          onBet={(mascot) => addBet(mascot)}
          onClearBets={() => setBets({})}
          onWager={onWager}
          onSettle={onSettle}
          onlineSendRound={onlineSendRound}
          onResult={(r, betSnapshot) => {
            setPrevBets(betSnapshot);
            setBauCuaRes(r);
            finishAudioAndBanner(
              r.payout,
              r.net,
              r.dice.map((d) => BAU_CUA_MASCOTS.find((m) => m.id === d)?.label).join(' - ')
            );
          }}
          renderBetBadge={renderBetBadge}
        />
      )}

      {gameId === 'roulette' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center' }}>
          <RouletteWheel3D
            targetNumber={rouletteRes?.number ?? null}
            spinning={spinning}
          />

          {/* Authentic European Roulette Felt Board */}
          <div
            style={{
              width: '100%',
              background: 'rgba(5, 46, 22, 0.55)',
              border: '1.5px solid rgba(245, 197, 66, 0.4)',
              borderRadius: 16,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {/* Inside Bets: Tall Green 0 + 3x12 Number Felt */}
            <div style={{ display: 'grid', gridTemplateColumns: '46px 1fr', gap: 6 }}>
              <button
                onClick={() => addBet('num-0')}
                className={`felt-zone ${rouletteRes?.number === 0 ? 'is-winner' : ''}`}
                style={{
                  background: '#15803d',
                  border: bets['num-0'] ? '2px solid #fde047' : '1px solid rgba(253,224,71,0.45)',
                  borderRadius: 10,
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                }}
              >
                <span>0</span>
                {bets['num-0'] && (
                  <span style={{ fontSize: 9, background: '#fde047', color: '#0f172a', padding: '1px 4px', borderRadius: 4 }}>
                    {bets['num-0'] >= 1000 ? `${Math.round(bets['num-0'] / 1000)}K` : bets['num-0']}
                  </span>
                )}
              </button>

              <div style={{ display: 'grid', gridTemplateRows: 'repeat(3, 1fr)', gap: 4 }}>
                {[3, 2, 1].map((rowStart) => (
                  <div key={rowStart} style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 4 }}>
                    {Array.from({ length: 12 }, (_, colIdx) => {
                      const n = colIdx * 3 + rowStart;
                      const col = getRouletteColor(n);
                      const isWin = rouletteRes?.number === n;
                      return (
                        <button
                          key={n}
                          onClick={() => addBet(`num-${n}`)}
                          className={isWin ? 'is-winner' : ''}
                          style={{
                            background: col === 'red' ? '#b91c1c' : '#0f172a',
                            border: isWin
                              ? '2px solid #fde047'
                              : bets[`num-${n}`]
                              ? '2px solid #f5c542'
                              : '1px solid rgba(253,224,71,0.28)',
                            color: '#fff',
                            borderRadius: 6,
                            padding: '8px 2px',
                            fontSize: 12,
                            fontWeight: 800,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 1,
                          }}
                        >
                          <span>{n}</span>
                          {bets[`num-${n}`] && (
                            <span style={{ fontSize: 9, color: '#fde047', fontWeight: 900 }}>
                              ●
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Dozens Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {[
                { id: 'dozen-1', label: '1st 12 (1–12) • 2:1', match: (n: number) => n >= 1 && n <= 12 },
                { id: 'dozen-2', label: '2nd 12 (13–24) • 2:1', match: (n: number) => n >= 13 && n <= 24 },
                { id: 'dozen-3', label: '3rd 12 (25–36) • 2:1', match: (n: number) => n >= 25 && n <= 36 },
              ].map((z) => {
                const isWin = rouletteRes !== null && z.match(rouletteRes.number);
                return (
                  <button
                    key={z.id}
                    onClick={() => addBet(z.id)}
                    className={`felt-zone ${isWin ? 'is-winner' : ''}`}
                    style={{
                      borderRadius: 8,
                      padding: '8px 6px',
                      color: '#fde047',
                      fontSize: 12,
                      fontWeight: 800,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    <span>{z.label}</span>
                    {renderBetBadge(z.id)}
                  </button>
                );
              })}
            </div>

            {/* Even-Money Outside Bets */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
              {[
                { id: 'low', label: '1–18', bg: 'rgba(15,23,42,0.75)', match: (n: number) => n >= 1 && n <= 18 },
                { id: 'even', label: 'EVEN', bg: 'rgba(15,23,42,0.75)', match: (n: number) => n > 0 && n % 2 === 0 },
                { id: 'red', label: '♦ RED', bg: '#b91c1c', match: (n: number) => getRouletteColor(n) === 'red' },
                { id: 'black', label: '♠ BLACK', bg: '#090d16', match: (n: number) => getRouletteColor(n) === 'black' },
                { id: 'odd', label: 'ODD', bg: 'rgba(15,23,42,0.75)', match: (n: number) => n > 0 && n % 2 === 1 },
                { id: 'high', label: '19–36', bg: 'rgba(15,23,42,0.75)', match: (n: number) => n >= 19 && n <= 36 },
              ].map((z) => {
                const isWin = rouletteRes !== null && z.match(rouletteRes.number);
                return (
                  <button
                    key={z.id}
                    onClick={() => addBet(z.id)}
                    className={`felt-zone ${isWin ? 'is-winner' : ''}`}
                    style={{
                      background: z.bg,
                      borderRadius: 8,
                      padding: '10px 4px',
                      color: '#fff',
                      fontSize: 12,
                      fontWeight: 800,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    <span>{z.label}</span>
                    {renderBetBadge(z.id)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {gameId === 'slot' && (
        <SlotMachineView
          balance={balance}
          tier={tier}
          winRateBias={winRateBias}
          onWager={onWager}
          onSettle={onSettle}
          onOutcome={onOutcome}
          onBigWin={triggerBigWinFx}
        />
      )}

      {/* Chip Rack & Action Controls */}
      {gameId !== 'slot' && (
        <>
          <ChipRack selectedChip={selectedChip} onSelect={setSelectedChip} balance={balance} />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>
              Total Bet:{' '}
              <span style={{ color: '#f5c542' }}>{totalBet.toLocaleString()} Coins</span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="secondary-btn"
                disabled={spinning || totalBet === 0}
                onClick={() => setBets({})}
              >
                Clear
              </button>
              <button
                className="secondary-btn"
                disabled={spinning || Object.keys(prevBets).length === 0}
                onClick={() => setBets(prevBets)}
              >
                Rebet
              </button>
              <button
                className="secondary-btn"
                disabled={spinning || totalBet === 0 || totalBet * 2 > balance}
                onClick={() =>
                  setBets((prev) =>
                    Object.fromEntries(Object.entries(prev).map(([k, v]) => [k, v * 2]))
                  )
                }
              >
                x2
              </button>
              {gameId !== 'tai-xiu' && gameId !== 'bau-cua' && gameId !== 'xoc-dia' && (
                <button className="gold-btn" disabled={spinning} onClick={handlePlay}>
                  {spinning ? 'Spinning...' : 'SPIN / DEAL'}
                </button>
              )}
            </div>
          </div>
        </>
      )}
        </div>
      </div>
    </div>
  );
};
