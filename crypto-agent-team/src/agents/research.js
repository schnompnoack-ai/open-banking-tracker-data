// Research agent: collects live market data for every asset in the portfolio.
import { getTicker, getCandles } from '../exchange.js';

export async function research(config, log) {
  const out = {};
  for (const p of config.portfolio) {
    const t = await getTicker(p.instrument);
    const candles = await getCandles(p.instrument, config.analysis.candleInterval, config.analysis.candleCount);
    const closes = candles.sort((a, b) => a.t - b.t).map((c) => Number(c.c));
    out[p.asset] = {
      price: Number(t.a),
      bid: Number(t.b),
      ask: Number(t.k),
      change24hPct: Number(t.c) * 100,
      high24h: Number(t.h),
      low24h: Number(t.l),
      closes,
    };
    log(`research: ${p.asset} @ ${t.a} (${(Number(t.c) * 100).toFixed(2)}% 24h, ${closes.length} candles)`);
  }
  return out;
}
