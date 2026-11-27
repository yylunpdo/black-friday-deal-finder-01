// HTML for each page, built from the deal data. Every value is escaped before it goes into the page.
//
// The verdict is the honest signal: it is computed from the discount alone, and the
// deal's own note says where the usual price needs a second look (a maker's list
// price, an outlet markup, a renewal term). Nothing here invents a price.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;
const day = (iso) => new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
const priceText = (d) => usd(d.price) + (d.monthly ? '/mo' : '');
const wasText = (d) => usd(d.was) + (d.monthly ? '/mo' : '');

export function verdict(d) {
  const p = percentOff(d);
  if (p >= 40) return { label: 'REAL DEAL', cls: 'real', line: `${p}% off — a cut this deep on a current product is rare.` };
  if (p >= 25) return { label: 'GOOD DEAL', cls: 'good', line: `${p}% off — a solid saving, worth buying if you wanted it anyway.` };
  if (p >= 15) return { label: 'FAIR — SMALL CUT', cls: 'fair', line: `Only ${p}% off. Cheap, but not a blowout — check other stores first.` };
  return { label: 'WEAK — BARELY A DEAL', cls: 'weak', line: `Only ${p}% off. Do not buy it for the discount alone.` };
}

export function categories(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

export function stores(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function stats(deals) {
  const total = deals.reduce((a, d) => a + saved(d), 0);
  const avg = Math.round(deals.reduce((a, d) => a + percentOff(d), 0) / deals.length);
  const best = [...deals].sort((a, b) => percentOff(b) - percentOff(a))[0];
  return { count: deals.length, total, avg, best };
}

export function applyFilters(deals, f) {
  const q = (f.q || '').trim().toLowerCase();
  let shown = deals.filter(
    (d) =>
      (f.category === 'all' || d.category === f.category) &&
      (f.store === 'all' || d.store === f.store) &&
      percentOff(d) >= (f.minOff || 0) &&
      (q === '' || `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)),
  );
  const sorts = {
    pct: (a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a),
    saved: (a, b) => saved(b) - saved(a),
    price: (a, b) => a.price - b.price,
    az: (a, b) => a.title.localeCompare(b.title),
  };
  return shown.sort(sorts[f.sort] || sorts.pct);
}

function card(d) {
  const v = verdict(d);
  return `<li class="card">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="price-row"><span class="price">${priceText(d)}</span> <s>${wasText(d)}</s> <span class="pct">−${percentOff(d)}%</span></p>
  <p class="save">You save ${usd(saved(d))}${d.monthly ? ' a month' : ''}</p>
  <p><span class="verdict ${v.cls}">${v.label}</span></p>
  <p class="checked-line">Checked ${day(d.checked)}</p>
  <p class="card-links"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} ↗</a> <a href="#/deal/${encodeURIComponent(d.id)}">Details</a></p>
</li>`;
}

export function rows(deals) {
  if (deals.length === 0) return '<li class="empty">No deal matches those filters. <button type="button" id="reset-filters">Clear the filters</button></li>';
  return deals.map(card).join('');
}

export function list(deals, f) {
  const s = stats(deals);
  const shown = applyFilters(deals, f);
  return `<section class="hero">
  <p class="kicker">BLACK FRIDAY · 27 NOVEMBER 2026 · PRICES CHECKED TODAY</p>
  <h1>Real Black Friday deals, checked — not just claimed.</h1>
  <p class="lede">Every deal below was read from a live store page or a deals source on Black Friday itself, with its sale price, its usual price and the time it was checked. The verdict says plainly whether the cut is real — including where the usual price is a list price you should double-check.</p>
  <ul class="stats">
    <li><strong>${s.count}</strong> deals checked</li>
    <li><strong>${s.avg}%</strong> average cut</li>
    <li><strong>${usd(s.total)}</strong> total saving</li>
    <li><strong>−${percentOff(s.best)}%</strong> deepest: ${escape(s.best.title)}</li>
  </ul>
</section>
<section class="filters" aria-label="Find a deal">
  <label>Search <input type="search" id="f-q" value="${escape(f.q || '')}" placeholder="Try “AirPods” or “TV”"></label>
  <label>Category <select id="f-cat"><option value="all">All categories</option>${categories(deals).map((c) => `<option${c === f.category ? ' selected' : ''}>${escape(c)}</option>`).join('')}</select></label>
  <label>Store <select id="f-store"><option value="all">All stores</option>${stores(deals).map((c) => `<option${c === f.store ? ' selected' : ''}>${escape(c)}</option>`).join('')}</select></label>
  <label>Discount <select id="f-min"><option value="0"${f.minOff === 0 ? ' selected' : ''}>Any discount</option><option value="25"${f.minOff === 25 ? ' selected' : ''}>25% off or more</option><option value="40"${f.minOff === 40 ? ' selected' : ''}>40% off or more</option><option value="50"${f.minOff === 50 ? ' selected' : ''}>50% off or more</option></select></label>
  <label>Sort <select id="f-sort"><option value="pct"${f.sort === 'pct' ? ' selected' : ''}>Biggest % off</option><option value="saved"${f.sort === 'saved' ? ' selected' : ''}>Biggest $ saved</option><option value="price"${f.sort === 'price' ? ' selected' : ''}>Lowest price</option><option value="az"${f.sort === 'az' ? ' selected' : ''}>A to Z</option></select></label>
</section>
<p class="count" id="count">${shown.length} of ${deals.length} deals</p>
<ul class="deals" id="deal-list">${rows(shown)}</ul>
<section class="honest">
  <h2>How this board stays honest</h2>
  <ul>
    <li><strong>Checked today.</strong> Every price was read on 27 November 2026, Black Friday itself. The check time sits on every deal.</li>
    <li><strong>Two sources where it mattered.</strong> The biggest cuts (AirPods Pro 3, Dyson V9, Sony XM5) were confirmed at more than one store or tracker.</li>
    <li><strong>List prices get flagged.</strong> Where the “was” price is a maker’s list or an outlet markup, the deal’s note says so — a 68% cut means less if the was-price was never the street price.</li>
    <li><strong>Prices move.</strong> Black Friday prices change by the hour. Always confirm the price at checkout before you buy; a deal listed here may already be gone.</li>
    <li><strong>Gift cards are not discounts.</strong> Apple’s gift-card event and Best Buy’s $100-for-$60 card are not listed as price cuts — a card for later is not money off today.</li>
  </ul>
</section>`;
}

export function deal(d, deals) {
  const v = verdict(d);
  const related = deals.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 3);
  return `<p><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <p class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></p>
  <h1>${escape(d.title)}</h1>
  <p class="price-row big"><span class="price">${priceText(d)}</span> <s>${wasText(d)}</s> <span class="pct">−${percentOff(d)}%</span></p>
  <p class="save">You save ${usd(saved(d))}${d.monthly ? ' a month' : ''} off the usual price.</p>
  <p><span class="verdict ${v.cls}">${v.label}</span></p>
  <div class="verdict-box ${v.cls}">
    <h2>Is it really a deal?</h2>
    <p>${v.line}</p>
    <p>${escape(d.note)}</p>
  </div>
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${priceText(d)}</dd>
    <dt>Usual price</dt><dd>${wasText(d)}</dd>
    <dt>Checked</dt><dd>${day(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">Find it at ${escape(d.store)} ↗</a></p>
  <p class="warn">Prices move all day on Black Friday — confirm the price at checkout before you buy.</p>
</article>
${related.length ? `<section><h2>More ${escape(d.category)} deals</h2><ul class="deals">${related.map(card).join('')}</ul></section>` : ''}`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
