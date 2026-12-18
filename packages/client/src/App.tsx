import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  AdminGameConfig,
  canAfford,
  createWallet,
  Difficulty,
  GAME_CATALOG,
  GameCategory,
  GameId,
  INITIAL_COINS,
  lockBet,
  PlayMode,
  resetWalletToDefault,
  resolveEffectiveDifficulty,
  ROOM_TIERS,
  RoomTier,
  settleWin,
  WalletState,
} from '@casino/core';
import {
  Coins,
  HelpCircle,
  RotateCcw,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  ArrowLeft,
  Users,
  Send,
  LogIn,
  LogOut,
  Sliders,
  Shield,
  Search,
  Home,
  Sparkles,
  Spade,
  Dices,
  Megaphone,
  UserCircle,
  Star,
  Flame,
  Gift,
  Compass,
} from 'lucide-react';
import { RulesModal } from './components/RulesModal';
import { AuthModal } from './components/AuthModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { OutcomeEffect, OutcomeOverlay } from './components/OutcomeOverlay';
import { GameThumbnail } from './components/GameThumbnail';
import { PromoGifShowcase } from './components/PromoGifShowcase';
import { DailyCheckInModal } from './components/DailyCheckInModal';
import { RewardsModal } from './components/RewardsModal';
import { LiveTickerPanel } from './components/LiveTickerPanel';
import { CasinoFloor3D } from './components/CasinoFloor3D';
import { loadAdminConfig, loadSession, logoutSession, saveAdminConfig, SessionUser } from './utils/auth';
import { LANG_OPTIONS, LangCode, translateGameName, useI18n } from './utils/i18n';
import { sound } from './utils/sound';
import { voice } from './utils/voice';
const BettingGamesView = lazy(() =>
  import('./games/BettingGamesView').then((m) => ({ default: m.BettingGamesView }))
);
const DealerCardGamesView = lazy(() =>
  import('./games/DealerCardGamesView').then((m) => ({ default: m.DealerCardGamesView }))
);
const PokerView = lazy(() =>
  import('./games/PokerView').then((m) => ({ default: m.PokerView }))
);
const JiliGamesView = lazy(() =>
  import('./games/JiliGamesView').then((m) => ({ default: m.JiliGamesView }))
);
const DragonTigerView = lazy(() =>
  import('./games/DragonTigerView').then((m) => ({ default: m.DragonTigerView }))
);

const OFFLINE_WALLET_KEY = 'royale_casino_offline_wallet_v1';

function loadOfflineWallet(): WalletState {
  try {
    const raw = localStorage.getItem(OFFLINE_WALLET_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WalletState;
      if (typeof parsed.balance === 'number') return parsed;
    }
  } catch {
    // ignore
  }
  return createWallet(INITIAL_COINS);
}

interface OnlineRoomInfo {
  id: string;
  code: string;
  gameId: GameId;
  tier: RoomTier;
  players: { id: string; name: string; balance: number }[];
  chat: { sender: string; text: string; time: number }[];
}

const GAME_EMOJIS: Partial<Record<GameId, string>> = {
  'jili-super-ace': '🃏',
  'jili-fortune-gems': '💎',
  'jili-golden-empire': '👑',
  'jili-boxing-king': '🥊',
  'jili-mega-fishing': '🦈',
  'dragon-tiger': '🐉',
  'tai-xiu': '🎲',
  baccarat: '💎',
  roulette: '🎡',
  blackjack: '♠️',
  poker: '♦️',
  slot: '🎰',
};

