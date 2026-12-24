// Executor agent: places orders (paper or live) and optional withdrawal to your own wallet.
import { privateCall } from '../exchange.js';

const isLive = (config) => config.mode === 'live' && process.env.LIVE_TRADING_CONFIRMED === 'yes';

export async function execute(config, orders, ledger, log) {
  const live = isLive(config);
  if (config.mode === 'live' && !live) log('executor: mode=live but LIVE_TRADING_CONFIRMED!=yes -> falling back to paper');
  for (const o of orders) {
    const qty = o.usd / o.price;
    if (live) {
      const res = await privateCall('private/create-order', {
        instrument_name: o.instrument, side: 'BUY', type: 'MARKET', notional: o.usd.toFixed(2),
        client_oid: `agent-${Date.now()}-${o.asset}`,
      });
      log(`executor: LIVE buy ${o.asset} $${o.usd} order_id=${res.order_id}`);
    } else {
      log(`executor: PAPER buy ${qty.toFixed(8)} ${o.asset} for $${o.usd} @ ${o.price}`);
    }
    ledger.buys.push({ date: new Date().toISOString(), asset: o.asset, usd: o.usd, qty, price: o.price, live });
    ledger.holdings[o.asset] = (ledger.holdings[o.asset] || 0) + qty;
  }
}

export async function withdrawToWallet(config, ledger, log) {
  const w = config.withdrawal;
  const address = process.env.WALLET_ADDRESS;
  if (!w.enabled) return;
  if (!address) { log('withdraw: WALLET_ADDRESS not set, skipping'); return; }
  const pending = (ledger.holdings[w.asset] || 0) - (ledger.withdrawn[w.asset] || 0);
  if (pending < w.minAmount) { log(`withdraw: ${pending.toFixed(8)} ${w.asset} < min ${w.minAmount}, waiting`); return; }
  const amount = Math.min(pending, w.maxAmountPerRun);
  if (isLive(config)) {
    // Address must already be on the exchange's withdrawal whitelist.
    const res = await privateCall('private/create-withdrawal', {
      currency: w.asset, amount: amount.toFixed(8), address, network_id: w.network,
      client_wid: `agent-${Date.now()}`,
    });
    log(`withdraw: LIVE ${amount.toFixed(8)} ${w.asset} -> wallet (id ${res.id})`);
  } else {
    log(`withdraw: PAPER ${amount.toFixed(8)} ${w.asset} -> wallet`);
  }
  ledger.withdrawn[w.asset] = (ledger.withdrawn[w.asset] || 0) + amount;
  ledger.withdrawals.push({ date: new Date().toISOString(), asset: w.asset, amount });
}
