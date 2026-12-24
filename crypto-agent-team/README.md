# Crypto Agent Team

Ein autonomes Agenten-Team, das täglich einen kleinen Betrag in Krypto investiert (Sparplan / DCA),
Gewinne im Bestand lässt (Reinvestition) und das Ergebnis optional regelmäßig auf deine eigene Wallet überträgt.

## Ehrlich vorweg
- **Das System erzeugt kein Geld aus dem Nichts.** Jeder Euro, der investiert wird, kommt von deinem Börsenkonto.
  „Zinsen“ gibt es nur über Staking (BTC: keine, ETH: ca. 2–4 % p.a.) und über Kursgewinne, die auch Kursverluste sein können.
- Angebote, die „automatisch Krypto verdienen“ versprechen (Airdrop-Farming-Bots, Tasks-for-Crypto, garantierte Renditen), sind fast immer Betrug.
- Standard ist **Paper-Modus**: Es wird nichts gekauft und nichts überwiesen, nur simuliert.

## Das Team
| Agent | Aufgabe |
|---|---|
| Research | Holt Live-Kurse und 120 Tageskerzen von der Crypto.com Exchange (öffentliche API) |
| Analyst | RSI, gleitende Durchschnitte, Abstand zum Hoch → Kauf-Multiplikator (mehr kaufen wenn günstig, weniger wenn überhitzt) |
| Risk | Veto-Recht: Tages-/Monatslimit, Spread-Check, Pause bei extremem Absturz |
| Executor | Kauft (Paper oder Live), überträgt ab Mindestmenge auf deine Wallet |
| Reporter | Bestand, Gewinn/Verlust, 5-Jahres-Projektion → `state/REPORT.md` |

Ablauf: `Research → Analyst → Risk → Executor → Reporter`, täglich per GitHub Actions
(`.github/workflows/crypto-agent-team.yml`). Ledger und Report werden nach jedem Lauf committet.

## Lokal starten
```bash
cd crypto-agent-team
node src/orchestrator.js
```

## Live schalten (nur wenn du es wirklich willst)
1. Crypto.com Exchange: API-Key anlegen, **nur Trade-Recht**; Withdrawal-Recht nur, wenn du Auszahlungen willst.
   IP-Whitelist und **Auszahlungs-Adress-Whitelist** aktivieren.
2. GitHub → Settings → Secrets: `CDC_API_KEY`, `CDC_API_SECRET`, optional `WALLET_ADDRESS`.
3. GitHub → Settings → Variables: `LIVE_TRADING_CONFIRMED=yes`.
4. In `config.json`: `"mode": "live"`, Beträge prüfen; für Auszahlungen `"withdrawal.enabled": true`.

Beide Schalter (`mode` **und** `LIVE_TRADING_CONFIRMED`) müssen gesetzt sein, sonst bleibt alles Paper.

## Einstellungen (`config.json`)
- `budgetPerRunUsd` – Basisbetrag pro Lauf (Standard 10 $)
- `maxDailySpendUsd` / `maxMonthlySpendUsd` – harte Obergrenzen
- `portfolio` – Assets und Gewichtung (Standard 60 % BTC / 40 % ETH)
- `withdrawal` – ab welcher Menge auf die Wallet übertragen wird (Gebühren beachten: kleine Auszahlungen fressen Rendite)

_Keine Anlageberatung. Totalverlust möglich. Gewinne können steuerpflichtig sein (DE: Haltefrist 1 Jahr)._
