# workers/future-btc-signals/src/index.js

const BASE = "https://fapi.binance.com";
const SYMBOL = "BTCUSDT";

function ema(values, period) {
  if (values.length < period) return null;
  const k = 2 / (period + 1);
  let v = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (const x of values.slice(period)) v = x * k + v * (1 - k);
  return v;
}
function rsi(values, period = 14) {
  if (values.length <= period) return null;
  let gain = 0, loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = values[i] - values[i - 1];
    gain += Math.max(d, 0); loss += Math.max(-d, 0);
  }
  gain /= period; loss /= period;
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    gain = (gain * (period - 1) + Math.max(d, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-d, 0)) / period;
  }
  return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
}
function atr(candles, period = 14) {
  const trs = [];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i], p = candles[i - 1];
    trs.push(Math.max(c.high - c.low, Math.abs(c.high - p.close), Math.abs(c.low - p.close)));
  }
  const xs = trs.slice(-period);
  return xs.length === period ? xs.reduce((a, b) => a + b, 0) / period : null;
}
function pattern(a, b) {
  const body = Math.abs(b.close - b.open);
  const range = Math.max(b.high - b.low, 1e-9);
  const upper = b.high - Math.max(b.open, b.close);
  const lower = Math.min(b.open, b.close) - b.low;
  if (body / range <= 0.1) return "DOJI";
  if (a.close < a.open && b.close > b.open && b.open <= a.close && b.close >= a.open) return "BULLISH ENGULFING";
  if (a.close > a.open && b.close < b.open && b.open >= a.close && b.close <= a.open) return "BEARISH ENGULFING";
  if (lower >= body * 2 && upper <= body) return "HAMMER CANDIDATE";
  if (upper >= body * 2 && lower <= body) return "SHOOTING STAR CANDIDATE";
  return "NO CLEAR PATTERN";
}
async function fetchJson(path) {
  const res = await fetch(BASE + path, { signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error("Binance Futures HTTP " + res.status);
  return res.json();
}
function parseKlines(raw) {
  const now = Date.now();
  return raw
    .filter(k => Number(k[6]) < now)
    .map(k => ({ openTime: +k[0], closeTime: +k[6], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
}
function analyze(c15, c1h) {
  if (c15.length < 60 || c1h.length < 60) return null;
  const closes = c15.map(c => c.close);
  const hCloses = c1h.map(c => c.close);
  const last = c15.at(-1), prev = c15.at(-2);
  const e20 = ema(closes, 20), e50 = ema(closes, 50);
  const h20 = ema(hCloses, 20), h50 = ema(hCloses, 50);
  const strength = rsi(closes);
  const volAvg = c15.slice(-21, -1).reduce((s, c) => s + c.volume, 0) / 20;
  const volOk = last.volume >= volAvg * 1.1;
  const candle = pattern(prev, last);
  const volatility = atr(c15);
  if (![e20,e50,h20,h50,strength,volatility].every(Number.isFinite) || volatility <= 0) return null;

  const longTrend = last.close > e20 && e20 > e50 && hCloses.at(-1) > h20 && h20 > h50;
  const shortTrend = last.close < e20 && e20 < e50 && hCloses.at(-1) < h20 && h20 < h50;
  const longCandle = last.close > last.open && ["BULLISH ENGULFING","HAMMER CANDIDATE"].includes(candle);
  const shortCandle = last.close < last.open && ["BEARISH ENGULFING","SHOOTING STAR CANDIDATE"].includes(candle);
  const longMomentum = strength >= 50 && strength <= 68;
  const shortMomentum = strength <= 50 && strength >= 32;
  const side = longTrend && longCandle && longMomentum && volOk ? "LONG"
    : shortTrend && shortCandle && shortMomentum && volOk ? "SHORT" : "WAIT";
  if (side === "WAIT") return { side, candle, strength, volOk, close: last.close, candleTime: last.closeTime };
  const risk = volatility * 1.5;
  const entry = last.close;
  const stop = side === "LONG" ? entry - risk : entry + risk;
  const sign = side === "LONG" ? 1 : -1;
  return {
    side, candle, strength, volOk, entry, stop,
    tp1: entry + sign * risk, tp2: entry + sign * risk * 2, tp3: entry + sign * risk * 3,
    candleTime: last.closeTime, risk
  };
}
async function sendTelegram(token, chatId, text) {
  const res = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(9000)
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error("Telegram delivery failed");
}
export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(run(env));
  },
  async fetch() {
    return new Response("FUTURE BTC Signals worker. Scheduled execution only.", { status: 200 });
  }
};
async function run(env) {
  if (!env.BOT_TOKEN || !env.BASIC_CHAT_ID || !env.PREMIUM_CHAT_ID || !env.SIGNAL_STATE) {
    console.error("Missing Telegram secrets or SIGNAL_STATE KV binding.");
    return;
  }
  let raw15, raw1h, prem;
  try {
    [raw15, raw1h, prem] = await Promise.all([
      fetchJson("/fapi/v1/klines?symbol=" + SYMBOL + "&interval=15m&limit=120"),
      fetchJson("/fapi/v1/klines?symbol=" + SYMBOL + "&interval=1h&limit=120"),
      fetchJson("/fapi/v1/premiumIndex?symbol=" + SYMBOL)
    ]);
  } catch (e) {
    console.error("No signal: Futures data unavailable or restricted.", e.message);
    return;
  }
  const c15 = parseKlines(raw15), c1h = parseKlines(raw1h);
  const result = analyze(c15, c1h);
  if (!result) return;
  const candleKey = String(result.candleTime);
  if (await env.SIGNAL_STATE.get("last:" + SYMBOL) === candleKey) return;
  if (result.side === "WAIT") {
    await env.SIGNAL_STATE.put("last:" + SYMBOL, candleKey);
    return;
  }
  const funding = Number(prem.lastFundingRate) * 100;
  const basic = "FUTURE BTC SIGNAL | " + result.side + "\nBTCUSDT · 15m close confirmed\n1h trend confirmed · Candle: " + result.candle + "\nFunding: " + (Number.isFinite(funding) ? funding.toFixed(4) + "%" : "N/A");
  const premium = "FUTURE BTC PREMIUM PLAN\n" + result.side + " · BTCUSDT\nEntry: " + result.entry.toFixed(2) + "\nStop / invalidation: " + result.stop.toFixed(2) + "\nTP1: " + result.tp1.toFixed(2) + "\nTP2: " + result.tp2.toFixed(2) + "\nTP3: " + result.tp3.toFixed(2) + "\nRisk basis: 1.5 × ATR · Targets: 1R / 2R / 3R\n15m candle: " + new Date(result.candleTime).toISOString() + "\n1h trend confirmed · Candle: " + result.candle + " · RSI: " + result.strength.toFixed(1) + "\nFunding: " + (Number.isFinite(funding) ? funding.toFixed(4) + "%" : "N/A") + "\nNo leverage recommendation. Paper/research only; not a trade execution instruction.";
  const deliveryKey = "delivery:" + SYMBOL + ":" + candleKey;
  let delivery = {};
  try {
    delivery = JSON.parse((await env.SIGNAL_STATE.get(deliveryKey)) || "{}");
  } catch {
    delivery = {};
  }
  try {
    if (!delivery.basicSent) {
      await sendTelegram(env.BOT_TOKEN, env.BASIC_CHAT_ID, basic);
      delivery.basicSent = true;
      await env.SIGNAL_STATE.put(deliveryKey, JSON.stringify(delivery), { expirationTtl: 172800 });
    }
    if (!delivery.premiumSent) {
      await sendTelegram(env.BOT_TOKEN, env.PREMIUM_CHAT_ID, premium);
      delivery.premiumSent = true;
      await env.SIGNAL_STATE.put(deliveryKey, JSON.stringify(delivery), { expirationTtl: 172800 });
    }
    await env.SIGNAL_STATE.put("last:" + SYMBOL, candleKey);
  } catch (e) {
    console.error("Telegram delivery incomplete; successful group delivery is checkpointed for retry.", e.message);
  }
}