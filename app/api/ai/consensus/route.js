import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { GET as getMarket } from '../../market/route.js';

export const dynamic = 'force-dynamic';
export const maxDuration = 25;

const DEFINITIONS = {
  'Groq': { key: 'GROQ_API_KEY', model: 'GROQ_MODEL', fallback: 'llama-3.3-70b-versatile', endpoint: 'https://api.groq.com/openai/v1/chat/completions', kind: 'openai' },
  'OpenRouter': { key: 'OPENROUTER_API_KEY', model: 'OPENROUTER_MODEL', fallback: 'openrouter/free', endpoint: 'https://openrouter.ai/api/v1/chat/completions', kind: 'openai' },
  'Google Gemini': { key: 'GEMINI_API_KEY', model: 'GEMINI_MODEL', fallback: 'gemini-2.5-flash', endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/', kind: 'gemini' }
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
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
function parseVote(raw) {
  const clean = String(raw || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  const start = clean.indexOf('{'), end = clean.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('No JSON vote');
  const v = JSON.parse(clean.slice(start, end + 1));
  const direction = String(v.direction || '').toUpperCase();
  const confidence = Number(v.confidence);
  if (!['LONG', 'SHORT', 'WAIT'].includes(direction) || !Number.isFinite(confidence)) throw new Error('Invalid vote');
  return {
    direction, confidence: clamp(confidence, 0, 100),
    entry: Number(v.entry), stopLoss: Number(v.stopLoss), takeProfit: Number(v.takeProfit),
    reason: String(v.reason || '').slice(0, 280)
  };
}
async function askProvider(name, market) {
  const def = DEFINITIONS[name], key = process.env[def.key];
  if (!key) return { provider: name, status: 'NOT_CONFIGURED' };
  const model = process.env[def.model] || def.fallback;
  const system = 'You are an independent BTCUSDT 15-minute market analyst. Use only supplied data. Do not invent missing derivatives data. Return ONLY JSON with direction (LONG, SHORT, WAIT), confidence (0-100), entry, stopLoss, takeProfit, reason. A directional vote requires a valid risk structure: LONG stopLoss < entry < takeProfit; SHORT takeProfit < entry < stopLoss. If data is ambiguous, market source is not verified Futures, or setup is not compelling, return WAIT with confidence 0. Never claim certainty.';
  const payload = {
    symbol: 'BTCUSDT', timeframe: '15m', source: market.source, marketType: market.marketType,
    price: market.price, indicators: market.indicators, derivatives: market.derivatives,
    levels: market.levels, analysis: market.analysis,
    recentCandles: market.candles.slice(-40).map(c => ({ open:c.open, high:c.high, low:c.low, close:c.close, volume:c.volume }))
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    let response, raw;
    if (def.kind === 'gemini') {
      const url = def.endpoint + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
      response = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: JSON.stringify(payload) }] }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } })
      });
      raw = await response.json();
      if (!response.ok) throw new Error('Provider request failed (' + response.status + ')');
      const answer = raw.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n');
      return { provider: name, status: 'VOTED', model, vote: parseVote(answer) };
    }
    response = await fetch(def.endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, signal: controller.signal,
      body: JSON.stringify({ model, temperature: 0.1, max_tokens: 350, messages: [{ role: 'system', content: system }, { role: 'user', content: JSON.stringify(payload) }] })
    });
    raw = await response.json();
    if (!response.ok) throw new Error('Provider request failed (' + response.status + ')');
    const answer = raw.choices?.[0]?.message?.content;
    return { provider: name, status: 'VOTED', model, vote: parseVote(answer) };
  } catch (error) {
    return { provider: name, status: 'ERROR', error: error.name === 'AbortError' ? 'Timed out' : error.message };
  } finally {
    clearTimeout(timer);
  }
}
export async function POST(req) {
  try {
    if (!authorized(req)) return NextResponse.json({ signal: 'WAIT', reason: 'AI consensus access is not configured or the access token is invalid.', providerCallsMade: 0 }, { status: 401 });
    if (rateLimited(req)) return NextResponse.json({ signal: 'WAIT', reason: 'AI consensus rate limit reached. Try again in one minute.', providerCallsMade: 0 }, { status: 429 });
    const body = await req.json();
    if (body.allowProviderCalls !== true) return NextResponse.json({ signal: 'WAIT', reason: 'Explicit per-analysis permission is required before contacting AI providers.', providerCallsMade: 0 }, { status: 403 });
    const selected = [...new Set(Array.isArray(body.providers) ? body.providers.filter(x => ALLOWED.includes(x)) : [])].slice(0, 3);
    if (selected.length < 2) return NextResponse.json({ signal: 'WAIT', reason: 'Select at least two supported independent providers: Groq, Google Gemini, OpenRouter.', providerCallsMade: 0 }, { status: 400 });
    const marketResponse = await getMarket();
    const market = await marketResponse.json();
    if (!marketResponse.ok) return NextResponse.json({ signal: 'WAIT', reason: 'BTC market data is unavailable. No AI analysis was requested.', providerCallsMade: 0 }, { status: 503 });
    if (market.symbol !== 'BTCUSDT' || market.marketType !== 'FUTURES' || market.tradeSignalAllowed !== true) {
      return NextResponse.json({ signal: 'WAIT', reason: 'Verified Binance USDⓈ-M Futures data is unavailable in this hosting region. Spot fallback is not eligible for Futures AI signals.', marketType: market.marketType, source: market.source, providerCallsMade: 0 }, { status: 200 });
    }
    const configured = selected.filter(name => Boolean(process.env[DEFINITIONS[name].key]));
    if (configured.length < 2) {
      return NextResponse.json({ signal: 'WAIT', reason: 'At least two selected provider credentials must be configured in server-side Secret Manager.', configuredProviders: configured, missingProviders: selected.filter(x => !configured.includes(x)), providerCallsMade: 0 }, { status: 424 });
    }
    const results = await Promise.all(configured.map(name => askProvider(name, market)));
    const votes = results.filter(r => r.status === 'VOTED').map(r => ({ ...r, vote: r.vote }));
    const directional = votes.filter(r => r.vote.direction === 'LONG' || r.vote.direction === 'SHORT');
    const longVotes = directional.filter(r => r.vote.direction === 'LONG');
    const shortVotes = directional.filter(r => r.vote.direction === 'SHORT');
    let signal = 'WAIT', confidence = 0, reason = 'Provider votes did not establish a qualified consensus.';
    const majority = Math.ceil(configured.length * 2 / 3);
    const side = longVotes.length >= majority ? longVotes : shortVotes.length >= majority ? shortVotes : [];
    if (side.length >= 2) {
      const avg = side.reduce((sum, r) => sum + r.vote.confidence, 0) / side.length;
      const validRisk = side.every(r => {
        const v = r.vote;
        return [v.entry,v.stopLoss,v.takeProfit].every(Number.isFinite) && v.entry > 0 &&
          (v.direction === 'LONG' ? v.stopLoss < v.entry && v.entry < v.takeProfit : v.takeProfit < v.entry && v.entry < v.stopLoss);
      });
      if (avg >= 75 && validRisk) {
        signal = side[0].vote.direction; confidence = Math.round(avg);
        reason = side.map(r => r.provider + ': ' + r.vote.reason).join(' | ').slice(0, 700);
      } else reason = validRisk ? 'Agreement confidence did not exceed 75%.' : 'Provider risk levels were invalid or inconsistent.';
    }
    return NextResponse.json({
      signal, confidence, reason, symbol: 'BTCUSDT', timeframe: '15m',
      marketSource: market.source, marketType: market.marketType,
      providerCallsMade: configured.length, requiredAgreement: majority,
      votes: results.map(r => r.status === 'VOTED' ? { provider:r.provider, status:r.status, model:r.model, direction:r.vote.direction, confidence:r.vote.confidence, reason:r.vote.reason } : r),
      riskPlans: signal === 'WAIT' ? [] : side.map(r => ({ provider:r.provider, direction:r.vote.direction, entry:r.vote.entry, stopLoss:r.vote.stopLoss, takeProfit:r.vote.takeProfit })),
      disclaimer: 'Model-reported confidence is not statistically calibrated. Paper research only; no order is placed.'
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return NextResponse.json({ signal: 'WAIT', reason: 'Consensus service failed safely: ' + String(error.message || 'unknown error').slice(0, 160), providerCallsMade: 0 }, { status: 400 });
  }
}
