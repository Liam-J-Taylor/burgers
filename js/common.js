'use strict';
const FIELDS = ['id','name','website','address','photo','score','price','burger','date','description'];

function parseCSV(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter(r => r.some(v => v !== ''))
    .map(r => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ''])));
}

function toCSV(items) {
  const esc = v => /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  return [FIELDS.join(','), ...items.map(b => FIELDS.map(f => esc(String(b[f] ?? ''))).join(','))].join('\n') + '\n';
}

// Standard competition ranking: 1, 2, 3 (tied), 3 (tied), 5. Score only.
function addRanks(items) {
  const scores = items.map(b => Number(b.score));
  return items.map(b => {
    const s = Number(b.score);
    return { ...b, rank: 1 + scores.filter(x => x > s).length, tied: scores.filter(x => x === s).length > 1 };
  });
}

async function loadBurgers() {
  const res = await fetch('data/burgers.csv', { cache: 'no-cache' });
  if (!res.ok) throw new Error('Could not load the burger list (' + res.status + ').');
  return addRanks(parseCSV(await res.text()));
}

const money = v => '$' + Number(v).toFixed(2);
const score = v => Number(v).toFixed(1);
const niceDate = v => v.split('-').reverse().join('/');

// Builds elements with text nodes only, so data can never inject HTML.
function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) node.setAttribute(k, v);
  node.append(...kids.filter(k => k != null));
  return node;
}

function photo(b) {
  if (!b.photo) return el('div', { class: 'photo', 'aria-hidden': 'true' });
  return el('img', { class: 'photo', src: 'photos/' + encodeURIComponent(b.photo), alt: b.burger + ' from ' + b.name, loading: 'lazy' });
}

function placeLink(b) {
  return /^https?:\/\//i.test(b.website)
    ? el('a', { href: b.website, target: '_blank', rel: 'noopener' }, b.name)
    : document.createTextNode(b.name);
}
