import {NextResponse} from 'next/server';
function ema(a,p){if(a.length<p)return null;const k=2/(p+1);let x=a.slice(0,p).reduce((s,n)=>s+n,0)/p;for(const n of a.slice(p))x=n*k+x*(1-k);return x}
export async function POST(req){
 try{
  const body=await req.json();const candles=body.candles;
  if(!Array.isArray(candles)||candles.length<60||candles.length>5000) return NextResponse.json({error:'Provide 60 to 5,000 BTC candles.'},{status:400});
  const feeInput=body.fee===undefined ? .0004:Number(body.fee),capitalInput=body.capital===undefined?10000:Number(body.capital);
  if(!Number.isFinite(feeInput)||!Number.isFinite(capitalInput)||feeInput<0||feeInput>.01||capitalInput<100||capitalInput>1e9)return NextResponse.json({error:'Fee must be 0–0.01 and capital must be 100–1,000,000,000.'},{status:400});
  const fee=feeInput,initial=capitalInput;
  const closes=candles.map(c=>Number(c.close));if(closes.some(x=>!Number.isFinite(x)||x<=0))return NextResponse.json({error:'Invalid candle data.'},{status:400});
  let cash=initial,position=null,trades=[],equityPeak=initial,maxDrawdown=0;
  for(let i=50;i<closes.length;i++){
   const fast=ema(closes.slice(0,i+1),20),slow=ema(closes.slice(0,i+1),50),pf=ema(closes.slice(0,i),20),ps=ema(closes.slice(0,i),50),price=closes[i];
   const crossUp=pf<=ps&&fast>slow,crossDown=pf>=ps&&fast<slow;
   if(!position&&crossUp){const qty=cash*.95/price;const cost=qty*price;cash-=cost*(1+fee);position={side:'LONG',entry:price,qty,index:i}}
   if(position&&(crossDown||i===closes.length-1)){const gross=position.qty*price;cash+=gross*(1-fee);trades.push({side:position.side,entry:position.entry,exit:price,pnl:gross*(1-fee)-position.qty*position.entry*(1+fee),bars:i-position.index});position=null}
   const equity=cash+(position?position.qty*price:0);equityPeak=Math.max(equityPeak,equity);maxDrawdown=Math.max(maxDrawdown,(equityPeak-equity)/equityPeak)
  }
  const pnl=cash-initial,wins=trades.filter(t=>t.pnl>0).length,losses=trades.length-wins;
  return NextResponse.json({strategy:'EMA 20/50 bullish crossover, long-only',initialCapital:initial,finalEquity:Number(cash.toFixed(2)),netPnl:Number(pnl.toFixed(2)),returnPct:Number((pnl/initial*100).toFixed(2)),maxDrawdownPct:Number((maxDrawdown*100).toFixed(2)),trades:trades.length,wins,losses,winRatePct:trades.length?Number((wins/trades.length*100).toFixed(1)):0,feeRate:fee,results:trades.slice(-50),warning:'Historical simulation only. Fees are approximated; no funding, slippage, liquidation, latency or future performance is modelled. Not a live signal.'});
 }catch(e){return NextResponse.json({error:e.message||'Backtest failed'},{status:400})}
}
