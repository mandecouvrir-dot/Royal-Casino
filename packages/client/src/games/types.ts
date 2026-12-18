import { Difficulty, GameId, PlayMode, RoomTier } from '@casino/core';

export interface GameTableProps {
  balance: number;
  difficulty: Difficulty;
  tier: RoomTier;
  mode: PlayMode;
  winRateBias: number;
  onWager: (stake: number, reason: string) => boolean;
  onSettle: (stake: number, payout: number, reason: string) => void;
  onOutcome: (type: 'win' | 'lose' | 'draw', title: string, amountText?: string) => void;
  onlineSendRound?: (gameId: GameId, bets: Record<string, number>, totalBet?: number) => void;
  lastOnlineResult?: { gameId: GameId; result: unknown; ts: number } | null;
}
