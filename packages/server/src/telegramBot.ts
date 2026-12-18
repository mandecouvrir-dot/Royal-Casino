import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Royal Casino — Automated Telegram Sales & Channel Order-Feed Bot
 * Zero external dependencies (uses Node 18+ built-in fetch).
 *
 * Required ENV:
 *   TELEGRAM_BOT_TOKEN=123456:ABC...
 *   TELEGRAM_CHANNEL_ID=@RoyalCasinoSource (or -100xxxxxxxxxx)
 *   TELEGRAM_ADMIN_CHAT_ID=123456789
 * Optional ENV:
 *   BINANCE_PAY_ID=123456789
 *   USDT_BEP20_ADDRESS=0x...
 *   USDT_TRC20_ADDRESS=T...
 *   LIVE_DEMO_URL=https://your-demo-url.com
 *   SOURCE_DOWNLOAD_URL=https://your-private-zip-or-repo
 */

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? '';
const CHANNEL_ID = process.env.TELEGRAM_CHANNEL_ID ?? '';
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID ?? '';
const BINANCE_PAY_ID = process.env.BINANCE_PAY_ID ?? 'YOUR_BINANCE_PAY_ID';
const USDT_BEP20 = process.env.USDT_BEP20_ADDRESS ?? 'YOUR_USDT_BEP20_ADDRESS';
const USDT_TRC20 = process.env.USDT_TRC20_ADDRESS ?? 'YOUR_USDT_TRC20_ADDRESS';
const LIVE_DEMO_URL = process.env.LIVE_DEMO_URL ?? 'http://localhost:5173/';
const SOURCE_URL = process.env.SOURCE_DOWNLOAD_URL ?? 'Admin will send link upon confirmation';

if (!BOT_TOKEN) {
  console.error('[TelegramBot] Missing TELEGRAM_BOT_TOKEN environment variable.');
  process.exit(1);
}

const API_BASE = `https://api.telegram.org/bot${BOT_TOKEN}`;

interface OrderRecord {
  orderId: string;
  buyerChatId: number;
  buyerUsername: string;
  productName: string;
  priceUsd: number;
  status: 'pending' | 'paid' | 'rejected';
  txNote?: string;
  createdAt: number;
}

const PRODUCTS: Record<string, { name: string; priceUsd: number }> = {
  regular: { name: '👑 Royal Casino Source (12 Games + 7 Langs)', priceUsd: 249 },
  exclusive: { name: '💎 Royal Casino Full Exclusive + Setup', priceUsd: 1200 },
};

const orders = new Map<string, OrderRecord>();
const waitingTxNote = new Map<number, string>(); // chatId -> orderId

async function tg(method: string, body: Record<string, unknown>) {
  const resp = await fetch(`${API_BASE}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return resp.json() as Promise<{ ok: boolean; result?: unknown; description?: string }>;
}

function maskBuyer(username: string): string {
  const clean = username.replace(/^@/, '');
  if (clean.length <= 2) return `@${clean}••••`;
  return `@${clean.slice(0, 2)}••••`;
}

function maskOrderId(orderId: string): string {
  // ORD-20261126-ABCD7667 -> ORD-20261126-••••••••7667
  const parts = orderId.split('-');
  if (parts.length !== 3) return orderId;
  const tail = parts[2].slice(-4);
  return `${parts[0]}-${parts[1]}-••••••••${tail}`;
}

function formatDateWIB(ts: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(ts));
}

export function buildChannelOrderCard(order: OrderRecord): string {
  const vndApprox = (order.priceUsd * 25_400).toLocaleString('en-US');
  return [
    '🎉 <b>NEW ORDER</b>',
    '━━━━━━━━━━━━━━━━━━━━━',
    '🛒 <b>Status:</b> PAID &amp; DELIVERED ⚡',
    '',
    `👤 <b>Buyer:</b> ${maskBuyer(order.buyerUsername)}`,
    `📦 <b>Product:</b> 1x ${order.productName}`,
    '🔢 <b>Quantity:</b> 1x',
    `💰 <b>Total:</b> ${vndApprox} VND / $${order.priceUsd} USDT`,
    '💳 <b>Method:</b> Binance Pay (USDT)',
    `🆔 <b>Order ID:</b> <code>${maskOrderId(order.orderId)}</code>`,
    `📅 <b>Date:</b> ${formatDateWIB(order.createdAt)} (GMT+7)`,
    '━━━━━━━━━━━━━━━━━━━━━',
    '🚀 <i>Automated &amp; Instant sent by bot</i>',
  ].join('\n');
}

async function postOrderToChannel(order: OrderRecord) {
  if (!CHANNEL_ID) return;
  const text = buildChannelOrderCard(order);
  await tg('sendMessage', {
    chat_id: CHANNEL_ID,
    text,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [
          { text: '🎮 Live Demo', url: LIVE_DEMO_URL },
          { text: '🛒 Buy Source Now', url: `https://t.me/${await getBotUsername()}` },
        ],
      ],
    },
  });
}

