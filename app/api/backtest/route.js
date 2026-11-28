import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
function ema(values, period) {
  if (values.length < period) return null;
  const k = 2 / (period + 1);
  let value = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (const n of values.slice(period)) value = n * k + value * (1 - k);
  return value;
}
function rsi(values, period = 14) {
  if (values.length <= period) return 50;
  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const d = values[i] - values[i - 1];
    gains += Math.max(0, d); losses += Math.max(0, -d);
  }
  let avgGain = gains / period, avgLoss = losses / period;
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(0, d)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(0, -d)) / period;
  }
  return avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
}
const n = (v, fallback) => v === undefined ? fallback : Number(v);
export async function POST(req) {
  try {
    const body = await req.json();
    const candles = body.candles;
    if (!Array.isArray(candles) || candles.length < 60 || candles.length > 5000) {
      return NextResponse.json({ error: 'Provide 60 to 5,000 BTC candles.' }, { status: 400 });
    }
    const fee = n(body.fee, 0.0004), capital = n(body.capital, 10000);
    const slippageBps = n(body.slippageBps, 5), allocationPct = n(body.allocationPct, 20);
    const stopLossPct = n(body.stopLossPct, 2), takeProfitPct = n(body.takeProfitPct, 4);
    const direction = String(body.direction || 'BOTH').toUpperCase();
    if (![fee,capital,slippageBps,allocationPct,stopLossPct,takeProfitPct].every(Number.isFinite) ||
      fee < 0 || fee > .01 || capital < 100 || capital > 1e9 ||
      slippageBps < 0 || slippageBps > 100 || allocationPct < 1 || allocationPct > 100 ||
      stopLossPct < 0 || stopLossPct > 50 || takeProfitPct < 0 || takeProfitPct > 100 ||
      !['LONG','SHORT','BOTH'].includes(direction)) {
      return NextResponse.json({ error: 'Invalid settings. Fee 0–1%, capital 100–1bn, slippage 0–100 bps, allocation 1–100%, stop 0–50%, target 0–100%, direction LONG/SHORT/BOTH.' }, { status: 400 });
    }
    const closes = candles.map(c => Number(c?.close));
    if (closes.some(x => !Number.isFinite(x) || x <= 0)) return NextResponse.json({ error: 'Invalid candle close values.' }, { status: 400 });
    const slip = slippageBps / 10000;
    let cash = capital, position = null, peak = capital, maxDrawdown = 0;
    const trades = [];
    function open(side, marketPrice, index) {
      const entry = marketPrice * (side === 'LONG' ? 1 + slip : 1 - slip);
      const notional = cash * allocationPct / 100;
      const qty = notional / entry;
      position = { side, entry, qty, entryFee: entry * qty * fee, index };
    }
    function close(marketPrice, index, reason) {
      const exit = marketPrice * (position.side === 'LONG' ? 1 - slip : 1 + slip);
      const gross = (position.side === 'LONG' ? exit - position.entry : position.entry - exit) * position.qty;
      const exitFee = exit * position.qty * fee;
      const totalFees = position.entryFee + exitFee;
      const pnl = gross - totalFees;
      cash += pnl;
      trades.push({
        side: position.side, entry: Number(position.entry.toFixed(4)), exit: Number(exit.toFixed(4)),
        grossPnl: Number(gross.toFixed(2)), fees: Number(totalFees.toFixed(2)),
        pnl: Number(pnl.toFixed(2)), bars: index - position.index, exitReason: reason
      });
      position = null;
    }
    for (let i = 50; i < closes.length; i++) {
      const fastNow = ema(closes.slice(0, i + 1), 20), slowNow = ema(closes.slice(0, i + 1), 50);
      const fastPrev = ema(closes.slice(0, i), 20), slowPrev = ema(closes.slice(0, i), 50);
      const price = closes[i], crossUp = fastPrev <= slowPrev && fastNow > slowNow;
      const crossDown = fastPrev >= slowPrev && fastNow < slowNow;
      let exited = false;
      if (position) {
        const stopHit = stopLossPct > 0 && (position.side === 'LONG' ? price <= position.entry * (1 - stopLossPct / 100) : price >= position.entry * (1 + stopLossPct / 100));
        const targetHit = takeProfitPct > 0 && (position.side === 'LONG' ? price >= position.entry * (1 + takeProfitPct / 100) : price <= position.entry * (1 - takeProfitPct / 100));
        const reverse = position.side === 'LONG' ? crossDown : crossUp;
        if (stopHit || targetHit || reverse || i === closes.length - 1) {
          close(price, i, stopHit ? 'STOP' : targetHit ? 'TARGET' : reverse ? 'EMA_CROSS' : 'END_OF_DATA');
          exited = true;
        }
      }
      if (!position && !exited && i < closes.length - 1) {
        if (crossUp && (direction === 'LONG' || direction === 'BOTH')) open('LONG', price, i);
        else if (crossDown && (direction === 'SHORT' || direction === 'BOTH')) open('SHORT', price, i);
      }
      let equity = cash;
      if (position) {
        const unrealized = (position.side === 'LONG' ? price - position.entry : position.entry - price) * position.qty;
        const estimatedExitFee = price * position.qty * fee;
        equity += unrealized - position.entryFee - estimatedExitFee;
      }
      peak = Math.max(peak, equity);
      if (peak > 0) maxDrawdown = Math.max(maxDrawdown, (peak - equity) / peak);
    }
    if (position) close(closes.at(-1), closes.length - 1, 'END_OF_DATA');
    const netPnl = cash - capital, wins = trades.filter(t => t.pnl > 0).length;
    return NextResponse.json({
      strategy: 'EMA 20/50 crossover with close-based stop/target; long, short or both',
      direction, initialCapital: capital, finalEquity: Number(cash.toFixed(2)),
      netPnl: Number(netPnl.toFixed(2)), returnPct: Number((netPnl / capital * 100).toFixed(2)),
      maxDrawdownPct: Number((maxDrawdown * 100).toFixed(2)), trades: trades.length,
      wins, losses: trades.length - wins, winRatePct: trades.length ? Number((wins / trades.length * 100).toFixed(1)) : 0,
      settings: { feeRate: fee, slippageBps, allocationPct, stopLossPct, takeProfitPct },
      results: trades.slice(-100),
      warning: 'Close-price simulation only. Stop/target fills use candle closes, not intrabar highs/lows. No funding, liquidation, latency, partial fills, exchange outages or walk-forward validation are modelled. Past results do not predict future returns.'
    });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Backtest failed' }, { status: 400 });
  }
}
