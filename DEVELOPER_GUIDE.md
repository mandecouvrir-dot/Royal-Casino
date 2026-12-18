# Royal Casino — Developer Handover & Architecture Guide

Tài liệu kỹ thuật dành cho đội ngũ phát triển / khách hàng mua mã nguồn **Royal Casino (12 Game Bài & Casino 3D)**.

---

## 1. Cấu trúc Monorepo

| Package | Vai trò | Công nghệ |
| :--- | :--- | :--- |
| `packages/core` | Toàn bộ luật chơi, RNG, tính điểm & trả thưởng 12 game | TypeScript thuần (zero UI deps) |
| `packages/server` | HTTP REST API + Authoritative WebSocket Server + DB | Express, `ws`, `node:crypto` (`scrypt` + HMAC-JWT) |
| `packages/client` | Giao diện VIP 3D, Canvas FX, TTS tiếng Việt, Code-Splitting | React 18, Vite, Lucide Icons, HTML5 Canvas |

### Chạy phát triển & Build
```bash
npm install
npm run dev:server   # WebSocket & API tại http://localhost:3001
npm run dev:client   # Vite Client tại http://localhost:5173
npm run build        # Build toàn bộ core -> server -> client
```

---

## 2. Xác thực, Bảo mật & Database (`packages/server`)

- **File lưu trữ hiện tại**: `packages/server/data/casino-db.json` (tự động seed tài khoản `admin` / `admin` với `9,999,999,999 Coin`).
- **Biến môi trường khuyến nghị khi Deploy Production**:
  - `PORT=3001`
  - `CASINO_JWT_SECRET=<chuỗi-bí-mật-ngẫu-nhiên-64-ký-tự>`
- **REST Endpoints**:
  - `POST /api/auth/register` — Tạo tài khoản (`scrypt` hash + salt), trả `{ token, user, wallet }`.
  - `POST /api/auth/login` — Xác thực mật khẩu, trả `{ token, user, wallet }`.
  - `GET /api/auth/me` — Kiểm tra Bearer Token và lấy số dư mới nhất.
  - `GET /api/leaderboard` — Top 10 người chơi nhiều Coin nhất.
  - `GET /api/history` — Lịch sử 30 ván cược gần nhất của user đang đăng nhập.
  - `POST /api/admin/grant` — Cấp Coin (yêu cầu Bearer Token có `role === 'admin'`).
- **WebSocket (`/ws`)**:
  - Client gửi `{ type: 'auth_token', token }` ngay sau khi kết nối để gắn session với user thật.
  - Các game đặt cược (`xoc-dia`, `tai-xiu`, `bau-cua`, `roulette`, `baccarat`, `slot`) gọi `{ type: 'play_bet_round', gameId, bets, totalBet }`.

---

## 3. Các hạng mục mở rộng dành cho Dev khi đưa lên Production

1. **Nâng cấp Database lên PostgreSQL / MySQL / SQLite**:
   - Thay thế lớp `CasinoDbStore` trong `packages/server/src/db.ts` bằng Prisma / Drizzle / `pg` (giữ nguyên interface `findUser`, `createUser`, `setBalance`, `recordTransaction`, `getLeaderboard`, `getUserHistory`).
2. **Đồng bộ PvP thời gian thực cho 6 game bài**:
   - Hiện tại các game bài (`tien-len`, `phom`, `poker`, `blackjack`, `xi-dach`, `bai-cao`) chạy engine `@casino/core` ở client với AI Bot và đồng hồ đếm ngược 15 giây/lượt (riêng Bài Cào có 60 giây Nặn Bài).
   - Để mở PvP nhiều người thật qua mạng, bổ sung state machine theo lượt vào `OnlineRoom` trong `packages/server/src/index.ts` (ẩn bài tay của đối thủ trước khi gửi `room_state`).
3. **Nối Slot Online & Bảng Xếp Hạng thật**:
   - Kết nối `SlotMachineView.tsx` với `onlineSendRound('slot', {}, bet)` khi `mode === 'online'`.
   - Fetch `/api/leaderboard` và `/api/history` vào `LiveTickerPanel.tsx` thay cho dữ liệu mô phỏng.
4. **Thay thế âm thanh SFX tổng hợp (`packages/client/src/utils/sound.ts`)**:
   - Có thể thay WebAudio oscillator bằng các file `.mp3`/`.wav` thật đặt trong `packages/client/public/assets/sfx/` tương tự cơ chế giọng đọc tiếng Việt ở `packages/client/public/assets/voices/`.
5. **Deploy Production**:
   - Build client (`npm run build --workspace=@casino/client`) -> serve `packages/client/dist` qua Nginx và reverse-proxy `/api` + `/ws` sang Node server cổng `3001` (bật `Upgrade` & `Connection: upgrade` cho WebSocket).

---

## 4. Bot Telegram Bán Hàng & Thông Báo Đơn Lên Channel (`packages/server/src/telegramBot.ts`)

Chạy bot bằng lệnh:
```bash
set TELEGRAM_BOT_TOKEN=your_bot_token
set TELEGRAM_CHANNEL_ID=@RoyalCasinoSource
set TELEGRAM_ADMIN_CHAT_ID=your_telegram_numeric_id
set BINANCE_PAY_ID=your_binance_pay_id
set USDT_BEP20_ADDRESS=0x...
set USDT_TRC20_ADDRESS=T...
set LIVE_DEMO_URL=https://your-demo-url.com
set SOURCE_DOWNLOAD_URL=https://your-private-zip-link
npm run bot --workspace=@casino/server
```
- Khách nhắn `/start` cho bot để xem video demo (`royal-casino-demo.mp4`), chọn gói, lấy thông tin Binance USDT và gửi TxID.
- Admin nhận thông báo duyệt đơn 1 chạm (`✅ Duyệt & Đăng Channel`) → Bot tự giao link cho khách và đăng thẻ **`🎉 NEW ORDER • PAID & DELIVERED ⚡`** (ẩn tên người mua & mã đơn) lên Channel.
