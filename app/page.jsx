'use client';

import { useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Bot, CandlestickChart, CircleDollarSign, Clock3, Gauge, Layers3, ShieldCheck, SlidersHorizontal, Wallet } from 'lucide-react';

const modules = [
  ['Market structure', 'Trend, swing highs/lows and key levels'],
  ['Momentum', 'RSI, MACD and EMA alignment'],
  ['Volume & volatility', 'Volume profile and ATR context'],
  ['Derivatives', 'Funding rate and open interest'],
  ['Liquidity', 'Liquidation clusters and sweep detection'],
  ['Strategy history', 'Historical setup performance']
];

export default function Home() {
  const [tab, setTab] = useState('Overview');
  const [paper, setPaper] = useState(true);
  const [apis, setApis] = useState(1);
  const [symbol] = useState('BTCUSDT');
  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brandmark">F</div><div><b>FUTURE</b><small>TRADING F.M</small></div></div>
      <div className="workspace-label">WORKSPACE</div>
      {['Overview','Market analysis','AI API manager','Paper trading','Strategy lab','Risk controls'].map((item,i)=><button key={item} onClick={()=>setTab(item)} className={'nav '+(tab===item?'active':'')}><span>{[<Gauge/>,<CandlestickChart/>,<Bot/>,<Wallet/>,<Layers3/>,<ShieldCheck/>][i]}</span>{item}</button>)}
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span><b>Safety mode active</b><small>No live orders enabled</small></span></div><small className="version">BUILD 0.1.0 · PAPER ONLY</small></div>
    </aside>
    <section className="main">
      <header className="topbar"><div><span className="crumb">Workspace</span><span className="slash">/</span><b>{tab}</b></div><div className="topright"><span className="status-dot"/> SYSTEM READY <span className="avatar">FM</span></div></header>
      <div className="content">
        <div className="heading"><div><div className="eyebrow">BTC USDT-M FUTURES INTELLIGENCE</div><h1>{tab === 'Overview' ? 'Trading command center' : tab}</h1><p>One market. Multiple analytical engines. One evidence-based decision.</p></div><div className="paper-tag"><ShieldCheck size={16}/> PAPER MODE <span>ON</span></div></div>
        <div className="notice"><ShieldCheck size={18}/><span><b>Protected environment</b> — public market data and simulated trading only. Live orders are disabled.</span></div>
        <div className="metrics">
          <div className="metric"><div className="metric-label">ACTIVE MARKET <CandlestickChart size={16}/></div><strong>BTC / USDT</strong><small>Binance USDⓈ-M · {symbol}</small></div>
          <div className="metric"><div className="metric-label">AI ENGINES <Bot size={16}/></div><strong>{apis} <em>/ 20</em></strong><small>Configured for analysis</small></div>
          <div className="metric"><div className="metric-label">EXECUTION MODE <ShieldCheck size={16}/></div><strong>Paper only</strong><small>No exchange order permissions</small></div>
          <div className="metric"><div className="metric-label">SIGNAL STATUS <Activity size={16}/></div><strong className="muted">WAIT</strong><small>No verified live feed connected</small></div>
        </div>
        <div className="grid-main">
          <section className="panel chart-panel"><div className="panel-head"><div><h2>Market overview</h2><p>BTCUSDT · 15-minute decision timeframe</p></div><span className="live-label"><i/> DATA NOT CONNECTED</span></div><div className="chart-empty"><div className="chart-icon"><CandlestickChart size={28}/></div><b>Market feed not connected</b><p>Connect a public Binance market-data feed to display live candles, indicators and price levels.</p><button className="outline" onClick={()=>setTab('Market analysis')}>Open market analysis</button></div><div className="chart-foot"><span><Clock3 size={14}/> 15m primary timeframe</span><span>BTC only</span></div></section>
          <section className="panel decision"><div className="panel-head"><div><h2>AI consensus</h2><p>Combined analytical assessment</p></div><Bot size={19}/></div><div className="wait-circle"><span>WAIT</span><small>NO SIGNAL</small></div><p className="decision-copy">A trade decision will appear only after market data and analysis checks are available.</p><div className="decision-row"><span>Confidence threshold</span><b>Above 75%</b></div><div className="decision-row"><span>Leverage policy</span><b>20x–120x requested*</b></div><small className="risk-note">*High leverage can cause rapid liquidation. This is a configured preference, not a recommendation.</small></section>
        </div>
        <section className="panel engines"><div className="panel-head"><div><h2>Analysis engines</h2><p>Independent modules contribute evidence to the final consensus.</p></div><button className="text-button" onClick={()=>setTab('AI API manager')}>Manage AI APIs →</button></div><div className="engine-grid">{modules.map((m,i)=><div className="engine" key={m[0]}><span className="engine-number">0{i+1}</span><div><b>{m[0]}</b><small>{m[1]}</small></div><span className="pending">PENDING</span></div>)}</div></section>
        <section className="panel api-panel"><div className="panel-head"><div><h2>AI API manager</h2><p>Add analysis providers; keys will be handled server-side and never placed in source code.</p></div><SlidersHorizontal size={18}/></div><div className="api-controls"><div><b>Analysis providers</b><small>Choose how many providers to configure (maximum 20).</small></div><div className="stepper"><button onClick={()=>setApis(Math.max(1,apis-1))}>−</button><strong>{apis}</strong><button onClick={()=>setApis(Math.min(20,apis+1))}>+</button></div></div><div className="api-foot"><span><CircleDollarSign size={15}/> Paid API calls require explicit approval.</span><button className="outline" onClick={()=>setTab('AI API manager')}>Configure providers</button></div></section>
        <footer>FUTURE TRADING F.M <span>Educational software · Paper trading only · Not financial advice</span></footer>
      </div>
    </section>
  </main>;
}
