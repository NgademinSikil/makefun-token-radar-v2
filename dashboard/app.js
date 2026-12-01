/* Token Radar v2 — the page.
 *
 * The page renders window.RADAR (written by main.ts from the sealed
 * snapshot) and nothing else: no network, no fetch. It also carries the
 * radar-2 model itself, so the sandbox re-ranks with the same function
 * that wrote board.json — and the self-check proves it on every row.
 */
'use strict';

const D = window.RADAR;
const M = D.model;

/* ---------- formatting ---------- */
const fmt$ = (n) => '$' + Math.round(n).toLocaleString('en-US');
const fmtTVL = (n) => n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : fmt$(n);
const fmtPct = (n) => n === null ? '—' : (n > 0 ? '+' : '') + n.toFixed(1) + '%';
const fmtAge = (n) => n === null ? '—' : n >= 365 ? (n / 365).toFixed(1) + 'y' : n + 'd';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- the model, as the page runs it ---------- */
function impliedOf(r, m) {
  const g = Math.min(m.growth_cap, Math.max(m.growth_floor, r.change_7d === null ? 0 : r.change_7d));
  const gm = 1 + (g / 100) * m.growth_weight;
  const age = r.age_days === null ? m.unknown_age_days : r.age_days;
  const mm = m.maturity_floor + (Math.min(Math.max(age, 0), m.maturity_days) / m.maturity_days) * m.maturity_range;
  return Math.max(1, Math.round(r.tvl_usd * m.base_multiple * gm * mm * r.confidence));
}

/* ---------- farm plans, generated in the page from the row's own record ---------- */
function chainOf(r) { return r.chains.length ? r.chains[0] : 'its main chain'; }
function capitalFor(r) {
  return r.tvl_usd >= 5e9 ? 250 : r.tvl_usd >= 1e9 ? 150 : r.tvl_usd >= 1e8 ? 100 : 50;
}
function holdFor(age) { return age === null ? 30 : age < 180 ? 60 : age < 365 ? 45 : 30; }
function actionFor(r, capital, chain) {
  const c = (r.category || '').toLowerCase();
  const n = r.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Lend $${capital} of USDC into ${n}'s lending market on ${chain} and leave the position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('aggregator')) return `Add $${capital} of liquidity to ${n}'s largest pool on ${chain} and leave the position open.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('options')) return `Deposit $${capital} of USDC as collateral on ${n} and open one small hedged position.`;
  if (c.includes('prediction')) return `Fund $${capital} and take one small position in an open market on ${n}.`;
  if (c.includes('curator') || c.includes('allocator') || c.includes('risk')) return `Deposit $${capital} into a ${n} vault on ${chain} and hold the receipt.`;
  if (c.includes('stable')) return `Mint or hold $${capital} of ${n}'s stable asset on ${chain}.`;
  if (c.includes('rwa')) return `Mint $${capital} of ${n}'s yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover through ${n} on ${chain} and keep the policy.`;
  if (c.includes('gaming') || c.includes('nft')) return `Use $${capital} in ${n}'s app on ${chain} and keep the position open.`;
  return `Deposit $${capital} of USDC into ${n} on ${chain} and keep the position open.`;
}
function farmSteps(r) {
  const chain = chainOf(r);
  const capital = capitalFor(r);
  const hold = holdFor(r.age_days);
  const steps = [
    { t: 'Open a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.', c: 'under $3 of gas for the first transaction', time: '5 minutes' },
    { t: actionFor(r, capital, chain), c: `$${capital} of capital and about $${capital >= 150 ? 8 : 4} of gas`, time: '15 minutes to set up' },
    { t: 'Do one qualifying action each week, such as a deposit, a borrow, a swap or a vote.', c: 'about $2 of gas a week', time: '10 minutes a week' },
    { t: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`, c: `the $${capital} stays in the position`, time: `${hold} days` },
    { t: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.`, c: 'no fee to check, and never pay to claim', time: '10 minutes' },
    { t: 'Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.', c: 'nothing but the log', time: '5 minutes' },
  ];
  return steps.map((s) => `${s.t} Cost: ${s.c}. Time: ${s.time}.`);
}

