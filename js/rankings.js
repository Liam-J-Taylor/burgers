'use strict';
const $ = id => document.getElementById(id);
const sorters = {
  rank:  (a, b) => a.rank - b.rank || b.date.localeCompare(a.date),
  price: (a, b) => a.price - b.price || a.rank - b.rank,
  date:  (a, b) => b.date.localeCompare(a.date) || a.rank - b.rank,
  name:  (a, b) => a.name.localeCompare(b.name) || a.rank - b.rank
};
let all = [], sort = 'rank', flipped = false;

// Number 1 shows its write-up in full; the rest open on tap.
function review(b, open) {
  if (!b.description) return null;
  const text = el('p', { class: 'review' }, b.description);
  return open ? text : el('details', {}, el('summary', {}, 'Why this score'), text);
}

function card(b) {
  const top = sort === 'rank' && !flipped && b.rank === 1;
  return el('li', { class: top ? 'item top' : 'item' },
    el('div', { class: 'rank' }, String(b.rank), b.tied ? el('span', { class: 'tied' }, '(tied)') : null),
    photo(b),
    el('div', { class: 'info' },
      el('h3', {}, placeLink(b)),
      el('div', { class: 'meta' }, b.burger),
      el('div', { class: 'meta' }, b.address),
      el('div', { class: 'meta' }, niceDate(b.date)),
      review(b, top)),
    el('div', { class: 'figures' },
      el('div', { class: 'score' }, score(b.score), el('small', {}, ' /10')),
      el('div', {}, money(b.price))));
}

function render() {
  const q = $('q').value.trim().toLowerCase();
  const min = $('minScore').value, max = $('maxPrice').value, year = $('year').value;
  const shown = all.filter(b =>
    (!q || [b.name, b.burger, b.address, b.description].join(' ').toLowerCase().includes(q)) &&
    (min === '' || Number(b.score) >= Number(min)) &&
    (max === '' || Number(b.price) <= Number(max)) &&
    (!year || b.date.startsWith(year))
  ).sort(sorters[sort]);
  if (flipped) shown.reverse();
  $('list').replaceChildren(...shown.map(card));
  $('status').textContent = !all.length ? 'No burgers ranked yet.' : shown.length ? '' : 'Nothing matches those filters.';
  document.querySelectorAll('[data-sort]').forEach(btn => {
    const on = btn.dataset.sort === sort;
    btn.setAttribute('aria-pressed', on);
    const label = btn.dataset.sort[0].toUpperCase() + btn.dataset.sort.slice(1);
    btn.textContent = on ? label + (flipped ? ' ↑' : ' ↓') : label;
  });
}

$('controls').addEventListener('input', render);
$('controls').addEventListener('submit', e => e.preventDefault());
$('controls').addEventListener('reset', () => setTimeout(() => { sort = 'rank'; flipped = false; render(); }));
document.querySelectorAll('[data-sort]').forEach(btn => btn.addEventListener('click', () => {
  flipped = btn.dataset.sort === sort ? !flipped : false;
  sort = btn.dataset.sort;
  render();
}));

loadBurgers().then(items => {
  all = items;
  [...new Set(items.map(b => b.date.slice(0, 4)))].sort().reverse()
    .forEach(y => $('year').append(el('option', { value: y }, y)));
  render();
}).catch(err => { $('status').textContent = err.message; });
