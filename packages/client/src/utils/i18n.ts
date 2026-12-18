import React, { createContext, useContext, useEffect, useState } from 'react';
import { GameId } from '@casino/core';
import { voice } from './voice';

export type LangCode = 'en' | 'zh';

export const LANG_OPTIONS: { code: LangCode; flag: string; label: string }[] = [
  { code: 'en', flag: '🇺🇸', label: 'English' },
  { code: 'zh', flag: '🇨🇳', label: '中文' },
];

export type TranslationKey =
  | 'brandName'
  | 'brandSub'
  | 'pageTitle'
  | 'lobbyTitle'
  | 'floor3dTab'
  | 'marqueeText'
  | 'searchPlaceholder'
  | 'catAll'
  | 'catJili'
  | 'catTable'
  | 'catWheel'
  | 'catFav'
  | 'login'
  | 'logout'
  | 'adminRate'
  | 'botEasy'
  | 'botMedium'
  | 'botHard'
  | 'resetWallet'
  | 'backLobby'
  | 'rules'
  | 'navHome'
  | 'navCheckIn'
  | 'navRewards'
  | 'navJackpot'
  | 'navAccount'
  | 'checkInBtn'
  | 'rewardsBtn'
  | 'jackpotGrand'
  | 'jackpotMajor'
  | 'jackpotMinor'
  | 'jackpotMini'
  | 'tickerLive'
  | 'tickerHistory'
  | 'tickerVip'
  | 'tickerStudio'
  | 'colGame'
  | 'colPlayer'
  | 'colBet'
  | 'colMult'
  | 'colPayout'
  | 'roomCodePlaceholder'
  | 'offlineMode'
  | 'onlineMode';

const DICT: Record<LangCode, Record<TranslationKey, string>> = {
  en: {
    brandName: 'ROYAL CASINO',
    brandSub: 'JILI 5 GAMES • 3D VIP CASINO',
    pageTitle: 'Royal Casino — JILI & 3D VIP Casino',
    lobbyTitle: '🔥 Royal Casino VIP Lobby',
    floor3dTab: '🏛️ 3D Casino Floor',
    marqueeText: '🔥 Welcome to ROYAL CASINO • Play JILI Super Ace, Fortune Gems, Golden Empire, Boxing King & Mega Fishing • Claim Daily Check-In & 3M Treasure Bonus!',
    searchPlaceholder: 'Search games (JILI, Dragon Tiger, Sic Bo...)',
    catAll: 'All Games (12)',
    catJili: 'JILI & Slots (6)',
    catTable: 'Live Table (4)',
    catWheel: 'Sic Bo & Wheel (2)',
    catFav: 'Favorites',
    login: 'Login',
    logout: 'Logout',
    adminRate: 'Admin Panel',
    botEasy: 'AI: Easy',
    botMedium: 'AI: Medium',
    botHard: 'AI: Hard',
    resetWallet: 'Refill Coins',
    backLobby: 'Main Lobby',
    rules: 'Rules',
    navHome: 'Lobby',
    navCheckIn: 'Check-In',
    navRewards: 'Rewards',
    navJackpot: 'Jackpot',
    navAccount: 'Account',
    checkInBtn: 'Daily Check-In',
    rewardsBtn: 'Rewards Center',
    jackpotGrand: 'GRAND JACKPOT',
    jackpotMajor: 'MAJOR',
    jackpotMinor: 'MINOR',
    jackpotMini: 'MINI',
    tickerLive: 'Live Winners',
    tickerHistory: 'My History',
    tickerVip: 'VIP Leaderboard',
    tickerStudio: 'Royal Casino International • Instant Payout',
    colGame: 'Game',
    colPlayer: 'Player',
    colBet: 'Bet',
    colMult: 'Mult',
    colPayout: 'Payout',
    roomCodePlaceholder: 'Online Room Code',
    offlineMode: 'Offline',
    onlineMode: 'Online',
  },
  zh: {
    brandName: 'ROYAL CASINO',
    brandSub: 'JILI 爆款电子 • 3D 贵宾赌场',
    pageTitle: 'Royal Casino — JILI 电子与 3D 贵宾娱乐场',
    lobbyTitle: '🔥 Royal Casino 贵宾大厅',
    floor3dTab: '🏛️ 3D 豪华大厅',
    marqueeText: '🔥 欢迎光临 ROYAL CASINO • 畅玩 JILI 超级王牌、迦罗宝石、黄金帝国、拳王、王者捕鱼 • 每日签到领大奖，冲击 300万 超级奖池！',
    searchPlaceholder: '搜索游戏 (JILI、龙虎斗、骰宝、轮盘...)',
    catAll: '全部游戏 (12)',
    catJili: 'JILI 电子/捕鱼 (6)',
    catTable: '真人桌面 (4)',
    catWheel: '骰宝 / 轮盘 (2)',
    catFav: '我的收藏',
    login: '登录 / 注册',
    logout: '退出登录',
    adminRate: '管理后台',
    botEasy: 'AI: 简单',
    botMedium: 'AI: 中等',
    botHard: 'AI: 困难',
    resetWallet: '补充金币',
    backLobby: '返回大厅',
    rules: '游戏规则',
    navHome: '大厅',
    navCheckIn: '签到',
    navRewards: '领奖',
    navJackpot: '奖池',
    navAccount: '账户',
    checkInBtn: '每日签到',
    rewardsBtn: '领奖中心',
    jackpotGrand: '超级头奖 GRAND',
    jackpotMajor: '大奖 MAJOR',
    jackpotMinor: '中奖 MINOR',
    jackpotMini: '幸运 MINI',
    tickerLive: '实时中奖榜',
    tickerHistory: '我的记录',
    tickerVip: 'VIP 富豪榜',
    tickerStudio: 'Royal Casino 国际娱乐 • 金币即时派彩',
    colGame: '游戏',
    colPlayer: '玩家',
    colBet: '下注',
    colMult: '倍率',
    colPayout: '派彩',
    roomCodePlaceholder: '在线房间号',
    offlineMode: '单机',
    onlineMode: '在线',
  },
};

