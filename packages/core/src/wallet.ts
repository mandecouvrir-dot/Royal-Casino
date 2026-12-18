import { INITIAL_COINS } from './types.js';

export interface LedgerEntry {
  id: string;
  timestamp: number;
  delta: number;
  balanceAfter: number;
  reason: string;
}

export interface WalletState {
  balance: number;
  locked: number;
  totalWon: number;
  totalWagered: number;
  ledger: LedgerEntry[];
}

export function createWallet(initialBalance = INITIAL_COINS): WalletState {
  return {
    balance: initialBalance,
    locked: 0,
    totalWon: 0,
    totalWagered: 0,
    ledger: [
      {
        id: 'init',
        timestamp: Date.now(),
        delta: initialBalance,
        balanceAfter: initialBalance,
        reason: 'Khởi tạo tài khoản 99,999 Coin',
      },
    ],
  };
}

export function canAfford(wallet: WalletState, amount: number): boolean {
  return amount > 0 && Number.isFinite(amount) && wallet.balance >= amount;
}

export function lockBet(wallet: WalletState, amount: number, reason = 'Đặt cược'): WalletState {
  if (!canAfford(wallet, amount)) {
    throw new Error(`Số dư không đủ (cần ${amount}, hiện có ${wallet.balance})`);
  }
  const nextBalance = wallet.balance - amount;
  const entry: LedgerEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    delta: -amount,
    balanceAfter: nextBalance,
    reason,
  };
  return {
    ...wallet,
    balance: nextBalance,
    locked: wallet.locked + amount,
    totalWagered: wallet.totalWagered + amount,
    ledger: [entry, ...wallet.ledger].slice(0, 50),
  };
}

export function settleWin(
  wallet: WalletState,
  lockedStake: number,
  payoutTotal: number,
  reason = 'Thanh toán ván'
): WalletState {
  const nextBalance = wallet.balance + payoutTotal;
  const nextLocked = Math.max(0, wallet.locked - lockedStake);
  const net = payoutTotal - lockedStake;
  const entry: LedgerEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    delta: payoutTotal,
    balanceAfter: nextBalance,
    reason: `${reason} (${net >= 0 ? `+${net}` : net})`,
  };
  return {
    ...wallet,
    balance: nextBalance,
    locked: nextLocked,
    totalWon: wallet.totalWon + Math.max(0, net),
    ledger: payoutTotal > 0 ? [entry, ...wallet.ledger].slice(0, 50) : wallet.ledger,
  };
}

export function resetWalletToDefault(): WalletState {
  return createWallet(INITIAL_COINS);
}