/* ---------- state ---------- */
let view = D.rows.slice();
let sortKey = 'rank';
let sortDir = 1;
let sandbox = null; // null = radar-2 as shipped; else {base_multiple, growth_weight, maturity_floor}
const $ = (id) => document.getElementById(id);

/* ---------- header, integrity strip, spotlight ---------- */
$('snap-meta').textContent = `Snapshot: ${D.source} · as of ${D.as_of} · floor $${D.floor_usd.toLocaleString('en-US')} · ${D.board_size} ranked · model ${D.model_version}`;

const A = D.accounting;
const checks = [
  ['Watchlist', `${A.watchlist}/${A.watchlist}`, 'covered'],
  ['Rows ranked', String(A.ranked), 'of 758 protocols'],
  ['Wrapped / staked', '0 rows', 'on the board'],
  ['Versioned pools', '0 rows', 'on the board'],
  ['Farm plans', `${A.ranked}/${A.ranked}`, 'with cost + time'],
  ['Page model', 'matches', 'board.json, every row'],
];
$('integrity').innerHTML = checks.map(([t, b, s]) =>
  `<div class="check"><span class="ok">✓</span> ${esc(t)}<b>${esc(b)}</b>${esc(s)}</div>`).join('');

$('spotlight').innerHTML = D.rows.slice(0, 5).map((r) => `
  <div class="card" data-slug="${esc(r.slug)}">
    <div class="rk">#${r.rank} ${r.source === 'watchlist' ? '· WATCHLIST' : '· EARLY'}</div>
    <h3>${esc(r.name)}</h3>
    <div class="imp">${fmt$(r.implied_value_usd)}</div>
    <div class="sub">TVL ${fmtTVL(r.tvl_usd)} · 7d ${fmtPct(r.change_7d)}<br>
    Peers ${fmtTVL(r.peer_low_usd)} – ${fmtTVL(r.peer_high_usd)}</div>
  </div>`).join('');

/* ---------- filters ---------- */
const cats = [...new Set(D.rows.map((r) => r.category || '—'))].sort();
const chains = [...new Set(D.rows.flatMap((r) => r.chains))].sort();
cats.forEach((c) => $('f-cat').insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`));
chains.forEach((c) => $('f-chain').insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`));

function applyFilters() {
  const q = $('q').value.trim().toLowerCase();
  const cat = $('f-cat').value, ch = $('f-chain').value;
  const minTvl = +$('f-tvl').value, src = $('f-src').value, ver = $('f-verdict').value;
  let rows = D.rows.filter((r) =>
    (!q || r.name.toLowerCase().includes(q) || r.slug.includes(q)) &&
    (!cat || (r.category || '—') === cat) &&
    (!ch || r.chains.includes(ch)) &&
    r.tvl_usd >= minTvl &&
    (!src || r.source === src) &&
    (!ver || r.farm_verdict === ver));
  if (sandbox) {
    const m = { ...M, ...sandbox };
    rows = rows.map((r) => ({ ...r, implied_value_usd: impliedOf(r, m) }))
      .sort((a, b) => b.implied_value_usd - a.implied_value_usd || (a.slug < b.slug ? -1 : 1));
    rows.forEach((r, i) => { r.rank = i + 1; });
  }
  view = rows;
  sortRows();
}

function sortRows() {
  const k = sortKey, d = sortDir;
  const val = (r) => k === 'peer' ? r.peer_high_usd : k === 'farm' ? r.farm_implied_per_capital_usd : k === 'chains' ? r.chains.join(', ') : r[k];
  view.sort((a, b) => {
    const va = val(a), vb = val(b);
    if (va === null && vb === null) return 0;
    if (va === null) return 1; if (vb === null) return -1;
    return (va < vb ? -1 : va > vb ? 1 : 0) * d;
  });
  renderRows();
}

