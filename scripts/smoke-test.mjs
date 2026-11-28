const base = process.env.BASE_URL || 'http://127.0.0.1:3000';
let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('PASS', name); }
  catch (error) { console.error('FAIL', name, '-', error.message); process.exitCode = 1; }
}
async function json(path, options) {
  const response = await fetch(base + path, options);
  const data = await response.json().catch(() => ({}));
  return { response, data };
}
await check('health is paper-only', async () => {
  const { response, data } = await json('/api/health');
  if (!response.ok || data.mode !== 'PAPER_ONLY' || data.liveOrdersEnabled !== false || data.marketSymbol !== 'BTCUSDT') throw new Error(JSON.stringify(data));
});
await check('provider registry has 20 unique slots and no secrets', async () => {
  const { response, data } = await json('/api/providers');
  const names = (data.providers || []).map(p => p.name);
  if (!response.ok || names.length !== 20 || new Set(names).size !== 20 || data.liveCallsEnabled !== false) throw new Error('provider registry contract failed');
  if (data.providers.filter(p => p.adapterAvailable).length !== 19) throw new Error('expected three live adapters');
  if (data.providers.some(p => 'key' in p || 'secret' in p || 'apiKey' in p)) throw new Error('secret field exposed');
});
await check('market feed is typed and spot fallback fails closed', async () => {
  const { response, data } = await json('/api/market');
  if (![200, 503].includes(response.status)) throw new Error('unexpected HTTP ' + response.status);
  if (response.status === 200) {
    if (data.symbol !== 'BTCUSDT' || !['FUTURES', 'SPOT_PROXY'].includes(data.marketType)) throw new Error('invalid market identity');
    if (typeof data.tradeSignalAllowed !== 'boolean') throw new Error('missing trade permission flag');
    if (data.marketType === 'SPOT_PROXY' && data.tradeSignalAllowed !== false) throw new Error('spot fallback incorrectly permits Futures');
  } else if (!data.error) throw new Error('503 response missing JSON error');
});
const candles = Array.from({length:100}, (_, i) => ({close: i < 70 ? 200 - i : 130 + (i - 70) * 2.5}));
await check('backtest rejects invalid capital and fee', async () => {
  for (const body of [{capital:'not-a-number',candles},{capital:10000,fee:'NaN',candles},{capital:10000,fee:0.5,candles},{capital:10000,slippageBps:500,candles}]) {
    const { response } = await json('/api/backtest', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    if (response.status !== 400) throw new Error('expected HTTP 400, got ' + response.status);
  }
});
await check('backtest accepts valid candle input', async () => {
  const { response, data } = await json('/api/backtest', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({capital:10000,fee:0.0004,slippageBps:5,allocationPct:20,direction:'BOTH',candles})});
  if (!response.ok || !Number.isFinite(data.finalEquity) || !Number.isFinite(data.maxDrawdownPct) || data.direction !== 'BOTH' || !Number.isFinite(data.settings?.slippageBps)) throw new Error(JSON.stringify(data));
});
await check('AI consensus requires per-request consent and makes no calls', async () => {
  const { response, data } = await json('/api/ai/consensus', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({allowProviderCalls:false,providers:['Groq','Google Gemini']})});
  if (response.status !== 401 || data.providerCallsMade !== 0 || data.signal !== 'WAIT') throw new Error(JSON.stringify(data));
});
await check('private source files are not web-served', async () => {
  for (const path of ['/.env','/.profile','/app/page.jsx','/node_modules/']) {
    const response = await fetch(base + path);
    if (response.status !== 404) throw new Error(path + ' returned ' + response.status);
  }
});
console.log(`\n${passed}/7 smoke checks passed.`);
if (process.exitCode) process.exit(process.exitCode);