let cachedBotUsername = '';
async function getBotUsername(): Promise<string> {
  if (cachedBotUsername) return cachedBotUsername;
  const me = (await tg('getMe', {})) as { ok: boolean; result?: { username?: string } };
  cachedBotUsername = me.result?.username ?? '';
  return cachedBotUsername;
}

async function sendDemoVideo(chatId: number) {
  const videoPath = path.resolve(process.cwd(), '..', '..', 'royal-casino-demo.mp4');
  if (!fs.existsSync(videoPath)) {
    await tg('sendMessage', {
      chat_id: chatId,
      text: `🎮 Live Demo: ${LIVE_DEMO_URL}`,
    });
    return;
  }
  const form = new FormData();
  form.append('chat_id', String(chatId));
  form.append('caption', '👑 Royal Casino — 12 HTML5/React 3D Games + 7 Languages + Voice TTS');
  form.append('video', new Blob([fs.readFileSync(videoPath)], { type: 'video/mp4' }), 'royal-casino-demo.mp4');
  await fetch(`${API_BASE}/sendVideo`, { method: 'POST', body: form });
}

async function handleMessage(msg: any) {
  const chatId = msg.chat?.id as number;
  const text = (msg.text as string | undefined)?.trim() ?? '';
  const username = msg.from?.username || msg.from?.first_name || `User${chatId}`;

  // Admin quick command: /post_order <product> <price> <buyer>
  if (ADMIN_CHAT_ID && String(chatId) === String(ADMIN_CHAT_ID) && text.startsWith('/post_order')) {
    const [, buyerArg = 'VIP_Dev', priceArg = '249'] = text.split(/\s+/);
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const order: OrderRecord = {
      orderId: `ORD-${today}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      buyerChatId: chatId,
      buyerUsername: buyerArg,
      productName: PRODUCTS.regular.name,
      priceUsd: Number(priceArg) || 249,
      status: 'paid',
      createdAt: Date.now(),
    };
    await postOrderToChannel(order);
    await tg('sendMessage', { chat_id: chatId, text: '✅ Posted order card to channel!' });
    return;
  }

  // If user is submitting TxID note
  const pendingOrderId = waitingTxNote.get(chatId);
  if (pendingOrderId && !text.startsWith('/')) {
    waitingTxNote.delete(chatId);
    const order = orders.get(pendingOrderId);
    if (order) {
      order.txNote = text;
      await tg('sendMessage', {
        chat_id: chatId,
        text: `⏳ Đã gửi thông tin xác nhận cho đơn <code>${order.orderId}</code>. Admin sẽ kiểm tra Binance và giao source trong ít phút!`,
        parse_mode: 'HTML',
      });
      if (ADMIN_CHAT_ID) {
        await tg('sendMessage', {
          chat_id: ADMIN_CHAT_ID,
          text: [
            '🔔 <b>YÊU CẦU DUYỆT ĐƠN MỚI</b>',
            `👤 Buyer: @${order.buyerUsername} (ID: <code>${order.buyerChatId}</code>)`,
            `📦 Gói: ${order.productName}`,
            `💰 Số tiền: <b>$${order.priceUsd} USDT</b>`,
            `🆔 Order: <code>${order.orderId}</code>`,
            `📝 TxID / Ghi chú: <code>${text}</code>`,
          ].join('\n'),
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '✅ Duyệt & Đăng Channel', callback_data: `approve:${order.orderId}` },
                { text: '❌ Từ chối', callback_data: `reject:${order.orderId}` },
              ],
            ],
          },
        });
      }
      return;
    }
  }

  // Default /start menu
  await tg('sendMessage', {
    chat_id: chatId,
    text: [
      '👑 <b>ROYAL CASINO — OFFICIAL SALES BOT</b>',
      '',
      '• 12 HTML5 / React 3D Card &amp; Casino Games',
      '• 7 Languages (EN, VI, RU, ZH, KO, TH, PT-BR) + TTS Voices',
      '• Backend Auth (scrypt + JWT) &amp; WebSocket Rooms',
      '• Virtual Coin Simulation Template (No Real Money)',
      '',
      '👇 Chọn chức năng bên dưới:',
    ].join('\n'),
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [{ text: '🎬 Xem Video Demo (1080p)', callback_data: 'demo_video' }],
        [{ text: '🛒 Mua Bản Chuẩn ($249 USDT)', callback_data: 'buy:regular' }],
        [{ text: '💎 Mua Độc Quyền Full ($1,200 USDT)', callback_data: 'buy:exclusive' }],
        [{ text: '🎮 Chơi Thử Live Demo', url: LIVE_DEMO_URL }],
      ],
    },
  });
}

async function handleCallback(cb: any) {
  const data = cb.data as string;
  const chatId = cb.message?.chat?.id as number;
  const username = cb.from?.username || cb.from?.first_name || `User${chatId}`;

  await tg('answerCallbackQuery', { callback_query_id: cb.id });

  if (data === 'demo_video') {
    await sendDemoVideo(chatId);
    return;
  }

  if (data.startsWith('buy:')) {
    const prodKey = data.slice(4);
    const prod = PRODUCTS[prodKey];
    if (!prod) return;

    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const orderId = `ORD-${today}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const order: OrderRecord = {
      orderId,
      buyerChatId: chatId,
      buyerUsername: username,
      productName: prod.name,
      priceUsd: prod.priceUsd,
      status: 'pending',
      createdAt: Date.now(),
    };
    orders.set(orderId, order);

    await tg('sendMessage', {
      chat_id: chatId,
      text: [
        `🧾 <b>ĐƠN HÀNG:</b> <code>${orderId}</code>`,
        `📦 <b>Sản phẩm:</b> ${prod.name}`,
        `💰 <b>Thanh toán:</b> <b>$${prod.priceUsd} USDT</b>`,
        '',
        '💳 <b>Thông tin chuyển khoản Binance:</b>',
        `• Binance Pay ID: <code>${BINANCE_PAY_ID}</code>`,
        `• USDT (BEP20): <code>${USDT_BEP20}</code>`,
        `• USDT (TRC20): <code>${USDT_TRC20}</code>`,
        '',
        'Sau khi chuyển xong, bấm nút bên dưới và gửi mã giao dịch (TxID) hoặc tên Binance của bạn.',
      ].join('\n'),
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [{ text: '✅ Tôi Đã Thanh Toán (Gửi TxID)', callback_data: `paid:${orderId}` }],
        ],
      },
    });
    return;
  }

  if (data.startsWith('paid:')) {
    const orderId = data.slice(5);
    waitingTxNote.set(chatId, orderId);
    await tg('sendMessage', {
      chat_id: chatId,
      text: `📩 Vui lòng nhắn **Mã giao dịch (TxID)** hoặc **Binance Pay Nickname** cho đơn \`${orderId}\`:`,
      parse_mode: 'Markdown',
    });
    return;
  }

  if (data.startsWith('approve:') && String(chatId) === String(ADMIN_CHAT_ID)) {
    const orderId = data.slice(8);
    const order = orders.get(orderId);
    if (!order || order.status === 'paid') return;
    order.status = 'paid';

    await postOrderToChannel(order);
    await tg('sendMessage', {
      chat_id: order.buyerChatId,
      text: [
        `🎉 <b>THANH TOÁN THÀNH CÔNG!</b> (<code>${order.orderId}</code>)`,
        `📦 Sản phẩm: ${order.productName}`,
        `🔗 Link tải Source &amp; Hướng dẫn: ${SOURCE_URL}`,
        'Cảm ơn bạn đã ủng hộ Royal Casino Studio!',
      ].join('\n'),
      parse_mode: 'HTML',
    });
    await tg('sendMessage', {
      chat_id: chatId,
      text: `✅ Đã duyệt đơn <code>${order.orderId}</code>, giao link cho khách và đăng thông báo lên Channel!`,
      parse_mode: 'HTML',
    });
    return;
  }

  if (data.startsWith('reject:') && String(chatId) === String(ADMIN_CHAT_ID)) {
    const orderId = data.slice(7);
    const order = orders.get(orderId);
    if (!order) return;
    order.status = 'rejected';
    await tg('sendMessage', {
      chat_id: order.buyerChatId,
      text: `❌ Đơn hàng <code>${order.orderId}</code> chưa được xác nhận thanh toán. Vui lòng kiểm tra lại hoặc liên hệ Admin.`,
      parse_mode: 'HTML',
    });
    await tg('sendMessage', { chat_id: chatId, text: `❌ Đã từ chối đơn ${order.orderId}.` });
  }
}

async function poll() {
  let offset = 0;
  console.log('[TelegramBot] Royal Casino Sales & Channel Bot started...');
  while (true) {
    try {
      const res = (await tg('getUpdates', { offset, timeout: 25 })) as {
        ok: boolean;
        result?: any[];
      };
      if (res.ok && Array.isArray(res.result)) {
        for (const upd of res.result) {
          offset = upd.update_id + 1;
          if (upd.message) await handleMessage(upd.message);
          else if (upd.callback_query) await handleCallback(upd.callback_query);
        }
      }
    } catch (err) {
      console.error('[TelegramBot] Poll error:', (err as Error).message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

poll();