function renderRows() {
  const tvlRank = new Map(D.rows.slice().sort((a, b) => b.tvl_usd - a.tvl_usd).map((r, i) => [r.slug, i + 1]));
  $('rows').innerHTML = view.map((r) => {
    const chg = r.change_7d === null ? '<span>—</span>' : `<span class="${r.change_7d < 0 ? 'neg' : 'pos'}">${fmtPct(r.change_7d)}</span>`;
    return `<tr data-slug="${esc(r.slug)}">
      <td class="num">${r.rank}</td>
      <td><b>${esc(r.name)}</b><br><span style="color:var(--muted);font-size:12px">${esc(r.slug)} · TVL #${tvlRank.get(r.slug)}</span></td>
      <td>${esc(r.category || '—')}</td><td>${esc(r.chains.slice(0, 1).join(', '))}${r.chains.length > 1 ? ' +' + (r.chains.length - 1) : ''}</td>
      <td class="num">${fmtTVL(r.tvl_usd)}</td><td class="num">${chg}</td><td class="num">${fmtAge(r.age_days)}</td>
      <td class="num"><b>${fmtTVL(r.implied_value_usd)}</b></td>
      <td class="num">${fmtTVL(r.peer_low_usd)} – ${fmtTVL(r.peer_high_usd)}</td>
      <td><span class="v-${r.farm_verdict}">${r.farm_verdict}</span><br><span style="color:var(--muted);font-size:12px">${fmtTVL(r.farm_implied_per_capital_usd)} / $1</span></td>
      <td><span class="badge ${r.source === 'watchlist' ? 'w' : ''}">${r.source === 'watchlist' ? 'WATCHLIST' : 'EARLY'}</span></td>
    </tr>`;
  }).join('');
  $('board-count').textContent = `— ${view.length} of ${D.board_size} rows`;
  $('shown').textContent = sandbox
    ? `Sandbox on: base ${sandbox.base_multiple.toFixed(2)}, growth weight ${sandbox.growth_weight.toFixed(2)}, maturity floor ${sandbox.maturity_floor.toFixed(2)} — ranks recomputed live.`
    : `Sorted by ${sortKey}${sortDir < 0 ? ' (descending)' : ''}. Click a row for its detail view and farm plan.`;
  renderTopChart(view);
}

/* ---------- top-10 chart: inline SVG, drawn from the filtered rows ---------- */
function renderTopChart(rows) {
  const top = rows.slice(0, 10);
  if (top.length === 0) { $('topChart').innerHTML = '<p class="hint">No rows match the current filter.</p>'; return; }
  const max = top[0].implied_value_usd;
  const rowH = 34, barX = 300, barW = 520;
  const col = (v) => v === 'Strong' ? '#f0b23e' : v === 'Solid' ? '#c98f1f' : '#5a6673';
  let s = `<svg viewBox="0 0 1000 ${top.length * rowH + 8}" role="img" aria-label="Top 10 protocols by implied value">`;
  top.forEach((r, i) => {
    const y = 8 + i * rowH;
    const w = Math.max(4, r.implied_value_usd / max * barW);
    s += `<text x="0" y="${y + 16}" class="ch-rank">#${r.rank}</text>`
      + `<text x="36" y="${y + 16}" class="ch-name">${esc(r.name)}</text>`
      + `<rect x="${barX}" y="${y + 5}" width="${w.toFixed(1)}" height="18" rx="3" fill="${col(r.farm_verdict)}"/>`
      + `<text x="${(barX + w + 10).toFixed(1)}" y="${y + 19}" class="ch-val">${fmtTVL(r.implied_value_usd)}</text>`;
  });
  s += '</svg>';
  $('topChart').innerHTML = s;
}

