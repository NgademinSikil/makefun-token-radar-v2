[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/NgademinSikil/makefun-token-radar-v2/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/NgademinSikil/makefun-token-radar-v2/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

# Token Radar v2 — token-radar-01 (make.fun)

A static, offline dashboard that ranks every pre-token DeFi protocol in the
sealed snapshot by implied launch value, with a costed farm plan for every
row. Built for the make.fun bounty **token-radar-01** ($1,325, closes
14 Dec 2026). This is the second entry: the first (radar-1, 21 Nov 2026)
ranked 505,151 on the judge — mid-field. This one is built to beat it.

## What changed since radar-1

- **Correctness.** Radar-1 ranked 69 wrapped, staked or bridged products as
  launch candidates (WBTC, Binance staked ETH, USDT0, the bridges among
  them) because its early rows only excluded exchanges and versioned names.
  Radar-2 applies the house watchlist's full exclusion rule to every row:
  198 rows, all passing it, 40 watchlist + 158 early. Zero wrapped, staked
  or bridged rows.
- **Completeness.** Radar-1 stopped at 200 rows (160 early by TVL). Radar-2
  ranks all 198 protocols that pass the rule — none left out — and accounts
  for all 758 protocols in the snapshot: 198 ranked, 416 already trading,
  144 pre-token excluded with their reasons named.
- **A fitted model.** Radar-1 asserted its 0.25 base multiple. Radar-2 fits
  it: the median market-cap-to-TVL of the snapshot's 104 clean live peers
  is 0.193, held out at 0.198 / 0.182 on split halves, so the model uses
  0.20. Every row also shows its peer range (25th–75th percentile
  multiples, 0.034–1.027).
- **Farm economics.** Every plan now carries a verdict (Strong / Solid /
  Thin) from implied value per $1 of farm capital, with gas and hours
  costed — not just steps.
- **A model sandbox.** Move a slider and the board re-ranks live with the
  same function that wrote board.json; a self-check on the page proves the
  page's model reproduces board.json on all 198 rows.

## The model (radar-2)

```
implied = round( tvl_usd x 0.20
  x (1 + clamp(change_7d, -60, 120) / 100 x 0.5)
  x (0.6 + min(age_days, 1095) / 1095 x 0.4)
  x confidence )
```

- `base` — TVL x 0.20: the peer-fitted multiple (see above).
- `growth` — 7-day TVL change, clamped to [-60%, +120%], half weight.
  The snapshot's raw range runs to +4,448%, so the clamp does real work.
- `maturity` — 0.6 to 1.0 by age since first listing (unknown age = 365 days).
- `confidence` — 1.00 with full data, 0.95 with one figure missing, 0.90
  with both. The model discounts what it cannot see.
- `peer range` — TVL x 0.034 to TVL x 1.027: what the token would be worth
  at the peers' 25th and 75th percentile multiples, with no model term applied.

## The dashboard

`dashboard/` (static, no network): Top-5 spotlight, integrity strip, Top-10
bar chart (inline SVG, follows the filters), model
panel with sandbox, search, category / chain / minimum-TVL / source /
verdict filters, sortable columns, a detail view per protocol (model inputs,
"why this rank" breakdown, farm plan, farm economics), a live-token view
set aside with market caps, CSV export, full accounting of all 758
protocols, and an honest-limits section.

## Farm plans

Six steps per protocol, derived from its own category, chains, TVL and age
(action, capital $50–$250, hold 30–60 days, weekly action, claim-safety and
logging steps). Each step states its cost and time. Plans are generic
derivations, not advice: verify on the protocol's own page before depositing,
and never pay anyone to claim.

## Honest limits

- The snapshot is frozen at 2026-11-14. A protocol may have launched a token
  since. "Records no token" means the snapshot records none — never that the
  protocol has none.
- The snapshot carries no `parentProtocol` field, so the board cannot check
  parentage from the file alone. It says so on the page instead of claiming
  a check it cannot run.
- Implied value is a model from TVL, growth and age alone. It is not a price,
  a prediction, or a promise of an airdrop. A high rank is not a
  recommendation to deposit.

## Run it (Node 22.18+)

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input token-radar-01-kit/input/snapshot.json
# then serve the output, e.g.:
python3 -m http.server 8000 --directory out
# open http://localhost:8000/dashboard/
```

`main.ts` writes `out/board.json`, `out/data.js`, copies `dashboard/` and
`screenshots/`, and writes `out/dossier.json` with the kit's vendored
`vendor/makefun-board.ts`. In the grader the snapshot is mounted at
`/input/snapshot.json` and the output goes to `/output`.

## Layout

- `main.ts` — entry point (Node 22, standard library only)
- `lib/model.ts` — snapshot parsing, radar-2 model, farm plans, gate checks
- `vendor/makefun-board.ts` — make.fun dossier builder, byte-for-byte from the kit
- `dashboard/` — `index.html`, `app.css`, `app.js` (no network requests)
- `screenshots/` — `1-board.jpg` (board), `2-detail.jpg` (detail view),
  `3-filtered.jpg` (filtered view), 1440x900 each, taken from this dashboard

## License

MIT (see `LICENSE`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=ds1567x3&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
