import { AdminGameConfig, DEFAULT_ADMIN_CONFIG } from '@casino/core';

export type AccountRole = 'admin' | 'user';

export interface UserAccount {
  username: string;
  password: string;
  role: AccountRole;
  displayName: string;
}

export interface SessionUser {
  username: string;
  role: AccountRole;
  displayName: string;
  token?: string;
}

const ACCOUNTS_KEY = 'royale_casino_accounts_v1';
const SESSION_KEY = 'royale_casino_session_v1';
const ADMIN_CFG_KEY = 'royale_casino_admin_cfg_v1';

const DEFAULT_ACCOUNTS: UserAccount[] = [
  {
    username: 'admin',
    password: 'admin',
    role: 'admin',
    displayName: 'Administrator',
  },
];

export function loadAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const list = JSON.parse(raw) as UserAccount[];
      if (Array.isArray(list) && list.some((a) => a.username === 'admin')) {
        return list;
      }
    }
  } catch {
    // ignore
  }
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
  return DEFAULT_ACCOUNTS;
}

export function loginAccount(
  username: string,
  password: string
): { ok: true; user: SessionUser } | { ok: false; error: string } {
  const accounts = loadAccounts();
  const cleanUser = username.trim();
  const found = accounts.find(
    (a) => a.username.toLowerCase() === cleanUser.toLowerCase() && a.password === password
  );
  if (!found) {
    return { ok: false, error: 'Sai tên đăng nhập hoặc mật khẩu!' };
  }
  const session: SessionUser = {
    username: found.username,
    role: found.role,
    displayName: found.displayName,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function registerAccount(
  username: string,
  password: string,
  displayName: string
): { ok: true; user: SessionUser } | { ok: false; error: string } {
  const cleanUser = username.trim();
  if (cleanUser.length < 3) return { ok: false, error: 'Tên đăng nhập tối thiểu 3 ký tự.' };
  if (password.length < 4) return { ok: false, error: 'Mật khẩu tối thiểu 4 ký tự.' };

  const accounts = loadAccounts();
  if (accounts.some((a) => a.username.toLowerCase() === cleanUser.toLowerCase())) {
    return { ok: false, error: 'Tên đăng nhập đã tồn tại!' };
  }

  const newAcc: UserAccount = {
    username: cleanUser,
    password,
    role: 'user',
    displayName: displayName.trim() || cleanUser,
  };
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, newAcc]));
  const session: SessionUser = {
    username: newAcc.username,
    role: 'user',
    displayName: newAcc.displayName,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, user: session };
}

export function loadSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw) as SessionUser;
  } catch {
    // ignore
  }
  return null;
}

export function logoutSession() {
  localStorage.removeItem(SESSION_KEY);
}

export async function loginAccountAsync(
  username: string,
  password: string
): Promise<{ ok: true; user: SessionUser; serverBalance?: number } | { ok: false; error: string }> {
  try {
    const resp = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), password }),
    });
    const data = (await resp.json()) as {
      token?: string;
      user?: SessionUser;
      wallet?: { balance: number };
      error?: string;
    };
    if (!resp.ok || !data.user || !data.token) {
      return { ok: false, error: data.error ?? 'Đăng nhập thất bại!' };
    }
    const session: SessionUser = { ...data.user, token: data.token };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, user: session, serverBalance: data.wallet?.balance };
  } catch {
    // Fallback to local auth when backend server is offline
    return loginAccount(username, password);
  }
}

export async function registerAccountAsync(
  username: string,
  password: string,
  displayName: string
): Promise<{ ok: true; user: SessionUser; serverBalance?: number } | { ok: false; error: string }> {
  try {
    const resp = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), password, displayName }),
    });
    const data = (await resp.json()) as {
      token?: string;
      user?: SessionUser;
      wallet?: { balance: number };
      error?: string;
    };
    if (!resp.ok || !data.user || !data.token) {
      return { ok: false, error: data.error ?? 'Đăng ký thất bại!' };
    }
    const session: SessionUser = { ...data.user, token: data.token };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, user: session, serverBalance: data.wallet?.balance };
  } catch {
    return registerAccount(username, password, displayName);
  }
}

export function loadAdminConfig(): AdminGameConfig {
  try {
    const raw = localStorage.getItem(ADMIN_CFG_KEY);
    if (raw) {
      return { ...DEFAULT_ADMIN_CONFIG, ...(JSON.parse(raw) as Partial<AdminGameConfig>) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_ADMIN_CONFIG;
}

export function saveAdminConfig(cfg: AdminGameConfig) {
  localStorage.setItem(ADMIN_CFG_KEY, JSON.stringify(cfg));
}
