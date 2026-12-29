'use strict';
function svg(tag, attrs, text) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
}

function scatter(items) {
  const W = 700, H = 320, L = 40, B = 40;
  const prices = items.map(b => Number(b.price));
  const lo = Math.floor(Math.min(...prices) - 1), hi = Math.ceil(Math.max(...prices) + 1);
  const x = p => L + (p - lo) / (hi - lo) * (W - L - 12);
  const y = s => 12 + (10 - s) / 10 * (H - B - 12);
  const chart = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Score against price for every burger' });
  for (let s = 0; s <= 10; s += 2) chart.append(
    svg('line', { x1: L, x2: W - 12, y1: y(s), y2: y(s) }),
    svg('text', { x: L - 8, y: y(s) + 4, 'text-anchor': 'end' }, s));
  chart.append(
    svg('text', { x: L, y: H - 12 }, '$' + lo),
    svg('text', { x: W - 12, y: H - 12, 'text-anchor': 'end' }, '$' + hi),
    svg('text', { x: (W + L) / 2, y: H - 12, 'text-anchor': 'middle' }, 'Price'));
  items.forEach(b => {
    const dot = svg('circle', { cx: x(Number(b.price)), cy: y(Number(b.score)), r: 7 });
    dot.append(svg('title', {}, `${b.name}: ${score(b.score)}, ${money(b.price)}`));
    chart.append(dot);
  });
  return chart;
}

loadBurgers().then(items => {
  const status = document.getElementById('status');
  if (!items.length) { status.textContent = 'No burgers ranked yet.'; return; }
  status.textContent = '';
  const sum = f => items.reduce((t, b) => t + Number(b[f]), 0);
  const stat = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));
  const latest = [...items].sort((a, b) => b.date.localeCompare(a.date))[0];
  const pick = (label, list, compare) => {
    const b = [...list].sort(compare)[0];
    return b ? el('p', {}, el('strong', {}, label),
      el('span', {}, `${b.burger}, ${b.name} · ${score(b.score)} · ${money(b.price)}`)) : null;
  };
  document.getElementById('features').append(
    el('dl', { class: 'totals' },
      stat('Burgers eaten', String(items.length)),
      stat('Average score', score(sum('score') / items.length)),
      stat('Spent', money(sum('price')))),
    el('section', { class: 'latest' },
      photo(latest),
      el('div', {},
        el('h2', {}, 'Latest bite'),
        el('h3', {}, placeLink(latest)),
        el('p', {}, `${latest.burger}, ${niceDate(latest.date)}`),
        el('p', { class: 'score' }, score(latest.score)),
        latest.description ? el('p', { class: 'review' }, latest.description) : null)),
    el('section', { class: 'picks' },
      el('h2', {}, 'Worth knowing'),
      pick('Cheapest 8 or better', items.filter(b => b.score >= 8), (a, b) => a.price - b.price),
      pick('Cheapest overall', items, (a, b) => a.price - b.price),
      pick('Biggest splurge', items, (a, b) => b.price - a.price)),
    el('section', {}, el('h2', {}, 'Does paying more help?'), scatter(items)));
}).catch(err => { document.getElementById('status').textContent = err.message; });
