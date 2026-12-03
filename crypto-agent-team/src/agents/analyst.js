// Analyst agent: turns market data into a buy multiplier per asset.
// Classic "value-averaging light": buy more when oversold / below trend, less when overheated.
const sma = (a, n) => a.slice(-n).reduce((s, x) => s + x, 0) / Math.min(n, a.length);

function rsi(closes, n) {
  let gain = 0, loss = 0;
  for (let i = closes.length - n; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    if (d > 0) gain += d; else loss -= d;
  }
  if (loss === 0) return 100;
  return 100 - 100 / (1 + gain / loss);
}

export function analyse(config, market, log) {
  const { rsiPeriod, smaFast, smaSlow } = config.analysis;
  const out = {};
  for (const [asset, m] of Object.entries(market)) {
    const c = m.closes;
    const r = rsi(c, rsiPeriod);
    const fast = sma(c, smaFast);
    const slow = sma(c, smaSlow);
    const ath = Math.max(...c);
    const drawdownPct = (1 - m.price / ath) * 100;
    let mult = 1;
    if (r < 30) mult += 0.3; else if (r > 70) mult -= 0.3;
    if (m.price < slow) mult += 0.2; else if (m.price > slow * 1.3) mult -= 0.2;
    out[asset] = { rsi: r, smaFast: fast, smaSlow: slow, trend: fast > slow ? 'up' : 'down', drawdownPct, multiplier: mult };
    log(`analyst: ${asset} RSI=${r.toFixed(1)} trend=${out[asset].trend} drawdown=${drawdownPct.toFixed(1)}% -> x${mult.toFixed(2)}`);
  }
  return out;
}