const GAME_NAMES: Record<LangCode, Partial<Record<GameId, string>>> = {
  en: {
    'jili-super-ace': 'JILI Super Ace',
    'jili-fortune-gems': 'JILI Fortune Gems',
    'jili-golden-empire': 'JILI Golden Empire',
    'jili-boxing-king': 'JILI Boxing King',
    'jili-mega-fishing': 'JILI Mega Fishing',
    'dragon-tiger': 'Dragon Tiger VIP',
    'tai-xiu': 'Sic Bo VIP',
    baccarat: 'Baccarat VIP',
    roulette: 'European Roulette 3D',
    blackjack: 'Blackjack 21',
    poker: "Texas Hold'em Poker",
    slot: 'Vegas 777 Classic',
  },
  zh: {
    'jili-super-ace': 'JILI 超级王牌',
    'jili-fortune-gems': 'JILI 迦罗宝石',
    'jili-golden-empire': 'JILI 黄金帝国',
    'jili-boxing-king': 'JILI 拳王',
    'jili-mega-fishing': 'JILI 王者捕鱼',
    'dragon-tiger': '龙虎斗 VIP',
    'tai-xiu': '骰宝 Sic Bo',
    baccarat: '百家乐 VIP',
    roulette: '3D 欧洲轮盘',
    blackjack: '二十一点 21',
    poker: '德州扑克 VIP',
    slot: '经典 777 老虎机',
  },
};

export function translateGameName(id: GameId, fallback: string, lang: LangCode): string {
  return GAME_NAMES[lang]?.[id] ?? fallback;
}

const LANG_KEY = 'royal_casino_lang_v2';

interface I18nCtx {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  t: (k: TranslationKey) => string;
}

const Context = createContext<I18nCtx>({
  lang: 'en',
  setLang: () => {},
  t: (k) => DICT.en[k],
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<LangCode>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'zh') return saved;
    } catch {
      // ignore
    }
    return 'en';
  });

  const setLang = (next: LangCode) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    document.title = DICT[lang].pageTitle;
    voice.setLang(lang);
  }, [lang]);

  const t = (k: TranslationKey) => DICT[lang][k] ?? DICT.en[k];

  return React.createElement(Context.Provider, { value: { lang, setLang, t } }, children);
};

export const useI18n = () => useContext(Context);
