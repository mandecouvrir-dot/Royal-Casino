import React, { useEffect, useState } from 'react';
import { LedgerEntry } from '@casino/core';
import { Trophy, Activity, History } from 'lucide-react';
import { useI18n } from '../utils/i18n';

interface LiveTickerPanelProps {
  ledger: LedgerEntry[];
  playerName: string;
}

const SIMULATED_PLAYERS = [
  'Daniel_NY',
  'Emma_London',
  'WangLei_SH',
  'LiNa_Beijing',
  'ZhangWei_VIP',
  'ChenXiao_HK',
  'Jason_Vegas',
  'Sophia_US',
  'Budi_Jakarta',
  'Siti_Bali',
  'LiuYang_GZ',
  'Kevin_Taipei',
  'MeiLing_TW',
  'Lucas_Brazil',
  'Alex_Moscow',
  'Rina_ID',
];

const SIMULATED_GAMES = [
  'JILI Super Ace',
  'JILI Fortune Gems',
  'JILI Golden Empire',
  'JILI Boxing King',
  'JILI Mega Fishing',
  'Dragon Tiger VIP',
  'Sic Bo VIP',
  'Baccarat VIP',
  'European Roulette 3D',
  "Texas Hold'em Poker",
];

interface LiveBetRow {
  id: string;
  game: string;
  player: string;
  bet: number;
  mult: number;
  payout: number;
  won: boolean;
}

function makeSimulatedRow(seed: number): LiveBetRow {
  const player = SIMULATED_PLAYERS[Math.floor(Math.random() * SIMULATED_PLAYERS.length)];
  const game = SIMULATED_GAMES[Math.floor(Math.random() * SIMULATED_GAMES.length)];
  const bet = [100, 500, 1000, 2500, 5000, 10000][Math.floor(Math.random() * 6)];
  const won = Math.random() > 0.42;
  const mult = won ? Number((1.5 + Math.random() * 8.5).toFixed(2)) : 0;
  return {
    id: `${seed}-${Math.random().toString(36).slice(2, 6)}`,
    game,
    player,
    bet,
    mult,
    payout: Math.round(bet * mult),
    won,
  };
}

export const LiveTickerPanel: React.FC<LiveTickerPanelProps> = ({ ledger, playerName }) => {
  const { t } = useI18n();
  const [tab, setTab] = useState<'live' | 'mine' | 'vip'>('live');
  const [rows, setRows] = useState<LiveBetRow[]>(() =>
    Array.from({ length: 8 }, (_, i) => makeSimulatedRow(i))
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setRows((prev) => [makeSimulatedRow(Date.now()), ...prev.slice(0, 7)]);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const vipLeaders = [
    { rank: 1, name: 'HoàngNam_HN', coins: 2485000, winRate: '64%' },
    { rank: 2, name: 'MinhThư_VIP', coins: 1840500, winRate: '61%' },
    { rank: 3, name: 'SophiaTrần', coins: 1290000, winRate: '58%' },
    { rank: 4, name: playerName, coins: 99999, winRate: 'Mới' },
  ];

  return (
    <section
      style={{
        background: '#0d1322',
        borderRadius: 18,
        border: '1px solid rgba(255, 255, 255, 0.1)',
        overflow: 'hidden',
        boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
      }}
    >
      <div
        style={{
          padding: '12px 18px',
          background: '#070b14',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 6, background: '#0d1322', padding: 4, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)' }}>
          <button
            onClick={() => setTab('live')}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: tab === 'live' ? '#f59e0b' : 'transparent',
              color: tab === 'live' ? '#070b14' : '#94a3b8',
            }}
          >
            <Activity size={13} /> {t('tickerLive')}
          </button>
          <button
            onClick={() => setTab('mine')}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: tab === 'mine' ? '#f59e0b' : 'transparent',
              color: tab === 'mine' ? '#070b14' : '#94a3b8',
            }}
          >
            <History size={13} /> {t('tickerHistory')} ({ledger.length})
          </button>
          <button
            onClick={() => setTab('vip')}
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: tab === 'vip' ? '#f59e0b' : 'transparent',
              color: tab === 'vip' ? '#070b14' : '#94a3b8',
            }}
          >
            <Trophy size={13} /> {t('tickerVip')}
          </button>
        </div>
        <span style={{ fontSize: 11.5, color: '#94a3b8' }}>
          {t('tickerStudio')}
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        {tab === 'live' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'left' }}>
            <thead style={{ background: '#0b101d', color: '#94a3b8' }}>
              <tr>
                <th style={{ padding: '10px 18px' }}>{t('colGame')}</th>
                <th style={{ padding: '10px 14px' }}>{t('colPlayer')}</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>{t('colBet')}</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>{t('colMult')}</th>
                <th style={{ padding: '10px 18px', textAlign: 'right' }}>{t('colPayout')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '10px 18px', fontWeight: 700, color: '#fff' }}>{r.game}</td>
                  <td style={{ padding: '10px 14px', color: '#94a3b8' }}>{r.player}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {r.bet.toLocaleString()}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', color: '#fbbf24', fontWeight: 700 }}>
                    {r.mult.toFixed(2)}×
                  </td>
                  <td
                    style={{
                      padding: '10px 18px',
                      textAlign: 'right',
                      fontWeight: 800,
                      fontVariantNumeric: 'tabular-nums',
                      color: r.won ? '#10b981' : '#64748b',
                    }}
                  >
                    {r.won ? `+${r.payout.toLocaleString()} Coin` : '0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'mine' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'left' }}>
            <thead style={{ background: '#0b101d', color: '#94a3b8' }}>
              <tr>
                <th style={{ padding: '10px 18px' }}>Hoạt Động</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Biến Động</th>
                <th style={{ padding: '10px 18px', textAlign: 'right' }}>Số Dư Sau</th>
              </tr>
            </thead>
            <tbody>
              {ledger.slice(0, 10).map((item) => (
                <tr key={item.id} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '10px 18px', color: '#e2e8f0' }}>{item.reason}</td>
                  <td
                    style={{
                      padding: '10px 14px',
                      textAlign: 'right',
                      fontWeight: 800,
                      color: item.delta >= 0 ? '#10b981' : '#f87171',
                    }}
                  >
                    {item.delta >= 0 ? `+${item.delta.toLocaleString()}` : item.delta.toLocaleString()}
                  </td>
                  <td style={{ padding: '10px 18px', textAlign: 'right', color: '#fde047', fontWeight: 700 }}>
                    {item.balanceAfter.toLocaleString()} Coin
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'vip' && (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, textAlign: 'left' }}>
            <thead style={{ background: '#0b101d', color: '#94a3b8' }}>
              <tr>
                <th style={{ padding: '10px 18px' }}>Hạng</th>
                <th style={{ padding: '10px 14px' }}>Cao Thủ</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Tỉ Lệ Thắng</th>
                <th style={{ padding: '10px 18px', textAlign: 'right' }}>Tổng Coin</th>
              </tr>
            </thead>
            <tbody>
              {vipLeaders.map((v) => (
                <tr key={v.rank} style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '10px 18px', fontWeight: 900, color: '#f5c542' }}>#{v.rank}</td>
                  <td style={{ padding: '10px 14px', fontWeight: 700, color: '#fff' }}>{v.name}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', color: '#38bdf8' }}>{v.winRate}</td>
                  <td style={{ padding: '10px 18px', textAlign: 'right', color: '#10b981', fontWeight: 800 }}>
                    {v.coins.toLocaleString()} Coin
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