export const App: React.FC = () => {
  const { lang, setLang, t } = useI18n();
  const [mode, setMode] = useState<PlayMode>('offline');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [tier, setTier] = useState<RoomTier>('rookie');
  const [category, setCategory] = useState<'all' | 'favorites' | GameCategory>('all');
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [muted, setMuted] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showRewards, setShowRewards] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lobbyView, setLobbyView] = useState<'banner' | 'floor3d'>('banner');
  const [favorites, setFavorites] = useState<GameId[]>(() => {
    try {
      const raw = localStorage.getItem('royal_casino_favs_v2');
      return raw ? (JSON.parse(raw) as GameId[]) : ['jili-super-ace', 'jili-fortune-gems', 'dragon-tiger'];
    } catch {
      return ['jili-super-ace', 'jili-fortune-gems', 'dragon-tiger'];
    }
  });

  const toggleFavorite = (id: GameId) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('royal_casino_favs_v2', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Auth & Admin state
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(loadSession);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminConfig, setAdminConfig] = useState<AdminGameConfig>(loadAdminConfig);
  const [outcomeEffect, setOutcomeEffect] = useState<OutcomeEffect | null>(null);

  // Offline wallet (persisted) & Online wallet (server-authoritative)
  const [offlineWallet, setOfflineWallet] = useState<WalletState>(loadOfflineWallet);
  const [onlineWallet, setOnlineWallet] = useState<WalletState>(() => createWallet(INITIAL_COINS));
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomInfo | null>(null);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [lastOnlineResult, setLastOnlineResult] = useState<{
    gameId: GameId;
    result: unknown;
    ts: number;
  } | null>(null);

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(OFFLINE_WALLET_KEY, JSON.stringify(offlineWallet));
    } catch {
      // ignore
    }
  }, [offlineWallet]);

  // Manage WebSocket connection when in Online mode
  useEffect(() => {
    if (mode !== 'online') {
      wsRef.current?.close();
      wsRef.current = null;
      setWsConnected(false);
      setOnlineRoom(null);
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      if (currentUser?.token) {
        ws.send(JSON.stringify({ type: 'auth_token', token: currentUser.token }));
      } else if (currentUser?.displayName) {
        ws.send(JSON.stringify({ type: 'set_name', name: currentUser.displayName }));
      }
      if (activeGameId) {
        ws.send(
          JSON.stringify({
            type: 'join_or_create_room',
            gameId: activeGameId,
            tier,
            code: roomCodeInput || undefined,
          })
        );
      }
    };
    ws.onclose = () => {
      setWsConnected(false);
      setOnlineRoom(null);
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'welcome' || msg.type === 'wallet_update') {
          setOnlineWallet(msg.wallet);
        } else if (msg.type === 'room_state') {
          setOnlineRoom(msg.room);
        } else if (msg.type === 'round_result') {
          setOnlineWallet(msg.wallet);
          setLastOnlineResult({ gameId: msg.gameId, result: msg.result, ts: Date.now() });
        } else if (msg.type === 'error') {
          triggerOutcome('lose', 'SERVER NOTICE', msg.message);
        }
      } catch {
        // ignore
      }
    };

    return () => ws.close();
  }, [mode]);

  useEffect(() => {
    if (mode === 'online' && wsRef.current && wsConnected && currentUser) {
      if (currentUser.token) {
        wsRef.current.send(JSON.stringify({ type: 'auth_token', token: currentUser.token }));
      } else {
        wsRef.current.send(JSON.stringify({ type: 'set_name', name: currentUser.displayName }));
      }
    }
  }, [currentUser, wsConnected, mode]);

  const activeWallet = mode === 'online' ? onlineWallet : offlineWallet;

  const handleWager = (stake: number, reason: string): boolean => {
    if (!canAfford(offlineWallet, stake)) return false;
    setOfflineWallet((w) => lockBet(w, stake, reason));
    return true;
  };

  const handleSettle = (stake: number, payout: number, reason: string) => {
    setOfflineWallet((w) => settleWin(w, stake, payout, reason));
  };

  const ADMIN_MAX_COINS = 9_999_999_999;

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      try {
        if (localStorage.getItem('lee_admin_9b_granted_v1') !== '1') {
          setOfflineWallet(createWallet(ADMIN_MAX_COINS));
          localStorage.setItem('lee_admin_9b_granted_v1', '1');
        }
      } catch {
        setOfflineWallet(createWallet(ADMIN_MAX_COINS));
      }
    }
  }, [currentUser]);

  const handleResetWallet = () => {
    if (mode === 'online' && wsRef.current && wsConnected) {
      wsRef.current.send(JSON.stringify({ type: 'reset_wallet' }));
    } else if (currentUser?.role === 'admin') {
      setOfflineWallet(createWallet(ADMIN_MAX_COINS));
    } else {
      setOfflineWallet(resetWalletToDefault());
    }
  };

  const triggerOutcome = (type: 'win' | 'reward' | 'lose' | 'draw', title: string, amountText?: string) => {
    const id = Date.now();
    setOutcomeEffect({ id, type, title, amountText });
    setTimeout(() => {
      setOutcomeEffect((curr) => (curr?.id === id ? null : curr));
    }, type === 'win' ? 3200 : type === 'reward' ? 2100 : 1900);
  };

  const handleAdminConfigChange = (next: AdminGameConfig) => {
    setAdminConfig(next);
    setDifficulty(next.botDifficulty);
    saveAdminConfig(next);
  };

  const handleGrantCoins = async (amount: number, reason = 'VIP Bonus') => {
    setOfflineWallet((w) => settleWin(w, 0, amount, reason));
    if (mode === 'online' && currentUser?.token) {
      try {
        const resp = await fetch('/api/admin/grant', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentUser.token}`,
          },
          body: JSON.stringify({ amount }),
        });
        if (resp.ok && wsRef.current && wsConnected) {
          wsRef.current.send(JSON.stringify({ type: 'auth_token', token: currentUser.token }));
        }
      } catch {
        // ignore if server offline
      }
    }
    triggerOutcome('reward', reason, `+${amount.toLocaleString()} Coins`);
  };

  const effectiveBotDifficulty =
    currentUser?.role === 'admin' || adminConfig.botSmartness !== 65
      ? resolveEffectiveDifficulty(adminConfig)
      : difficulty;

  const openGame = (id: GameId) => {
    setActiveGameId(id);
    if (mode === 'online' && wsRef.current && wsConnected) {
      wsRef.current.send(
        JSON.stringify({
          type: 'join_or_create_room',
          gameId: id,
          tier,
          code: roomCodeInput || undefined,
        })
      );
    }
  };

  const closeGame = () => {
    if (mode === 'online' && wsRef.current && wsConnected) {
      wsRef.current.send(JSON.stringify({ type: 'leave_room' }));
    }
    setActiveGameId(null);
    setOnlineRoom(null);
  };

  const onlineSendRound = (gameId: GameId, bets: Record<string, number>, totalBet?: number) => {
    if (!wsRef.current || !wsConnected) return;
    wsRef.current.send(JSON.stringify({ type: 'play_bet_round', gameId, bets, totalBet }));
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !wsRef.current || !wsConnected) return;
    wsRef.current.send(JSON.stringify({ type: 'chat', text: chatInput }));
    setChatInput('');
  };

  const activeGameMeta = activeGameId
    ? GAME_CATALOG.find((g) => g.id === activeGameId) ?? null
    : null;

  const filteredGames = GAME_CATALOG.filter((g) => {
    const matchCat =
      category === 'all'
        ? true
        : category === 'favorites'
        ? favorites.includes(g.id)
        : g.category === category;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      g.name.toLowerCase().includes(q) ||
      g.subtitle.toLowerCase().includes(q) ||
      g.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div style={{ minHeight: '100vh', background: '#eef2ff', color: '#0f172a', paddingBottom: 86 }}>
      {/* 5G5G-STYLE STICKY TOP HEADER */}
      <header className="fiveg-header">
        <div
          style={{
            maxWidth: 1180,
            margin: '0 auto',
            padding: '10px 16px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          {/* Brand Logo */}
          <div
            onClick={() => {
              closeGame();
              setCategory('all');
            }}
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #4f46e5, #2563eb)',
                color: '#fff',
                fontWeight: 900,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.35)',
              }}
            >
              ♠
            </div>
            <div>
              <div
                style={{
                  fontWeight: 900,
                  fontSize: 17,
                  background: 'linear-gradient(90deg, #4f46e5, #0284c7)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {t('brandName')}
              </div>
              <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 700 }}>
                {t('brandSub')}
              </div>
            </div>
          </div>

          {/* Mode, Difficulty, Room Tier */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <button
              style={{
                padding: '6px 12px',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: mode === 'offline' ? '#4f46e5' : '#e0e7ff',
                color: mode === 'offline' ? '#fff' : '#3730a3',
              }}
              onClick={() => {
                setActiveGameId(null);
                setMode('offline');
              }}
            >
              <WifiOff size={13} /> Offline
            </button>
            <button
              style={{
                padding: '6px 12px',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: mode === 'online' ? '#4f46e5' : '#e0e7ff',
                color: mode === 'online' ? '#fff' : '#3730a3',
              }}
              onClick={() => {
                setActiveGameId(null);
                setMode('online');
              }}
            >
              <Wifi size={13} /> Online {mode === 'online' ? (wsConnected ? '●' : '...') : ''}
            </button>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              style={{
                background: '#f8fafc',
                color: '#1e293b',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: '6px 8px',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <option value="easy">{t('botEasy')}</option>
              <option value="medium">{t('botMedium')}</option>
              <option value="hard">{t('botHard')}</option>
            </select>

            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as RoomTier)}
              style={{
                background: '#f8fafc',
                color: '#1e293b',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: '6px 8px',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {Object.values(ROOM_TIERS).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} (Min {t.minBet})
                </option>
              ))}
            </select>
          </div>

          {/* Auth, Admin, Coin Balance & Sound */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {currentUser ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    padding: '5px 10px',
                    borderRadius: 999,
                    fontSize: 12,
                    fontWeight: 700,
                    background: '#e0e7ff',
                    color: '#3730a3',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  {currentUser.role === 'admin' && <Shield size={13} />}
                  {currentUser.displayName}
                </span>
                {currentUser.role === 'admin' && (
                  <button
                    className="gold-btn"
                    style={{ padding: '6px 11px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
                    onClick={() => setShowAdminModal(true)}
                  >
                    <Sliders size={13} /> {t('adminRate')}
                  </button>
                )}
                <button
                  title={t('logout')}
                  style={{ background: '#f1f5f9', color: '#475569', borderRadius: 10, padding: 7 }}
                  onClick={() => {
                    logoutSession();
                    setCurrentUser(null);
                  }}
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <button
                style={{
                  background: 'linear-gradient(135deg, #4f46e5, #2563eb)',
                  color: '#fff',
                  borderRadius: 999,
                  padding: '7px 14px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
                onClick={() => setShowAuthModal(true)}
              >
                <LogIn size={14} /> {t('login')}
              </button>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                border: '1px solid #f59e0b',
                padding: '6px 12px',
                borderRadius: 999,
                fontWeight: 900,
                fontSize: 13,
                color: '#92400e',
              }}
            >
              <Coins size={16} />
              <span>{activeWallet.balance.toLocaleString()}</span>
            </div>

            <button
              title="Reset 99,999 Coin"
              style={{ background: '#f1f5f9', color: '#475569', borderRadius: 10, padding: 7 }}
              onClick={handleResetWallet}
            >
              <RotateCcw size={15} />
            </button>
            <button
              title={muted ? 'Unmute Audio' : 'Mute Audio'}
              style={{ background: '#f1f5f9', color: '#475569', borderRadius: 10, padding: 7 }}
              onClick={() => {
                sound.muted = !muted;
                voice.enabled = muted;
                setMuted(!muted);
              }}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as LangCode)}
              style={{
                background: '#f8fafc',
                color: '#1e293b',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: '6px 8px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {LANG_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.flag} {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '14px 16px' }}>

      {/* LOBBY OR ACTIVE GAME */}
      {!activeGameMeta ? (
        <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 5G5G HERO BANNER + 3-CARD ASYMMETRIC BENTO PROMO GRID */}
          {category === 'all' && !searchQuery.trim() && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`fiveg-cat-pill ${lobbyView === 'banner' ? 'active' : ''}`}
                  onClick={() => setLobbyView('banner')}
                >
                  {t('lobbyTitle')}
                </button>
                <button
                  className={`fiveg-cat-pill ${lobbyView === 'floor3d' ? 'active' : ''}`}
                  onClick={() => setLobbyView('floor3d')}
                >
                  {t('floor3dTab')}
                </button>
              </div>

              {lobbyView === 'floor3d' ? (
                <CasinoFloor3D onSelectGame={openGame} />
              ) : (
                <PromoGifShowcase
                  onOpenGame={openGame}
                  onOpenCheckIn={() => setShowCheckIn(true)}
                  onOpenRewards={() => setShowRewards(true)}
                />
              )}
            </div>
          )}

          {/* 5G5G INDIGO MARQUEE BAR + SEARCH BUTTON */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="fiveg-marquee" style={{ flex: '1 1 260px' }}>
              <Megaphone size={15} style={{ flexShrink: 0 }} />
              <div style={{ overflow: 'hidden', flex: 1 }}>
                <div className="marquee-track" style={{ fontSize: 12.5, fontWeight: 700, gap: 48 }}>
                  <span>{t('marqueeText')}</span>
                  <span>💎 Jackpot 777 x100 • Roulette 37 • Poker 3D • Royal Casino VIP!</span>
                  <span>{t('marqueeText')}</span>
                </div>
              </div>
            </div>

            <div style={{ position: 'relative', flex: '0 1 220px' }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: 10, color: '#4f46e5' }} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 34px',
                  borderRadius: 999,
                  background: '#ffffff',
                  border: '1.5px solid #c7d2fe',
                  color: '#0f172a',
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              />
            </div>
          </div>

          {/* 5G5G HORIZONTAL CATEGORY TABS */}
          <div
            style={{
              display: 'flex',
              gap: 8,
              overflowX: 'auto',
              paddingBottom: 4,
              alignItems: 'center',
            }}
          >
            {[
              { id: 'all', label: t('catAll'), icon: <Flame size={14} /> },
              { id: 'jili-slots', label: t('catJili'), icon: <Sparkles size={14} /> },
              { id: 'casino-table', label: t('catTable'), icon: <Spade size={14} /> },
              { id: 'betting-wheel', label: t('catWheel'), icon: <Dices size={14} /> },
              { id: 'favorites', label: `${t('catFav')} (${favorites.length})`, icon: <Star size={14} /> },
            ].map((c) => (
              <button
                key={c.id}
                className={`fiveg-cat-pill ${category === c.id ? 'active' : ''}`}
                onClick={() => setCategory(c.id as typeof category)}
              >
                {c.icon} {c.label}
              </button>
            ))}

            {mode === 'online' && (
              <input
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value)}
                placeholder="Mã phòng Online"
                style={{
                  background: '#fff',
                  color: '#0f172a',
                  border: '1.5px solid #c7d2fe',
                  borderRadius: 12,
                  padding: '7px 12px',
                  fontSize: 12.5,
                  width: 150,
                }}
              />
            )}
          </div>

          {/* 5G5G 4-COLUMN PORTRAIT GAME GRID */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
              gap: 12,
            }}
          >
            {filteredGames.map((g) => (
              <div key={g.id} className="fiveg-game-card" onClick={() => openGame(g.id)}>
                <GameThumbnail
                  gameId={g.id}
                  name={translateGameName(g.id, g.name, lang)}
                  players={g.players}
                  accentColor={g.accentColor}
                  isFavorite={favorites.includes(g.id)}
                  onToggleFavorite={() => toggleFavorite(g.id)}
                />
              </div>
            ))}
          </div>

          {/* LIVE CASINO TICKER & VIP LEADERBOARD */}
          <LiveTickerPanel
            ledger={activeWallet.ledger}
            playerName={currentUser?.displayName ?? 'Player'}
          />
        </main>
      ) : (
        <main style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Table Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                className="secondary-btn"
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                onClick={closeGame}
              >
                <ArrowLeft size={16} /> {t('backLobby')}
              </button>
              <div>
                <h2 style={{ margin: 0, fontSize: 22, color: '#f5c542' }}>
                  {translateGameName(activeGameMeta.id, activeGameMeta.name, lang)}
                </h2>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {mode === 'online' && onlineRoom
                    ? `Online Room #${onlineRoom.code} • ${onlineRoom.players.length} players`
                    : `${t('offlineMode')} • ${activeGameMeta.subtitle}`}
                </div>
              </div>
            </div>
            <button
              className="secondary-btn"
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => setShowRules(true)}
            >
              <HelpCircle size={16} /> {t('rules')}
            </button>
          </div>

          {/* Active Game Table + Optional Online Chat */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: mode === 'online' && onlineRoom ? '1fr 270px' : '1fr',
              gap: 16,
              alignItems: 'start',
            }}
          >
            <div>
              <Suspense
                fallback={
                  <div className="club-poker-stage" style={{ textAlign: 'center', padding: 48, color: '#fde047', fontWeight: 800 }}>
                    ⏳ Loading 3D Casino Table...
                  </div>
                }
              >
              {(activeGameId === 'jili-super-ace' ||
                activeGameId === 'jili-fortune-gems' ||
                activeGameId === 'jili-golden-empire' ||
                activeGameId === 'jili-boxing-king' ||
                activeGameId === 'jili-mega-fishing') && (
                <JiliGamesView
                  gameId={activeGameId}
                  balance={activeWallet.balance}
                  difficulty={effectiveBotDifficulty}
                  tier={tier}
                  mode={mode}
                  winRateBias={adminConfig.winRateBias}
                  onWager={handleWager}
                  onSettle={handleSettle}
                  onOutcome={triggerOutcome}
                />
              )}

              {activeGameId === 'dragon-tiger' && (
                <DragonTigerView
                  balance={activeWallet.balance}
                  difficulty={effectiveBotDifficulty}
                  tier={tier}
                  mode={mode}
                  winRateBias={adminConfig.winRateBias}
                  onWager={handleWager}
                  onSettle={handleSettle}
                  onOutcome={triggerOutcome}
                />
              )}

              {(activeGameId === 'tai-xiu' ||
                activeGameId === 'roulette' ||
                activeGameId === 'slot') && (
                <BettingGamesView
                  gameId={activeGameId}
                  balance={activeWallet.balance}
                  difficulty={effectiveBotDifficulty}
                  tier={tier}
                  mode={mode}
                  winRateBias={adminConfig.winRateBias}
                  onWager={handleWager}
                  onSettle={handleSettle}
                  onOutcome={triggerOutcome}
                  onlineSendRound={onlineSendRound}
                  lastOnlineResult={lastOnlineResult}
                />
              )}

              {(activeGameId === 'blackjack' || activeGameId === 'baccarat') && (
                <DealerCardGamesView
                  gameId={activeGameId}
                  balance={activeWallet.balance}
                  difficulty={effectiveBotDifficulty}
                  tier={tier}
                  mode={mode}
                  winRateBias={adminConfig.winRateBias}
                  onWager={handleWager}
                  onSettle={handleSettle}
                  onOutcome={triggerOutcome}
                />
              )}

              {activeGameId === 'poker' && (
                <PokerView
                  balance={activeWallet.balance}
                  difficulty={effectiveBotDifficulty}
                  tier={tier}
                  mode={mode}
                  winRateBias={adminConfig.winRateBias}
                  onWager={handleWager}
                  onSettle={handleSettle}
                  onOutcome={triggerOutcome}
                />
              )}
              </Suspense>
            </div>

            {/* Online Room Sidebar */}
            {mode === 'online' && onlineRoom && (
              <aside
                style={{
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid rgba(245, 197, 66, 0.25)',
                  borderRadius: 16,
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13, color: '#f5c542' }}>
                  <Users size={15} /> Người trong phòng ({onlineRoom.players.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {onlineRoom.players.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        padding: '4px 8px',
                        background: 'rgba(255,255,255,0.05)',
                        borderRadius: 8,
                      }}
                    >
                      <span>{p.name}</span>
                      <span style={{ color: '#fde047' }}>{p.balance.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Chat Phòng</div>
                  <div
                    style={{
                      height: 150,
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      fontSize: 12,
                      marginBottom: 8,
                    }}
                  >
                    {onlineRoom.chat.map((c, idx) => (
                      <div key={idx}>
                        <strong style={{ color: '#f5c542' }}>{c.sender}: </strong>
                        <span>{c.text}</span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={sendChat} style={{ display: 'flex', gap: 6 }}>
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Nhắn tin..."
                      style={{
                        flex: 1,
                        background: '#0f172a',
                        color: '#fff',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: 8,
                        padding: '6px 8px',
                        fontSize: 12,
                      }}
                    />
                    <button type="submit" className="gold-btn" style={{ padding: '6px 10px' }}>
                      <Send size={13} />
                    </button>
                  </form>
                </div>
              </aside>
            )}
          </div>
        </main>
      )}
      </div>

      {showRules && activeGameMeta && (
        <RulesModal game={activeGameMeta} onClose={() => setShowRules(false)} />
      )}
      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={(u) => {
            setCurrentUser(u);
            setShowAuthModal(false);
          }}
        />
      )}
      {showAdminModal && currentUser?.role === 'admin' && (
        <AdminPanelModal
          config={adminConfig}
          onChange={handleAdminConfigChange}
          onGrantCoins={(amt) => handleGrantCoins(amt, 'Admin Grant')}
          onClose={() => setShowAdminModal(false)}
        />
      )}
      {showCheckIn && (
        <DailyCheckInModal
          onClose={() => setShowCheckIn(false)}
          onClaimCoins={(amt, reason) => handleGrantCoins(amt, reason)}
        />
      )}
      {showRewards && (
        <RewardsModal
          onClose={() => setShowRewards(false)}
          onClaimCoins={(amt, reason) => handleGrantCoins(amt, reason)}
        />
      )}
      <OutcomeOverlay effect={outcomeEffect} />

      {/* 5-TAB CURVED BOTTOM NAVIGATION BAR */}
      <nav className="fiveg-bottom-nav">
        <button
          onClick={() => {
            closeGame();
            setCategory('all');
            setLobbyView('banner');
          }}
          style={{
            background: 'transparent',
            color: !activeGameMeta && category === 'all' ? '#4f46e5' : '#64748b',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          <Home size={18} />
          <span>{t('navHome')}</span>
        </button>

        <button
          onClick={() => setShowCheckIn(true)}
          style={{
            background: 'transparent',
            color: showCheckIn ? '#4f46e5' : '#64748b',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          <Compass size={18} />
          <span>{t('navCheckIn')}</span>
        </button>

        <button className="fiveg-center-fab" onClick={() => setShowRewards(true)} title={t('rewardsBtn')}>
          <Gift size={20} />
          <span>VIP</span>
        </button>

        <button
          onClick={() => {
            closeGame();
            setCategory('jili-slots');
          }}
          style={{
            background: 'transparent',
            color: !activeGameMeta && category === 'jili-slots' ? '#4f46e5' : '#64748b',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          <Star size={18} />
          <span>{t('navJackpot')}</span>
        </button>

        <button
          onClick={() => (currentUser?.role === 'admin' ? setShowAdminModal(true) : setShowAuthModal(true))}
          style={{
            background: 'transparent',
            color: currentUser ? '#4f46e5' : '#64748b',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          <UserCircle size={18} />
          <span>{currentUser ? currentUser.displayName : t('navAccount')}</span>
        </button>
      </nav>
    </div>
  );
};
