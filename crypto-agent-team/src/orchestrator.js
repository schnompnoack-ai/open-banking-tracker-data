// Orchestrator: runs the agent team in sequence. Research -> Analyst -> Risk -> Executor -> Reporter.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { research } from './agents/research.js';
import { analyse } from './agents/analyst.js';
import { assessRisk } from './agents/risk.js';
import { execute, withdrawToWallet } from './agents/executor.js';
import { report } from './agents/reporter.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const ledgerPath = path.join(root, 'state', 'ledger.json');
const ledger = fs.existsSync(ledgerPath)
  ? JSON.parse(fs.readFileSync(ledgerPath, 'utf8'))
  : { buys: [], holdings: {}, withdrawn: {}, withdrawals: [] };

const logLines = [];
const log = (msg) => { console.log(msg); logLines.push(`${new Date().toISOString()} ${msg}`); };

const market = await research(config, log);
const analysis = analyse(config, market, log);
const orders = assessRisk(config, market, analysis, ledger, log);
if (!orders.length) log('risk: no orders this run');
await execute(config, orders, ledger, log);
await withdrawToWallet(config, ledger, log);

fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
fs.appendFileSync(path.join(root, 'state', 'run.log'), logLines.join('\n') + '\n');
const md = report(config, market, ledger);
fs.writeFileSync(path.join(root, 'state', 'REPORT.md'), md + '\n');
console.log('\n' + md);
