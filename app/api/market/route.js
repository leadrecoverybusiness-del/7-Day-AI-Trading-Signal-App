import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const round = (n, d = 2) => n == null || !Number.isFinite(n) ? null : Number(n.toFixed(d));
function ema(values, period) {
  if (values.length < period) return null;
  const k = 2 / (period + 1);
  let value = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (const n of values.slice(period)) value = n * k + value * (1 - k);
  return value;
}
function rsi(values, period = 14) {
  if (values.length <= period) return null;
  let gain = 0, loss = 0;
  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];
    gain += Math.max(change, 0);
    loss += Math.max(-change, 0);
  }
  gain /= period; loss /= period;
  for (let i = period + 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    gain = (gain * (period - 1) + Math.max(change, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-change, 0)) / period;
  }
  return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
}
async function getJson(url) {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}
function candlePattern(candles) {
  if (candles.length < 2) return 'INSUFFICIENT_DATA';
  const a = candles.at(-2), b = candles.at(-1);
  const body = Math.abs(b.close - b.open);
  const range = Math.max(b.high - b.low, 1e-9);
  const upper = b.high - Math.max(b.open, b.close);
  const lower = Math.min(b.open, b.close) - b.low;
  if (body / range <= 0.1) return 'DOJI';
  if (a.close < a.open && b.close > b.open && b.open <= a.close && b.close >= a.open) return 'BULLISH_ENGULFING';
  if (a.close > a.open && b.close < b.open && b.open >= a.close && b.close <= a.open) return 'BEARISH_ENGULFING';
  if (lower >= body * 2 && upper <= body) return 'HAMMER_CANDIDATE';
  if (upper >= body * 2 && lower <= body) return 'SHOOTING_STAR_CANDIDATE';
  return 'NO_CLEAR_PATTERN';
}
function pivotLevels(candles, price) {
  const lows = [], highs = [];
  const start = Math.max(2, candles.length - 80);
  for (let i = start; i < candles.length - 2; i++) {
    const c = candles[i];
    if (c.low <= candles[i - 1].low && c.low <= candles[i - 2].low && c.low <= candles[i + 1].low && c.low <= candles[i + 2].low) lows.push(c.low);
    if (c.high >= candles[i - 1].high && c.high >= candles[i - 2].high && c.high >= candles[i + 1].high && c.high >= candles[i + 2].high) highs.push(c.high);
  }
  const below = lows.filter(x => x < price).sort((a, b) => b - a);
  const above = highs.filter(x => x > price).sort((a, b) => a - b);
  return { support: round(below[0]), resistance: round(above[0]) };
}
function indicators(candles) {
  const closes = candles.map(c => c.close), last = candles.at(-1);
  const e20 = ema(closes, 20), e50 = ema(closes, 50);
  const macd = ema(closes, 12) - ema(closes, 26);
  const trueRanges = candles.slice(1).map((c, i) => Math.max(c.high - c.low, Math.abs(c.high - candles[i].close), Math.abs(c.low - candles[i].close)));
  const recent = trueRanges.slice(-14);
  const atr = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length);
  const averageVolume = candles.slice(-21, -1).reduce((a, c) => a + c.volume, 0) / 20;
  const strength = rsi(closes);
  return {
    rsi: round(strength), ema20: round(e20), ema50: round(e50), macd: round(macd),
    atr: round(atr), volume: round(last.volume, 4), averageVolume: round(averageVolume, 4),
    trend: last.close > e20 && e20 > e50 ? 'BULLISH' : last.close < e20 && e20 < e50 ? 'BEARISH' : 'MIXED',
    momentum: strength > 55 && macd > 0 ? 'BULLISH' : strength < 45 && macd < 0 ? 'BEARISH' : 'NEUTRAL'
  };
}
export async function GET() {
  let candles, price, source, marketType;
  let derivatives = { fundingRate: null, openInterest: null, markPrice: null };
  try {
    const [raw, premium, oi, ticker] = await Promise.all([
      getJson('https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=15m&limit=120'),
      getJson('https://fapi.binance.com/fapi/v1/premiumIndex?symbol=BTCUSDT'),
      getJson('https://fapi.binance.com/fapi/v1/openInterest?symbol=BTCUSDT'),
      getJson('https://fapi.binance.com/fapi/v1/ticker/price?symbol=BTCUSDT')
    ]);
    candles = raw.map(k => ({ time: k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
    price = +ticker.price; source = 'Binance USDⓈ-M Futures'; marketType = 'FUTURES';
    derivatives = { fundingRate: round(+premium.lastFundingRate * 100, 5), openInterest: round(+oi.openInterest, 3), markPrice: round(+premium.markPrice) };
  } catch (binanceError) {
    try {
      const [raw, ticker] = await Promise.all([
        getJson('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=900'),
        getJson('https://api.exchange.coinbase.com/products/BTC-USD/ticker')
      ]);
      candles = raw.slice(0, 120).reverse().map(k => ({ time: k[0] * 1000, low: +k[1], high: +k[2], open: +k[3], close: +k[4], volume: +k[5] }));
      price = +ticker.price; source = 'Coinbase BTC-USD spot fallback'; marketType = 'SPOT_PROXY';
    } catch (fallbackError) {
      return NextResponse.json({ error: 'Market data unavailable from both sources', binance: binanceError.message, fallback: fallbackError.message, symbol: 'BTCUSDT' }, { status: 503 });
    }
  }
  if (!candles || candles.length < 55 || !Number.isFinite(price) || candles.some(c => ![c.open,c.high,c.low,c.close,c.volume].every(Number.isFinite))) {
    return NextResponse.json({ error: 'Insufficient or invalid market candles', symbol: 'BTCUSDT' }, { status: 503 });
  }
  const ind = indicators(candles), last = candles.at(-1), previous = candles.at(-2);
  const levels = pivotLevels(candles, price);
  const avg = ind.averageVolume;
  return NextResponse.json({
    symbol: 'BTCUSDT', interval: '15m', source, marketType, updatedAt: Date.now(), price,
    candles: candles.slice(-100), indicators: ind, derivatives, levels,
    analysis: {
      trend: ind.trend, momentum: ind.momentum, candlePattern: candlePattern(candles),
      lastClosedCandle: previous.close > previous.open ? 'BULLISH' : previous.close < previous.open ? 'BEARISH' : 'NEUTRAL',
      volumeState: last.volume > avg * 1.5 ? 'HIGH' : last.volume < avg * 0.7 ? 'LOW' : 'NORMAL'
    },
    tradeSignalAllowed: marketType === 'FUTURES',
    notice: marketType === 'SPOT_PROXY'
      ? 'Spot fallback only: futures funding/open interest unavailable. Treat as reference data, not a futures execution signal.'
      : 'Binance Futures public market data.'
  }, { headers: { 'Cache-Control': 'no-store' } });
}
