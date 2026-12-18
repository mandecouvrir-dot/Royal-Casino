import express from 'express';
import cors from 'cors';
import http from 'node:http';
import crypto from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import {
  INITIAL_COINS,
  GameId,
  RoomTier,
  WalletState,
  createWallet,
  lockBet,
  settleWin,
  resetWalletToDefault,
  playXocDia,
  playTaiXiu,
  playBauCua,
  playRoulette,
  playBaccarat,
  playSlotSpin,
  GAME_CATALOG,
} from '@casino/core';
import {
  ADMIN_INITIAL_COINS,
  casinoDb,
  signToken,
  verifyPassword,
  verifyToken,
} from './db.js';

interface ClientSession {
  id: string;
  username: string | null;
  role: 'admin' | 'user' | 'guest';
  name: string;
  ws: WebSocket;
  wallet: WalletState;
  roomId: string | null;
}

const PORT = Number(process.env.PORT ?? 3001);
const app = express();
app.use(cors());
app.use(express.json());

const ADMIN_COINS = ADMIN_INITIAL_COINS;

function extractBearerUser(req: express.Request) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return null;
  return verifyToken(auth.slice(7));
}

app.post('/api/auth/register', (req, res) => {
  const { username, password, displayName } = req.body ?? {};
  if (typeof username !== 'string' || username.trim().length < 3) {
    return res.status(400).json({ error: 'Tên đăng nhập tối thiểu 3 ký tự.' });
  }
  if (typeof password !== 'string' || password.length < 4) {
    return res.status(400).json({ error: 'Mật khẩu tối thiểu 4 ký tự.' });
  }
  if (casinoDb.findUser(username)) {
    return res.status(409).json({ error: 'Tên đăng nhập đã tồn tại!' });
  }
  const user = casinoDb.createUser(username, password, typeof displayName === 'string' ? displayName : username);
  const token = signToken({ username: user.username, role: user.role, displayName: user.displayName });
  return res.json({
    token,
    user: { username: user.username, role: user.role, displayName: user.displayName },
    wallet: createWallet(user.balance),
  });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Thiếu tên đăng nhập hoặc mật khẩu.' });
  }
  const user = casinoDb.findUser(username);
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu!' });
  }
  const token = signToken({ username: user.username, role: user.role, displayName: user.displayName });
  return res.json({
    token,
    user: { username: user.username, role: user.role, displayName: user.displayName },
    wallet: createWallet(user.balance),
  });
});

app.get('/api/auth/me', (req, res) => {
  const payload = extractBearerUser(req);
  if (!payload) return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' });
  const user = casinoDb.findUser(payload.username);
  if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  return res.json({
    user: { username: user.username, role: user.role, displayName: user.displayName },
    wallet: createWallet(user.balance),
  });
});

app.get('/api/leaderboard', (_req, res) => {
  res.json({ leaderboard: casinoDb.getLeaderboard(10) });
});

app.get('/api/history', (req, res) => {
  const payload = extractBearerUser(req);
  if (!payload) return res.status(401).json({ error: 'Chưa đăng nhập.' });
  return res.json({ history: casinoDb.getUserHistory(payload.username, 30) });
});

app.post('/api/admin/grant', (req, res) => {
  const payload = extractBearerUser(req);
  if (!payload || payload.role !== 'admin') {
    return res.status(403).json({ error: 'Chỉ Admin mới có quyền cấp Coin!' });
  }
  const targetUsername = typeof req.body?.username === 'string' ? req.body.username : payload.username;
  const amount = Number(req.body?.amount ?? 0);
  const target = casinoDb.findUser(targetUsername);
  if (!target || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
  }
  const nextBal = target.balance + Math.round(amount);
  casinoDb.setBalance(target.username, nextBal);
  return res.json({ username: target.username, balance: nextBal });
});

interface OnlineRoom {
  id: string;
  code: string;
  gameId: GameId;
  tier: RoomTier;
  playerIds: string[];
  history: unknown[];
  chat: { sender: string; text: string; time: number }[];
}

