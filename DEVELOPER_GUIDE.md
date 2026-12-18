# Royal Casino — Developer Handover & Architecture Guide

Technical documentation for developers deploying, customizing, or extending **Royal Casino (12 Games — JILI Slots, 3D Arcade Fishing & VIP Table Casino)**.

---

## 1. Monorepo Architecture

| Package | Responsibility | Stack |
| :--- | :--- | :--- |
| `packages/core` | Game rules, RNG, scoring, wallet math, and 12-game catalog | Pure TypeScript (zero UI deps) |
| `packages/server` | HTTP REST API + Authoritative WebSocket Server + Persistence | Express, `ws`, `node:crypto` (`scrypt` + HMAC-JWT) |
| `packages/client` | 3D VIP UI, Three.js WebGL Treasure Chest, HTML5 Canvas Fishing & Slots, EN/ZH i18n | React 18, Vite, Three.js, Lucide Icons, HTML5 Canvas |

### Local Development & Build

```bash
npm install
npm run dev:server   # WebSocket & REST API at http://localhost:3001
npm run dev:client   # Vite Frontend Client at http://localhost:5173
npm run build        # Build core -> server -> client
```

---

## 2. Authentication, Security & Persistence (`packages/server`)

- **Default Storage**: `packages/server/data/casino-db.json` (auto-seeds `admin` / `admin` demo account with `9,999,999,999 Coins`).
- **Recommended Production Environment Variables**:
  - `PORT=3001`
  - `CASINO_JWT_SECRET=<random-64-char-secret>`
- **REST Endpoints**:
  - `POST /api/auth/register` — Registers an account (`scrypt` hash + salt), returns `{ token, user, wallet }`.
  - `POST /api/auth/login` — Verifies credentials, returns `{ token, user, wallet }`.
  - `GET /api/auth/me` — Validates Bearer Token and returns latest balance.
  - `GET /api/leaderboard` — Top 10 players by Coin balance.
  - `GET /api/history` — Latest 30 bet/settlement entries for the authenticated user.
  - `POST /api/admin/grant` — Grants demo Coins (requires Bearer Token with `role === 'admin'`).
- **WebSocket (`/ws`)**:
  - Client sends `{ type: 'auth_token', token }` upon connection to bind the session to an authenticated account.
  - Betting games (`tai-xiu`, `roulette`, `baccarat`, `slot`, etc.) send `{ type: 'play_bet_round', gameId, bets, totalBet }`.

---

## 3. Production Extension Checklist

1. **Upgrade Storage to PostgreSQL / MySQL / SQLite**:
   - Replace `CasinoDbStore` in `packages/server/src/db.ts` with Prisma, Drizzle, or `pg` while preserving the existing interface (`findUser`, `createUser`, `setBalance`, `recordTransaction`, `getLeaderboard`, `getUserHistory`).
2. **Real-Time Multiplayer Synchronization**:
   - Card table games (`poker`, `blackjack`, `baccarat`, `dragon-tiger`) run the `@casino/core` engine with AI bots and 15-second turn timers.
   - To enable live multi-player PvP, attach turn-based room state machines to `OnlineRoom` in `packages/server/src/index.ts` and mask hidden opponent cards before broadcasting `room_state`.
3. **Production Deployment**:
   - Run `npm run build --workspace=@casino/client` and serve `packages/client/dist` via Nginx (or Cloudflare Pages / Caddy).
   - Reverse-proxy `/api` and `/ws` to the Node server on port `3001` with `Upgrade` and `Connection: upgrade` headers enabled for WebSockets.

---

## 4. Legal & Compliance Notice

This open-source codebase is provided under the **MIT License** strictly for educational, technical research, and UI/UX demonstration purposes. Any party deploying or operating this software commercially must independently obtain required licenses and comply with all applicable local and national regulations. The author (`@milkstudio789`) assumes no liability or responsibility for commercial or non-compliant deployments.
