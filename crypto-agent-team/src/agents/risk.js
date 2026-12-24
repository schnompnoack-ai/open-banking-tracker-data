// Risk agent: hard limits. Has veto power over every order.
export function assessRisk(config, market, analysis, ledger, log) {
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const spentToday = ledger.buys.filter((b) => b.date.startsWith(today)).reduce((s, b) => s + b.usd, 0);
  const spentMonth = ledger.buys.filter((b) => b.date.startsWith(month)).reduce((s, b) => s + b.usd, 0);
  const room = Math.max(0, Math.min(
    config.maxDailySpendUsd - spentToday,
    config.maxMonthlySpendUsd - spentMonth,
  ));
  const { minMultiplier, maxMultiplier, maxSpreadPct, pauseIfDrawdownFromHighPct } = config.risk;

  const orders = [];
  for (const p of config.portfolio) {
    const m = market[p.asset];
    const a = analysis[p.asset];
    const spreadPct = ((m.ask - m.bid) / m.price) * 100;
    if (spreadPct > maxSpreadPct) { log(`risk: VETO ${p.asset} spread ${spreadPct.toFixed(3)}%`); continue; }
    if (a.drawdownPct > pauseIfDrawdownFromHighPct) { log(`risk: VETO ${p.asset} drawdown ${a.drawdownPct.toFixed(1)}%`); continue; }
    const mult = Math.min(maxMultiplier, Math.max(minMultiplier, a.multiplier));
    orders.push({ asset: p.asset, instrument: p.instrument, usd: config.budgetPerRunUsd * p.targetWeight * mult, price: m.ask });
  }
  const total = orders.reduce((s, o) => s + o.usd, 0);
  if (total > room) {
    const scale = room / total;
    orders.forEach((o) => { o.usd *= scale; });
    log(`risk: scaled orders by ${scale.toFixed(2)} (limit room $${room.toFixed(2)})`);
  }
  return orders.filter((o) => o.usd >= 1).map((o) => ({ ...o, usd: Math.round(o.usd * 100) / 100 }));
}
