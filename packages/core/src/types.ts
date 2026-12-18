export const INITIAL_COINS = 99999;

export type GameId =
  | 'jili-super-ace'
  | 'jili-fortune-gems'
  | 'jili-golden-empire'
  | 'jili-boxing-king'
  | 'jili-mega-fishing'
  | 'dragon-tiger'
  | 'tai-xiu'
  | 'baccarat'
  | 'roulette'
  | 'blackjack'
  | 'poker'
  | 'slot'
  // Legacy IDs kept for core engine compatibility
  | 'tien-len'
  | 'phom'
  | 'xi-dach'
  | 'xoc-dia'
  | 'bau-cua'
  | 'bai-cao';

export type GameCategory = 'jili-slots' | 'casino-table' | 'betting-wheel';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type RoomTier = 'rookie' | 'pro' | 'vip';

export type PlayMode = 'offline' | 'online';

export type Suit = 'spades' | 'clubs' | 'diamonds' | 'hearts';

// 2..10, 11=J, 12=Q, 13=K, 14=A
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export interface RoomTierConfig {
  id: RoomTier;
  name: string;
  minBet: number;
  maxBet: number;
  baseStake: number;
}

export const ROOM_TIERS: Record<RoomTier, RoomTierConfig> = {
  rookie: { id: 'rookie', name: 'Rookie', minBet: 10, maxBet: 1000, baseStake: 50 },
  pro: { id: 'pro', name: 'High Roller', minBet: 500, maxBet: 25000, baseStake: 1000 },
  vip: { id: 'vip', name: 'VIP Royale', minBet: 5000, maxBet: 99999, baseStake: 5000 },
};

export interface GameMeta {
  id: GameId;
  name: string;
  subtitle: string;
  category: GameCategory;
  players: string;
  description: string;
  rules: string[];
  accentColor: string;
  supportsAI: boolean;
}
