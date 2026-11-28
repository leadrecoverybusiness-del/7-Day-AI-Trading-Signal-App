import { NextResponse } from 'next/server';
export const dynamic='force-dynamic';
const round=(n,d=2)=>n==null?null:Number(n.toFixed(d));
function ema(v,p){if(v.length<p)return null;const k=2/(p+1);let x=v.slice(0,p).reduce((a,b)=>a+b,0)/p;for(const n of v.slice(p))x=n*k+x*(1-k);return x}
function rsi(v,p=14){if(v.length<=p)return null;let g=0,l=0;for(let i=1;i<=p;i++){const d=v[i]-v[i-1];g+=Math.max(d,0);l+=Math.max(-d,0)}g/=p;l/=p;for(let i=p+1;i<v.length;i++){const d=v[i]-v[i-1];g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p}return l===0?100:100-100/(1+g/l)}
async function get(url){const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}
function indicators(c){const cl=c.map(x=>x.close),last=c.at(-1),e20=ema(cl,20),e50=ema(cl,50),e12=ema(cl,12),e26=ema(cl,26),macd=e12-e26;const trs=c.slice(1).map((x,i)=>Math.max(x.high-x.low,Math.abs(x.high-c[i].close),Math.abs(x.low-c[i].close)));const atr=trs.slice(-14).reduce((a,b)=>a+b,0)/Math.min(14,trs.length);const avg=c.slice(-21,-1).reduce((a,x)=>a+x.volume,0)/20;const r=rsi(cl);return {rsi:round(r),ema20:round(e20),ema50:round(e50),macd:round(macd),atr:round(atr),volume:round(last.volume,4),averageVolume:round(avg,4),trend:last.close>e20&&e20>e50?'BULLISH':last.close<e20&&e20<e50?'BEARISH':'MIXED',momentum:r>55&&macd>0?'BULLISH':r<45&&macd<0?'BEARISH':'NEUTRAL'}}
export async function GET(){
 let candles,price,source,marketType,derivatives={fundingRate:null,openInterest:null,markPrice:null};
 try{
  const [raw,premium,oi,ticker]=await Promise.all([get('https://fapi.binance.com/fapi/v1/klines?symbol=BTCUSDT&interval=15m&limit=120'),get('https://fapi.binance.com/fapi/v1/premiumIndex?symbol=BTCUSDT'),get('https://fapi.binance.com/fapi/v1/openInterest?symbol=BTCUSDT'),get('https://fapi.binance.com/fapi/v1/ticker/price?symbol=BTCUSDT')]);
  candles=raw.map(k=>({time:k[0],open:+k[1],high:+k[2],low:+k[3],close:+k[4],volume:+k[5]}));price=+ticker.price;source='Binance USDⓈ-M Futures';marketType='FUTURES';derivatives={fundingRate:round(+premium.lastFundingRate*100,5),openInterest:round(+oi.openInterest,3),markPrice:round(+premium.markPrice)};
 }catch(binanceError){
  try{
   const [raw,ticker]=await Promise.all([get('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=900'),get('https://api.exchange.coinbase.com/products/BTC-USD/ticker')]);
   candles=raw.slice(0,120).reverse().map(k=>({time:k[0]*1000,low:+k[1],high:+k[2],open:+k[3],close:+k[4],volume:+k[5]}));price=+ticker.price;source='Coinbase BTC-USD spot fallback';marketType='SPOT_PROXY';
  }catch(fallbackError){return NextResponse.json({error:'Market data unavailable from both sources',binance:binanceError.message,fallback:fallbackError.message,symbol:'BTCUSDT'}, {status:503})}
 }
 if(!candles||candles.length<55||!Number.isFinite(price))return NextResponse.json({error:'Insufficient market candles',symbol:'BTCUSDT'},{status:503});
 const ind=indicators(candles),last=candles.at(-1),prev=candles.at(-2),avg=ind.averageVolume;
 return NextResponse.json({symbol:'BTCUSDT',interval:'15m',source,marketType,updatedAt:Date.now(),price,candles:candles.slice(-100),indicators:ind,derivatives,analysis:{trend:ind.trend,momentum:ind.momentum,lastClosedCandle:prev.close>prev.open?'BULLISH':prev.close<prev.open?'BEARISH':'NEUTRAL',volumeState:last.volume>avg*1.5?'HIGH':last.volume<avg*.7?'LOW':'NORMAL'},tradeSignalAllowed:marketType==='FUTURES',notice:marketType==='SPOT_PROXY'?'Spot fallback only: futures funding/open interest unavailable. Treat as reference data, not a futures execution signal.':'Binance Futures public market data.'},{headers:{'Cache-Control':'no-store'}});
}
