import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
const BASE = 'https://fapi.binance.com';
async function get(path) {
  const response = await fetch(BASE + path, { cache: 'no-store', signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error('Binance public API returned ' + response.status);
  return response.json();
}
function ema(values, period) {
  if (values.length < period) return null;
  const k = 2 / (period + 1);
  let value = values.slice(0, period).reduce((a,b)=>a+b,0) / period;
  for (const n of values.slice(period)) value = n * k + value * (1-k);
  return value;
}
function rsi(values, period=14) {
  if (values.length <= period) return null;
  let gains=0, losses=0;
  for(let i=1;i<=period;i++){const d=values[i]-values[i-1]; if(d>0) gains+=d; else losses-=d;}
  let avgGain=gains/period, avgLoss=losses/period;
  for(let i=period+1;i<values.length;i++){const d=values[i]-values[i-1]; avgGain=(avgGain*(period-1)+Math.max(d,0))/period; avgLoss=(avgLoss*(period-1)+Math.max(-d,0))/period;}
  return avgLoss===0?100:100-(100/(1+avgGain/avgLoss));
}
function round(n,d=2){return n==null?null:Number(n.toFixed(d));}
export async function GET() {
  try {
    const [raw, premium, oi, ticker] = await Promise.all([
      get('/fapi/v1/klines?symbol=BTCUSDT&interval=15m&limit=120'),
      get('/fapi/v1/premiumIndex?symbol=BTCUSDT'),
      get('/fapi/v1/openInterest?symbol=BTCUSDT'),
      get('/fapi/v1/ticker/price?symbol=BTCUSDT')
    ]);
    const candles=raw.map(k=>({time:k[0],open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5],closed:k[6]<Date.now()}));
    const closes=candles.map(c=>c.close), last=candles.at(-1);
    const fast=ema(closes,12), slow=ema(closes,26), priorFast=ema(closes.slice(0,-1),12), priorSlow=ema(closes.slice(0,-1),26);
    const macd=fast!=null&&slow!=null?fast-slow:null;
    const signalLine=ema(closes.map((_,i)=>{const a=ema(closes.slice(0,i+1),12),b=ema(closes.slice(0,i+1),26);return a!=null&&b!=null?a-b:0;}).slice(25),9);
    const tr=candles.slice(1).map((c,i)=>Math.max(c.high-c.low,Math.abs(c.high-candles[i].close),Math.abs(c.low-candles[i].close)));
    const atr=tr.slice(-14).reduce((a,b)=>a+b,0)/Math.min(14,tr.length);
    const avgVol=candles.slice(-21,-1).reduce((a,c)=>a+c.volume,0)/20;
    const ema20=ema(closes,20), ema50=ema(closes,50), r=rsi(closes);
    const trend=last.close>ema20&&ema20>ema50?'BULLISH':last.close<ema20&&ema20<ema50?'BEARISH':'MIXED';
    const momentum=r!=null&&r>55&&macd>0?'BULLISH':r!=null&&r<45&&macd<0?'BEARISH':'NEUTRAL';
    const lastClosed=candles.at(-2);
    const candleBias=lastClosed.close>lastClosed.open?'BULLISH':lastClosed.close<lastClosed.open?'BEARISH':'NEUTRAL';
    const checks=[trend==='BULLISH'&&momentum==='BULLISH',trend==='BEARISH'&&momentum==='BEARISH'];
    const agreement=checks.some(Boolean);
    return NextResponse.json({
      source:'Binance USDⓈ-M public market data',symbol:'BTCUSDT',interval:'15m',updatedAt:Date.now(),
      price:+ticker.price, candles:candles.slice(-60), indicators:{rsi:round(r),ema20:round(ema20,2),ema50:round(ema50,2),macd:round(macd,2),macdSignal:round(signalLine,2),atr:round(atr,2),volume:round(last.volume,4),averageVolume:round(avgVol,4)},
      derivatives:{fundingRate:round(+premium.lastFundingRate*100,5),openInterest:round(+oi.openInterest,3),markPrice:round(+premium.markPrice,2)},
      analysis:{trend,momentum,lastClosedCandle:candleBias,volumeState:last.volume>avgVol*1.5?'HIGH':last.volume<avgVol*.7?'LOW':'NORMAL',cross:priorFast!=null&&priorSlow!=null&&priorFast<=priorSlow&&fast>slow?'BULLISH_CROSS':priorFast!=null&&priorSlow!=null&&priorFast>=priorSlow&&fast<slow?'BEARISH_CROSS':'NONE'},
      disclaimer:'Public market data only. Indicators are descriptive, not a guaranteed prediction. No orders are placed.'
    },{headers:{'Cache-Control':'no-store'}});
  } catch(error) {
    return NextResponse.json({error:'Market data temporarily unavailable',detail:error.message,source:'Binance public API',symbol:'BTCUSDT'}, {status:503});
  }
}