const sessions = new Map<string, ClientSession>();
const rooms = new Map<string, OnlineRoom>();

function secureRng(): number {
  return crypto.randomInt(0, 1_000_000) / 1_000_000;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    games: GAME_CATALOG.length,
    onlinePlayers: sessions.size,
    activeRooms: rooms.size,
  });
});

app.get('/api/rooms', (_req, res) => {
  const list = Array.from(rooms.values()).map((r) => ({
    id: r.id,
    code: r.code,
    gameId: r.gameId,
    tier: r.tier,
    players: r.playerIds.length,
  }));
  res.json({ rooms: list });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function send(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: OnlineRoom, payload: unknown) {
  for (const pid of room.playerIds) {
    const sess = sessions.get(pid);
    if (sess) send(sess.ws, payload);
  }
}

function sendRoomState(room: OnlineRoom) {
  const players = room.playerIds
    .map((id) => sessions.get(id))
    .filter((s): s is ClientSession => Boolean(s))
    .map((s) => ({ id: s.id, name: s.name, balance: s.wallet.balance }));
  broadcastRoom(room, {
    type: 'room_state',
    room: {
      id: room.id,
      code: room.code,
      gameId: room.gameId,
      tier: room.tier,
      players,
      history: room.history.slice(0, 20),
      chat: room.chat.slice(-20),
    },
  });
}

wss.on('connection', (ws) => {
  const id = crypto.randomUUID().slice(0, 8);
  const session: ClientSession = {
    id,
    username: null,
    role: 'guest',
    name: `Khách_${id.slice(0, 4)}`,
    ws,
    wallet: createWallet(INITIAL_COINS),
    roomId: null,
  };
  sessions.set(id, session);

  send(ws, {
    type: 'welcome',
    playerId: id,
    name: session.name,
    wallet: session.wallet,
  });

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      if (msg.type === 'auth_token' && typeof msg.token === 'string') {
        const payload = verifyToken(msg.token);
        if (!payload) {
          send(ws, { type: 'error', message: 'Token hết hạn hoặc không hợp lệ!' });
          return;
        }
        const dbUser = casinoDb.findUser(payload.username);
        if (!dbUser) return;
        session.username = dbUser.username;
        session.role = dbUser.role;
        session.name = dbUser.displayName;
        session.wallet = createWallet(dbUser.balance);
        send(ws, { type: 'wallet_update', wallet: session.wallet, name: session.name });
        if (session.roomId) {
          const r = rooms.get(session.roomId);
          if (r) sendRoomState(r);
        }
      }

      if (msg.type === 'set_name' && typeof msg.name === 'string') {
        session.name = msg.name.trim().slice(0, 20) || session.name;
        send(ws, { type: 'wallet_update', wallet: session.wallet, name: session.name });
      }

      if (msg.type === 'reset_wallet') {
        session.wallet =
          session.role === 'admin' ? createWallet(ADMIN_COINS) : resetWalletToDefault();
        if (session.username) casinoDb.setBalance(session.username, session.wallet.balance);
        send(ws, { type: 'wallet_update', wallet: session.wallet });
      }

      if (msg.type === 'join_or_create_room') {
        const gameId = msg.gameId as GameId;
        const tier = (msg.tier as RoomTier) ?? 'rookie';
        const code = typeof msg.code === 'string' && msg.code.trim() ? msg.code.trim().toUpperCase() : null;

        // Leave existing room
        if (session.roomId) {
          const old = rooms.get(session.roomId);
          if (old) {
            old.playerIds = old.playerIds.filter((p) => p !== session.id);
            if (old.playerIds.length === 0) rooms.delete(old.id);
            else sendRoomState(old);
          }
        }

        let target: OnlineRoom | undefined;
        if (code) {
          target = Array.from(rooms.values()).find((r) => r.code === code);
        } else {
          target = Array.from(rooms.values()).find(
            (r) => r.gameId === gameId && r.tier === tier && r.playerIds.length < 6
          );
        }

        if (!target) {
          const roomId = crypto.randomUUID().slice(0, 8);
          target = {
            id: roomId,
            code: code ?? roomId.slice(0, 5).toUpperCase(),
            gameId,
            tier,
            playerIds: [],
            history: [],
            chat: [],
          };
          rooms.set(roomId, target);
        }

        if (!target.playerIds.includes(session.id)) {
          target.playerIds.push(session.id);
        }
        session.roomId = target.id;
        sendRoomState(target);
      }

      if (msg.type === 'leave_room' && session.roomId) {
        const room = rooms.get(session.roomId);
        if (room) {
          room.playerIds = room.playerIds.filter((p) => p !== session.id);
          if (room.playerIds.length === 0) rooms.delete(room.id);
          else sendRoomState(room);
        }
        session.roomId = null;
      }

      if (msg.type === 'chat' && session.roomId && typeof msg.text === 'string') {
        const room = rooms.get(session.roomId);
        if (room) {
          room.chat.push({
            sender: session.name,
            text: msg.text.trim().slice(0, 120),
            time: Date.now(),
          });
          sendRoomState(room);
        }
      }

      // Server-authoritative betting round
      if (msg.type === 'play_bet_round' && session.roomId) {
        const room = rooms.get(session.roomId);
        if (!room) return;
        const bets = msg.bets ?? {};
        const totalStake =
          msg.gameId === 'slot'
            ? Number(msg.totalBet ?? 0)
            : Object.values(bets).reduce((s: number, v) => s + Number(v || 0), 0);

        if (totalStake <= 0 || session.wallet.balance < totalStake) {
          send(ws, { type: 'error', message: 'Số dư không đủ để đặt cược!' });
          return;
        }

        session.wallet = lockBet(session.wallet, totalStake, `Online ${room.gameId}`);
        let result: unknown = null;
        let payout = 0;

        if (room.gameId === 'xoc-dia') {
          const r = playXocDia(bets, secureRng);
          result = r;
          payout = r.payout;
        } else if (room.gameId === 'tai-xiu') {
          const r = playTaiXiu(bets, secureRng);
          result = r;
          payout = r.payout;
        } else if (room.gameId === 'bau-cua') {
          const r = playBauCua(bets, secureRng);
          result = r;
          payout = r.payout;
        } else if (room.gameId === 'roulette') {
          const r = playRoulette(bets, secureRng);
          result = r;
          payout = r.payout;
        } else if (room.gameId === 'baccarat') {
          const r = playBaccarat(bets);
          result = r;
          payout = r.payout;
        } else if (room.gameId === 'slot') {
          const r = playSlotSpin(totalStake, secureRng);
          result = r;
          payout = r.payout;
        }

        session.wallet = settleWin(session.wallet, totalStake, payout, `Online ${room.gameId}`);
        if (session.username) {
          casinoDb.setBalance(session.username, session.wallet.balance);
          casinoDb.recordTransaction({
            username: session.username,
            gameId: room.gameId,
            wagered: totalStake,
            payout,
            net: payout - totalStake,
            balanceAfter: session.wallet.balance,
          });
        }
        room.history.unshift({ player: session.name, result, time: Date.now() });

        send(ws, {
          type: 'round_result',
          gameId: room.gameId,
          result,
          wallet: session.wallet,
        });
        sendRoomState(room);
      }
    } catch (err) {
      send(ws, { type: 'error', message: (err as Error).message });
    }
  });

  ws.on('close', () => {
    if (session.roomId) {
      const room = rooms.get(session.roomId);
      if (room) {
        room.playerIds = room.playerIds.filter((p) => p !== session.id);
        if (room.playerIds.length === 0) rooms.delete(room.id);
        else sendRoomState(room);
      }
    }
    sessions.delete(id);
  });
});

server.listen(PORT, () => {
  console.log(`[Casino Server] Authoritative WebSocket & API running on http://localhost:${PORT}`);
});
