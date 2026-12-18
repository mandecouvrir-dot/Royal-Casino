import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { INITIAL_COINS } from '@casino/core';

export const ADMIN_INITIAL_COINS = 9_999_999_999;
const JWT_SECRET = process.env.CASINO_JWT_SECRET ?? 'lee-casino-vip-secret-change-in-prod-2026';

export interface DbUser {
  username: string;
  passwordHash: string;
  salt: string;
  role: 'admin' | 'user';
  displayName: string;
  balance: number;
  createdAt: number;
}

export interface DbTransaction {
  id: string;
  username: string;
  gameId: string;
  wagered: number;
  payout: number;
  net: number;
  balanceAfter: number;
  timestamp: number;
}

interface CasinoDatabase {
  users: Record<string, DbUser>;
  transactions: DbTransaction[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'casino-db.json');

export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export interface JwtPayload {
  username: string;
  role: 'admin' | 'user';
  displayName: string;
  exp: number;
}

export function signToken(payload: Omit<JwtPayload, 'exp'>): string {
  const full: JwtPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    const [body, sig] = token.split('.');
    if (!body || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as JwtPayload;
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

class CasinoDbStore {
  private db: CasinoDatabase;

  constructor() {
    this.db = this.load();
  }

  private load(): CasinoDatabase {
    try {
      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, 'utf8');
        const parsed = JSON.parse(raw) as CasinoDatabase;
        if (parsed && parsed.users) {
          this.ensureAdminSeed(parsed);
          return parsed;
        }
      }
    } catch {
      // fall through to fresh seed
    }
    const fresh: CasinoDatabase = { users: {}, transactions: [] };
    this.ensureAdminSeed(fresh);
    this.persist(fresh);
    return fresh;
  }

  private ensureAdminSeed(target: CasinoDatabase) {
    if (!target.users['admin']) {
      const { salt, hash } = hashPassword('admin');
      target.users['admin'] = {
        username: 'admin',
        passwordHash: hash,
        salt,
        role: 'admin',
        displayName: 'Administrator',
        balance: ADMIN_INITIAL_COINS,
        createdAt: Date.now(),
      };
    }
  }

  private persist(data: CasinoDatabase = this.db) {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = `${DB_PATH}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
      fs.renameSync(tmp, DB_PATH);
    } catch {
      // ignore disk write issues in restricted envs
    }
  }

  findUser(username: string): DbUser | undefined {
    return this.db.users[username.trim().toLowerCase()];
  }

  createUser(username: string, password: string, displayName: string): DbUser {
    const key = username.trim().toLowerCase();
    const { salt, hash } = hashPassword(password);
    const user: DbUser = {
      username: key,
      passwordHash: hash,
      salt,
      role: 'user',
      displayName: displayName.trim().slice(0, 24) || key,
      balance: INITIAL_COINS,
      createdAt: Date.now(),
    };
    this.db.users[key] = user;
    this.persist();
    return user;
  }

  setBalance(username: string, balance: number) {
    const key = username.trim().toLowerCase();
    const u = this.db.users[key];
    if (!u) return;
    u.balance = Math.max(0, Math.round(balance));
    this.persist();
  }

  recordTransaction(tx: Omit<DbTransaction, 'id' | 'timestamp'>) {
    this.db.transactions.unshift({
      ...tx,
      id: crypto.randomUUID().slice(0, 12),
      timestamp: Date.now(),
    });
    if (this.db.transactions.length > 500) {
      this.db.transactions.length = 500;
    }
    this.persist();
  }

  getLeaderboard(limit = 10) {
    return Object.values(this.db.users)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, limit)
      .map((u) => ({
        username: u.username,
        displayName: u.displayName,
        role: u.role,
        balance: u.balance,
      }));
  }

  getUserHistory(username: string, limit = 30) {
    const key = username.trim().toLowerCase();
    return this.db.transactions.filter((t) => t.username === key).slice(0, limit);
  }
}

export const casinoDb = new CasinoDbStore();
