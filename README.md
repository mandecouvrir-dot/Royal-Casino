# 👑 Royal Casino — Open-Source 3D & JILI Casino Platform

> **Open-source full-stack web casino demo** built with **React, TypeScript, Vite, Three.js (WebGL 3D), HTML5 Canvas, and Node.js WebSocket**.  
> Designed as a standalone, self-contained monorepo with **English (`EN`) & Chinese (`ZH`)** bilingual UI, **12 interactive casino games**, a **3D WebGL Royal Treasure Chest `MEGA JACKPOT`** celebration, Daily Check-In, and Rewards Center.

---

## ⚠️ Important Legal Disclaimer

**Please read carefully before using or deploying this project:**

- This repository is released as **open-source software under the MIT License** strictly for **educational, software architecture, UI/UX showcase, and research purposes** using virtual/demo coins only.
- **If you intend to deploy, host, or operate this software for commercial or real-money purposes, YOU are solely responsible for complying with all applicable local, state, and national laws, licensing requirements, and gambling regulations in your jurisdiction.**
- **The author (`@milkstudio789`) and contributors assume ZERO legal, financial, or regulatory responsibility or liability** for any unlawful, unlicensed, or commercial use of this source code.

---

## 🎮 Included Games (12 Titles)

### JILI Arcade & Slots
1. **Super Ace** — `5×4` cascading card reels (`1,024 Ways`), Golden Cards transforming into Joker Wilds, Elimination Combo Ladder (`x1 → x2 → x3 → x5`), staggered drop-down reels & instant `SKIP / STOP`.
2. **Fortune Gems** — `3×3` Garuda Temple grid + dedicated **4th Special Multiplier Wheel (`x1`–`x15`)**, `EXTRA BET (1.5x)` toggle, and 3D gemstone icons.
3. **Golden Empire** — `6-Reel` Mayan Megaways (`up to 32,400 Ways`) + top 4-slot horizontal bonus reel and Golden-Frame totems.
4. **Boxing King** — `5×5` neon championship boxing ring with **K.O. Combo Meter (`x1 → x2 → x3 → x5 → x8`)**.
5. **JILI Mega Fishing (3D Arcade)** — HD animated fish sprites, periodic **Colossal Leviathan (`x250`)** & **Giant Mythic Mermaid Queen (`x400`)** Bosses with live HP bars, and **5 purchasable tactical skills**: `Twin Gun`, `Freeze`, `Fire Cannon (AoE)`, `Slow Motion`, and `Time Stop`.

### Classic Casino & VIP Table Games
6. **Vegas 777 Jackpot Slot** — `5×3` progressive jackpot cabinet with glowing connecting paylines, staggered drop-down spin & Quick-Skip.
7. **Dragon Tiger VIP** — Imperial Dragon vs. Tiger duel table with live crowd feed, roadmap, and `1:8` Tie payout.
8. **Sic Bo VIP** — Fixed 15-second session dice arena with Big/Small, Triples, and total sum bets.
9. **European Roulette 3D** — Interactive 3D roulette wheel with full inside/outside felt betting board.
10. **Baccarat VIP Salon** — Player / Banker / Tie betting with live Bead Road history.
11. **Blackjack 21 VIP** — Hit, Stand, Double Down, Split, and 15-second turn timer.
12. **Texas Hold'em Poker** — Multi-seat poker table with AI bots and full betting rounds.

---

## ✨ Key Visual & System Features

- **3D WebGL `MEGA JACKPOT` Treasure Chest (`Three.js`)**: Metallic 24K gold treasure chest bursting open with **180+ flying 3D gold/silver coins, bullion bars, and gemstones** + giant layered golden `MEGA JACKPOT` overlay title.
- **Win-Tier Separation**: Glowing animated **Payline Lightning Beams** for small/normal line wins vs. full-screen **3D Treasure Chest `MEGA JACKPOT`** for big wins (`≥ 4×` bet / Boss kills).
- **Daily Check-In & VIP Rewards Center**: Dedicated reward claim toast (`🎁 REWARD CLAIMED`) separate from Jackpot effects.
- **Bilingual UI**: Switch seamlessly between **English (`EN`)** and **Chinese (`中文`)**.
- **Offline & Online Modes**: Works immediately offline in the browser or connected to the included WebSocket backend (`@casino/server`).

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** `>= 18`
- **npm** `>= 9`

### Install & Run Locally

```bash
# 1. Clone this repository
git clone https://github.com/mandecouvrir-dot/Royal-Casino.git
cd Royal-Casino

# 2. Install all workspace dependencies
npm install

# 3. Start Backend WebSocket Server (port 3001)
npm run dev:server

# 4. In a second terminal, start Frontend Client (http://localhost:5173)
npm run dev:client
```

### Build Production Client

```bash
npm run build --workspace=@casino/client
```

---

## 🗂️ Project Structure

```text
royal-casino/
├── packages/
│   ├── core/       # Shared game engines, rules, catalog, and TypeScript types
│   ├── server/     # Node.js Express + WebSocket multiplayer & wallet server
│   └── client/     # React + Vite + Three.js 3D & HTML5 Canvas frontend
├── LICENSE         # MIT License
└── README.md
```

---

## 💖 Support & Donate

If you find **Royal Casino** helpful and would like to support future open-source updates, donations are warmly appreciated:

- **TRON (TRX / TRC-20):**
  ```text
  TAA8J79K11qqwpMmh5cLqPmgsAkJ95yJam
  ```

---

## 📬 Contact

For inquiries, custom development, or details about this project:

- **Telegram:** [@milkstudio789](https://t.me/milkstudio789)

---

## 📄 License

Released under the **[MIT License](./LICENSE)**. Free to use, study, modify, and distribute in accordance with the license terms and all applicable laws in your jurisdiction.