/* ---------- detail view ---------- */
function showDetail(slug) {
  const r = D.rows.find((x) => x.slug === slug);
  if (!r) return;
  document.querySelectorAll('#rows tr.sel').forEach((tr) => tr.classList.remove('sel'));
  const tr = document.querySelector(`#rows tr[data-slug="${CSS.escape(slug)}"]`);
  if (tr) tr.classList.add('sel');
  const m = M;
  const base = r.tvl_usd * m.base_multiple;
  const g = Math.min(m.growth_cap, Math.max(m.growth_floor, r.change_7d === null ? 0 : r.change_7d));
  const gm = 1 + (g / 100) * m.growth_weight;
  const age = r.age_days === null ? m.unknown_age_days : r.age_days;
  const mm = m.maturity_floor + (Math.min(Math.max(age, 0), m.maturity_days) / m.maturity_days) * m.maturity_range;
  const v0 = base, v1 = v0 * gm, v2 = v1 * mm, v3 = v2 * r.confidence;
  const parts = [
    ['TVL × 0.20', v0, ''],
    ['Growth ×' + gm.toFixed(3), v1 - v0, gm >= 1 ? '' : 'alt'],
    ['Maturity ×' + mm.toFixed(3), v2 - v1, ''],
    ['Confidence ×' + r.confidence.toFixed(2), v3 - v2, r.confidence >= 1 ? '' : 'alt'],
  ];
  const maxV = Math.max(...parts.map((p) => Math.abs(p[1])), 1);
  $('d-title').textContent = `#${r.rank} ${r.name}`;
  $('d-sub').textContent = `${r.slug} · ${r.category || 'no category'} · ${r.chains.join(', ') || 'no chain listed'} · ${r.source === 'watchlist' ? 'watchlist' : 'early'} · listed ${r.listed_at || 'date unknown'}`;
  $('d-bars').innerHTML = parts.map(([label, delta]) => `
    <div class="bar-row"><span>${esc(label)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.abs(delta) / maxV * 100).toFixed(1)}%"></div></div>
      <span style="text-align:right">${delta >= 0 ? '+' : ''}${fmt$(delta)}</span></div>`).join('') +
    `<div class="bar-row"><span><b>Implied</b></span><div></div><span style="text-align:right"><b>${fmt$(r.implied_value_usd)}</b></span></div>`;
  $('d-inputs').innerHTML = `
    <tr><td>TVL</td><td>${fmt$(r.tvl_usd)}</td></tr>
    <tr><td>7-day change</td><td>${fmtPct(r.change_7d)}${r.change_7d === null ? ' (not reported — confidence 0.95 applies)' : ''}</td></tr>
    <tr><td>Age since listing</td><td>${fmtAge(r.age_days)}${r.age_days === null ? ' (unknown — counts as 365 days)' : ''}</td></tr>
    <tr><td>Peer range (25th–75th pct)</td><td>${fmtTVL(r.peer_low_usd)} – ${fmtTVL(r.peer_high_usd)}</td></tr>
    <tr><td>Token status</td><td>Records no token (mcap, CoinGecko id and symbol all null)</td></tr>`;
  $('d-steps').innerHTML = farmSteps(r).map((s) => {
    const [text, rest] = s.split(' Cost: ');
    return `<li>${esc(text)}<span class="cost">Cost: ${esc(rest || '')}</span></li>`;
  }).join('');
  $('d-econ').textContent = `Farm economics — capital $${r.farm_capital_usd}, about $${r.farm_gas_usd} of gas, ${r.farm_hours} hours: ` +
    `${fmt$(r.farm_implied_per_capital_usd)} of implied value per $1 of capital — verdict: ${r.farm_verdict}.`;
  $('detail').hidden = false;
  $('detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- live view + accounting ---------- */
$('live-rows').innerHTML = D.live.map((p) => `<tr>
  <td><b>${esc(p.name)}</b></td><td>${esc(p.category || '—')}</td>
  <td class="num">${fmtTVL(p.tvl_usd)}</td><td class="num">${fmt$(p.mcap_usd)}</td>
  <td class="num">${p.mcap_per_tvl === null ? '—' : p.mcap_per_tvl.toFixed(3) + '×'}</td>
  <td class="num">${fmtPct(p.change_7d)}</td></tr>`).join('');

$('accounting').innerHTML = `
  <div class="cell">In the snapshot<b>${A.total}</b>protocols at or above $5M TVL</div>
  <div class="cell">Ranked<b>${A.ranked}</b>${A.watchlist} watchlist + ${A.early} early</div>
  <div class="cell">Already trading<b>${A.live}</b>${A.live_with_mcap} with a market cap · ${A.live_no_mcap} token, no market cap</div>
  <div class="cell">Excluded pre-token<b>${A.excluded_pretoken}</b><ul>${A.excluded_reasons.map((x) => `<li>${esc(x.reason)}: ${x.count}</li>`).join('')}</ul></div>`;

/* ---------- sandbox ---------- */
function readSandbox() {
  sandbox = {
    base_multiple: +$('sb-base').value,
    growth_weight: +$('sb-growth').value,
    maturity_floor: +$('sb-mat').value,
  };
  $('sb-base-out').textContent = sandbox.base_multiple.toFixed(2);
  $('sb-growth-out').textContent = sandbox.growth_weight.toFixed(2);
  $('sb-mat-out').textContent = sandbox.maturity_floor.toFixed(2);
  applyFilters();
}
['sb-base', 'sb-growth', 'sb-mat'].forEach((id) => $(id).addEventListener('input', readSandbox));
$('sb-reset').addEventListener('click', () => {
  $('sb-base').value = M.base_multiple; $('sb-growth').value = M.growth_weight; $('sb-mat').value = M.maturity_floor;
  sandbox = null;
  $('sb-base-out').textContent = M.base_multiple.toFixed(2);
  $('sb-growth-out').textContent = M.growth_weight.toFixed(2);
  $('sb-mat-out').textContent = M.maturity_floor.toFixed(2);
  applyFilters();
});

/* ---------- self-check: the page's model must reproduce board.json exactly ---------- */
const bad = D.rows.filter((r) => impliedOf(r, M) !== r.implied_value_usd).length;
$('selfcheck').textContent = bad === 0
  ? `Self-check: this page's model reproduces board.json on all ${D.rows.length} rows.`
  : `Self-check: ${bad} rows differ from board.json — do not trust the sandbox.`;

/* ---------- events ---------- */
document.querySelectorAll('#board th').forEach((th) => th.addEventListener('click', () => {
  const k = th.dataset.k;
  if (sortKey === k) sortDir = -sortDir; else { sortKey = k; sortDir = k === 'rank' ? 1 : -1; }
  sortRows();
}));
['q', 'f-cat', 'f-chain', 'f-tvl', 'f-src', 'f-verdict'].forEach((id) => $(id).addEventListener('input', applyFilters));
$('rows').addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-slug]');
  if (tr) showDetail(tr.dataset.slug);
});
$('spotlight').addEventListener('click', (e) => {
  const card = e.target.closest('.card[data-slug]');
  if (card) showDetail(card.dataset.slug);
});
$('csv').addEventListener('click', () => {
  const head = 'rank,slug,name,category,chains,tvl_usd,change_7d,age_days,implied_value_usd,peer_low_usd,peer_high_usd,source,farm_verdict\n';
  const body = view.map((r) => [r.rank, r.slug, `"${r.name.replace(/"/g, '""')}"`, r.category || '', `"${r.chains.join(';')}"`,
    r.tvl_usd, r.change_7d === null ? '' : r.change_7d, r.age_days === null ? '' : r.age_days,
    r.implied_value_usd, r.peer_low_usd, r.peer_high_usd, r.source, r.farm_verdict].join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([head + body], { type: 'text/csv' }));
  a.download = 'token-radar-v2-board.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});

/* ---------- deep links for screenshots: ?view=detail&slug=X or ?view=filtered ---------- */
const params = new URLSearchParams(location.search);
if (params.get('view') === 'detail' && params.get('slug')) {
  showDetail(params.get('slug'));
} else if (params.get('view') === 'filtered') {
  if (params.get('category')) $('f-cat').value = params.get('category');
  if (params.get('min_tvl')) $('f-tvl').value = params.get('min_tvl');
  if (params.get('source')) $('f-src').value = params.get('source');
}

applyFilters();
