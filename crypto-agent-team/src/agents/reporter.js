// Reporter agent: portfolio value, P&L and a compounding projection.
export function report(config, market, ledger) {
  const invested = ledger.buys.reduce((s, b) => s + b.usd, 0);
  const rows = Object.entries(ledger.holdings).map(([asset, qty]) => {
    const price = market[asset]?.price ?? 0;
    return { asset, qty, value: qty * price };
  });
  const value = rows.reduce((s, r) => s + r.value, 0);
  const pnl = value - invested;

  // Projection: monthly contribution + assumed staking APY, compounded monthly (no price change assumed).
  const monthly = config.maxMonthlySpendUsd;
  const apy = config.portfolio.reduce((s, p) => s + p.targetWeight * (config.assumedStakingApyPct[p.asset] || 0), 0) / 100;
  let proj = value;
  const projection = [];
  for (let m = 1; m <= 60; m++) {
    proj = proj * (1 + apy / 12) + monthly;
    if (m % 12 === 0) projection.push({ year: m / 12, contributed: invested + monthly * m, value: proj });
  }

  const lines = [
    `# Crypto Agent Team Report — ${new Date().toISOString()}`,
    '',
    `Mode: **${config.mode}** | Invested: $${invested.toFixed(2)} | Value: $${value.toFixed(2)} | P&L: $${pnl.toFixed(2)} (${invested ? ((pnl / invested) * 100).toFixed(2) : '0.00'}%)`,
    '',
    '| Asset | Menge | Wert USD |', '|---|---|---|',
    ...rows.map((r) => `| ${r.asset} | ${r.qty.toFixed(8)} | ${r.value.toFixed(2)} |`),
    '',
    `## Projektion (nur Sparrate + angenommene Staking-Rendite ${(apy * 100).toFixed(2)}% p.a., Kurs konstant)`,
    '| Jahr | Eingezahlt | Wert |', '|---|---|---|',
    ...projection.map((p) => `| ${p.year} | $${p.contributed.toFixed(0)} | $${p.value.toFixed(0)} |`),
    '',
    '_Keine Anlageberatung. Kursverluste bis hin zum Totalverlust sind möglich._',
  ];
  return lines.join('\n');
}
