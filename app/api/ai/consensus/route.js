import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { GET as getMarket } from '../../market/route.js';

export const dynamic = 'force-dynamic';
export const maxDuration = 25;

const DEFINITIONS = {
  'Groq': { key:'GROQ_API_KEY', model:'GROQ_MODEL', fallback:'llama-3.3-70b-versatile', endpoint:'https://api.groq.com/openai/v1/chat/completions', kind:'openai', role:'Trend, momentum and market structure' },
  'Google Gemini': { key:'GEMINI_API_KEY', model:'GEMINI_MODEL', fallback:'gemini-2.5-flash', endpoint:'https://generativelanguage.googleapis.com/v1beta/models/', kind:'gemini', role:'Candlestick patterns, volatility and risk/reward' },
  'OpenRouter': { key:'OPENROUTER_API_KEY', model:'OPENROUTER_MODEL', fallback:'openrouter/free', endpoint:'https://openrouter.ai/api/v1/chat/completions', kind:'openai', role:'Independent reviewer; challenge unsupported assumptions' },
  'OpenAI': { key:'OPENAI_API_KEY', model:'OPENAI_MODEL', fallback:'gpt-4o-mini', endpoint:'https://api.openai.com/v1/chat/completions', kind:'openai', role:'Indicator alignment and scenario quality' },
  'Anthropic': { key:'ANTHROPIC_API_KEY', model:'ANTHROPIC_MODEL', fallback:'claude-3-5-haiku-latest', endpoint:'https://api.anthropic.com/v1/messages', kind:'anthropic', role:'Risk review and invalidation levels' },
  'DeepSeek': { key:'DEEPSEEK_API_KEY', model:'DEEPSEEK_MODEL', fallback:'deepseek-chat', endpoint:'https://api.deepseek.com/chat/completions', kind:'openai', role:'Price action and trend continuation/reversal' },
  'Mistral': { key:'MISTRAL_API_KEY', model:'MISTRAL_MODEL', fallback:'mistral-small-latest', endpoint:'https://api.mistral.ai/v1/chat/completions', kind:'openai', role:'Momentum and range/breakout conditions' },
  'Together AI': { key:'TOGETHER_API_KEY', model:'TOGETHER_MODEL', fallback:'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo', endpoint:'https://api.together.xyz/v1/chat/completions', kind:'openai', role:'Trend quality and alternative scenarios' },
  'Fireworks': { key:'FIREWORKS_API_KEY', model:'FIREWORKS_MODEL', fallback:'accounts/fireworks/models/llama-v3p1-8b-instruct', endpoint:'https://api.fireworks.ai/inference/v1/chat/completions', kind:'openai', role:'Momentum confirmation and false-breakout risk' },
  'Cerebras': { key:'CEREBRAS_API_KEY', model:'CEREBRAS_MODEL', fallback:'llama3.1-8b', endpoint:'https://api.cerebras.ai/v1/chat/completions', kind:'openai', role:'Fast independent technical cross-check' },
  'Perplexity': { key:'PERPLEXITY_API_KEY', model:'PERPLEXITY_MODEL', fallback:'sonar', endpoint:'https://api.perplexity.ai/chat/completions', kind:'openai', role:'Context check using only supplied facts; do not add external assumptions' },
  'Cohere': { key:'COHERE_API_KEY', model:'COHERE_MODEL', fallback:'command-r7b-12-2024', endpoint:'https://api.cohere.com/v2/chat', kind:'cohere', role:'Counterargument and risk assessment' },
  'AI21': { key:'AI21_API_KEY', model:'AI21_MODEL', fallback:'jamba-mini', endpoint:'https://api.ai21.com/studio/v1/chat/completions', kind:'openai', role:'Volatility and momentum quality' },
  'xAI': { key:'XAI_API_KEY', model:'XAI_MODEL', fallback:'grok-2-latest', endpoint:'https://api.x.ai/v1/chat/completions', kind:'openai', role:'Independent challenger and scenario analysis' },
  'Azure OpenAI': { key:'AZURE_OPENAI_API_KEY', model:'AZURE_OPENAI_DEPLOYMENT', endpointEnv:'AZURE_OPENAI_ENDPOINT', kind:'azure', role:'Risk control and signal invalidation' },
  'Hugging Face': { key:'HUGGINGFACEHUB_API_TOKEN', model:'HUGGINGFACE_MODEL', endpoint:'https://router.huggingface.co/v1/chat/completions', kind:'openai', role:'Independent technical pattern cross-check' },
  'Ollama': { endpointEnv:'OLLAMA_BASE_URL', model:'OLLAMA_MODEL', kind:'local', role:'Local model technical analysis' },
  'LM Studio': { endpointEnv:'LM_STUDIO_BASE_URL', model:'LM_STUDIO_MODEL', kind:'local', role:'Local model independent review' },
  'Custom OpenAI-compatible': { endpointEnv:'CUSTOM_OPENAI_BASE_URL', key:'CUSTOM_OPENAI_API_KEY', model:'CUSTOM_OPENAI_MODEL', kind:'custom', role:'User-defined specialist analysis' }
};
const ALLOWED = Object.keys(DEFINITIONS);
const rateWindows = new Map();
function authorized(req) {
  const expected = process.env.AI_CONSENSUS_ACCESS_TOKEN || '';
  const supplied = req.headers.get('x-ai-access-token') || '';
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected), b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}
function rateLimited(req) {
  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  const now = Date.now(), recent = (rateWindows.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 3) return true;
  recent.push(now); rateWindows.set(ip, recent);
  return false;
}
function modelFor(def) { return process.env[def.model] || def.fallback || ''; }
function endpointFor(def) {
  if (def.kind === 'azure') {
    const base = (process.env[def.endpointEnv] || '').replace(/\/$/, '');
    const deployment = encodeURIComponent(modelFor(def));
    return base + '/openai/deployments/' + deployment + '/chat/completions?api-version=' + encodeURIComponent(process.env.AZURE_OPENAI_API_VERSION || '2024-10-21');
  }
  if (def.kind === 'local' || def.kind === 'custom') {
    const base = (process.env[def.endpointEnv] || '').replace(/\/$/, '');
    if (base.endsWith('/chat/completions')) return base;
    return base.endsWith('/v1') ? base + '/chat/completions' : base + '/v1/chat/completions';
  }
  return def.endpoint;
}
function isConfigured(name) {
  const d = DEFINITIONS[name], e = process.env;
  if (d.kind === 'azure') return Boolean(e.AZURE_OPENAI_API_KEY && e.AZURE_OPENAI_ENDPOINT && e.AZURE_OPENAI_DEPLOYMENT);
  if (d.kind === 'local') return Boolean(e[d.endpointEnv] && e[d.model]);
  if (d.kind === 'custom') return Boolean(e[d.endpointEnv] && e[d.model]);
  return Boolean(e[d.key] && modelFor(d));
}
function parseVote(raw) {
  const clean = String(raw || '').replace(/^\x60\x60\x60(?:json)?\s*/i, '').replace(/\s*\x60\x60\x60$/, '').trim();
  const start = clean.indexOf('{'), end = clean.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('No JSON vote');
  const v = JSON.parse(clean.slice(start, end + 1));
  const direction = String(v.direction || '').toUpperCase();
  const confidence = Number(v.confidence);
  if (!['LONG','SHORT','WAIT'].includes(direction) || !Number.isFinite(confidence)) throw new Error('Invalid vote');
  return { direction, confidence:Math.min(100,Math.max(0,confidence)), entry:Number(v.entry), stopLoss:Number(v.stopLoss), takeProfit:Number(v.takeProfit), reason:String(v.reason || '').slice(0,240) };
}
function answerText(raw, kind) {
  if (kind === 'gemini') return raw.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('\n') || '';
  if (kind === 'anthropic') return raw.content?.map(p=>p.text||'').join('\n') || '';
  if (kind === 'cohere') return raw.message?.content?.map(p=>p.text||'').join('\n') || '';
  const c = raw.choices?.[0]?.message?.content;
  return Array.isArray(c) ? c.map(p=>p.text||'').join('\n') : (c || '');
}
async function askProvider(name, market) {
  const d = DEFINITIONS[name], key = d.key ? process.env[d.key] : '';
  const model = modelFor(d), endpoint = endpointFor(d);
  const system = 'You are an independent BTCUSDT 15-minute market analyst. Your assigned analysis focus is: ' + d.role + '. Analyze that focus independently, but return one final direction vote. Use only supplied data. Never invent missing funding, open interest, liquidation or sentiment data. Return ONLY JSON with direction (LONG, SHORT, WAIT), confidence (0-100), entry, stopLoss, takeProfit, reason. A directional vote requires valid risk structure: LONG stopLoss < entry < takeProfit; SHORT takeProfit < entry < stopLoss. If data is ambiguous or setup is weak, return WAIT with confidence 0. Never claim certainty.';
  const payload = {
    symbol:'BTCUSDT', timeframe:'15m', source:market.source, marketType:market.marketType,
    price:market.price, indicators:market.indicators, derivatives:market.derivatives,
    levels:market.levels, analysis:market.analysis,
    recentCandles:market.candles.slice(-40).map(c=>({open:c.open,high:c.high,low:c.low,close:c.close,volume:c.volume}))
  };
  const controller = new AbortController(), timer = setTimeout(()=>controller.abort(),12000);
  try {
    let response, raw;
    if (d.kind === 'gemini') {
      const url = endpoint + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
      response = await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:JSON.stringify(payload)}]}],generationConfig:{temperature:0.1,responseMimeType:'application/json'}})});
    } else if (d.kind === 'anthropic') {
      response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},signal:controller.signal,body:JSON.stringify({model,max_tokens:350,temperature:0.1,system,messages:[{role:'user',content:JSON.stringify(payload)}]})});
    } else if (d.kind === 'cohere') {
      response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},signal:controller.signal,body:JSON.stringify({model,temperature:0.1,max_tokens:350,messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(payload)}]})});
    } else {
      const headers = {'Content-Type':'application/json'};
      if (d.kind === 'azure') headers['api-key'] = key;
      else if (key) headers.Authorization = 'Bearer ' + key;
      response = await fetch(endpoint,{method:'POST',headers,signal:controller.signal,body:JSON.stringify({model,temperature:0.1,max_tokens:350,messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(payload)}]})});
    }
    raw = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error('Provider request failed (' + response.status + ')');
    return {provider:name,status:'VOTED',model,vote:parseVote(answerText(raw,d.kind))};
  } catch (error) {
    return {provider:name,status:'ERROR',error:error.name==='AbortError'?'Timed out':String(error.message||'Provider error').slice(0,120)};
  } finally { clearTimeout(timer); }
}
export async function POST(req) {
  try {
    if (!authorized(req)) return NextResponse.json({signal:'WAIT',reason:'AI consensus access is not configured or the access token is invalid.',providerCallsMade:0},{status:401});
    if (rateLimited(req)) return NextResponse.json({signal:'WAIT',reason:'AI consensus rate limit reached. Try again in one minute.',providerCallsMade:0},{status:429});
    const body = await req.json();
    if (body.allowProviderCalls !== true) return NextResponse.json({signal:'WAIT',reason:'Explicit per-analysis permission is required before contacting AI providers.',providerCallsMade:0},{status:403});
    const selected = [...new Set(Array.isArray(body.providers)?body.providers.filter(x=>ALLOWED.includes(x)):[])].slice(0,20);
    if (selected.length < 2) return NextResponse.json({signal:'WAIT',reason:'Select at least two supported independent providers.',providerCallsMade:0},{status:400});
    const marketResponse = await getMarket(), market = await marketResponse.json();
    if (!marketResponse.ok) return NextResponse.json({signal:'WAIT',reason:'BTC market data is unavailable. No AI analysis was requested.',providerCallsMade:0},{status:503});
    if (market.symbol!=='BTCUSDT' || market.marketType!=='FUTURES' || market.tradeSignalAllowed!==true) {
      return NextResponse.json({signal:'WAIT',reason:'Verified Binance USDⓈ-M Futures data is unavailable in this hosting region. Spot fallback is not eligible for Futures AI signals.',marketType:market.marketType,source:market.source,providerCallsMade:0},{status:200});
    }
    const configured = selected.filter(isConfigured);
    if (configured.length < 2) return NextResponse.json({signal:'WAIT',reason:'At least two selected provider credentials/endpoints must be configured in server-side Secret Manager.',configuredProviders:configured,missingProviders:selected.filter(x=>!configured.includes(x)),providerCallsMade:0},{status:424});
    const results = await Promise.all(configured.map(name=>askProvider(name,market)));
    const votes = results.filter(r=>r.status==='VOTED');
    const longVotes = votes.filter(r=>r.vote.direction==='LONG'), shortVotes = votes.filter(r=>r.vote.direction==='SHORT');
    const requiredAgreement = Math.ceil(configured.length * 2 / 3);
    let signal='WAIT', confidence=0, reason='Provider votes did not establish a qualified consensus.';
    const side = longVotes.length >= requiredAgreement ? longVotes : shortVotes.length >= requiredAgreement ? shortVotes : [];
    if (side.length >= requiredAgreement) {
      const average = side.reduce((sum,r)=>sum+r.vote.confidence,0)/side.length;
      const validRisk = side.every(r=>[r.vote.entry,r.vote.stopLoss,r.vote.takeProfit].every(Number.isFinite) && r.vote.entry>0 &&
        (r.vote.direction==='LONG' ? r.vote.stopLoss<r.vote.entry && r.vote.entry<r.vote.takeProfit : r.vote.takeProfit<r.vote.entry && r.vote.entry<r.vote.stopLoss));
      if (average >= 75 && validRisk) { signal=side[0].vote.direction; confidence=Math.round(average); reason=side.map(r=>r.provider+': '+r.vote.reason).join(' | ').slice(0,700); }
      else reason=validRisk?'Agreement confidence did not exceed 75%.':'Provider risk levels were invalid or inconsistent.';
    }
    return NextResponse.json({
      signal,confidence,reason,symbol:'BTCUSDT',timeframe:'15m',marketSource:market.source,marketType:market.marketType,
      providerCallsMade:configured.length,requiredAgreement,
      votes:results.map(r=>r.status==='VOTED'?{provider:r.provider,status:r.status,model:r.model,direction:r.vote.direction,confidence:r.vote.confidence,reason:r.vote.reason}:r),
      riskPlans:signal==='WAIT'?[]:side.map(r=>({provider:r.provider,direction:r.vote.direction,entry:r.vote.entry,stopLoss:r.vote.stopLoss,takeProfit:r.vote.takeProfit})),
      disclaimer:'Model-reported confidence is not statistically calibrated. Paper research only; no order is placed.'
    },{headers:{'Cache-Control':'no-store'}});
  } catch (error) {
    return NextResponse.json({signal:'WAIT',reason:'Consensus service failed safely: '+String(error.message||'unknown error').slice(0,160),providerCallsMade:0},{status:400});
  }
}
