// Minimal Crypto.com Exchange v1 client (public + signed private calls). No dependencies.
import crypto from 'node:crypto';

const BASE = 'https://api.crypto.com/exchange/v1';

async function call(path, body) {
  const res = await fetch(`${BASE}/${path}`, body
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : undefined);
  const json = await res.json();
  if (json.code !== 0) throw new Error(`${path} failed: code=${json.code} ${json.message || ''}`);
  return json.result;
}

export const getTicker = async (instrument) =>
  (await call(`public/get-tickers?instrument_name=${instrument}`)).data[0];

export const getCandles = async (instrument, timeframe, count) =>
  (await call(`public/get-candlestick?instrument_name=${instrument}&timeframe=${timeframe}&count=${count}`)).data;

// Crypto.com signing: HMAC_SHA256(secret, method + id + api_key + sortedParamString + nonce)
function paramString(obj) {
  if (obj == null) return '';
  if (Array.isArray(obj)) return obj.map(paramString).join('');
  if (typeof obj !== 'object') return String(obj);
  return Object.keys(obj).sort().map((k) => k + paramString(obj[k])).join('');
}

export async function privateCall(method, params = {}) {
  const apiKey = process.env.CDC_API_KEY;
  const secret = process.env.CDC_API_SECRET;
  if (!apiKey || !secret) throw new Error('CDC_API_KEY / CDC_API_SECRET not set');
  const id = Date.now();
  const nonce = Date.now();
  const sig = crypto.createHmac('sha256', secret)
    .update(method + id + apiKey + paramString(params) + nonce).digest('hex');
  return call(method, { id, method, api_key: apiKey, params, nonce, sig });
}
