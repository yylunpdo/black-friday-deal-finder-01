// DealHound: every deal and a page for each, on hash routes. The deals are in
// data.js, so the site needs no network to show them; each deal links out to its store.
//
//   #/            the board, with search and filters by category, store and discount
//   #/deal/<id>   one deal, with its honest verdict
//
// ?shot= presets (for screenshots only): tv40 shows TV deals at 40% off or more,
// best shows the board sorted by biggest saving. They only change the filters.
//
// window.__shotReady is false while a page renders and true once it is on screen, so a screenshot script knows when
// to capture.

import { deals } from './data.js';
import { applyFilters, deal, list, missing, rows } from './views.js';

const app = document.getElementById('app');

const filters = { q: '', category: 'all', store: 'all', minOff: 0, sort: 'pct' };

function readShotPreset() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot === 'tv40') {
    filters.category = 'TV';
    filters.minOff = 40;
  } else if (shot === 'best') {
    filters.sort = 'saved';
  }
}

function renderList() {
  app.innerHTML = list(deals, filters);
  const count = app.querySelector('#count');
  const shown = app.querySelector('#deal-list');
  const refresh = () => {
    const result = applyFilters(deals, filters);
    count.textContent = `${result.length} of ${deals.length} deals`;
    shown.innerHTML = rows(result);
    const reset = shown.querySelector('#reset-filters');
    if (reset) reset.addEventListener('click', () => {
      Object.assign(filters, { q: '', category: 'all', store: 'all', minOff: 0, sort: 'pct' });
      renderList();
    });
  };
  app.querySelector('#f-q').addEventListener('input', (e) => { filters.q = e.target.value; refresh(); });
  app.querySelector('#f-cat').addEventListener('change', (e) => { filters.category = e.target.value; refresh(); });
  app.querySelector('#f-store').addEventListener('change', (e) => { filters.store = e.target.value; refresh(); });
  app.querySelector('#f-min').addEventListener('change', (e) => { filters.minOff = Number(e.target.value); refresh(); });
  app.querySelector('#f-sort').addEventListener('change', (e) => { filters.sort = e.target.value; refresh(); });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | DealHound`;
    app.innerHTML = found ? deal(found, deals) : missing();
  } else {
    document.title = 'DealHound — Real Black Friday deals, checked today';
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

readShotPreset();
window.addEventListener('hashchange', render);
render();
