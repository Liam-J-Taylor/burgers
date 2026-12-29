'use strict';
const $ = id => document.getElementById(id);
const CSV = 'data/burgers.csv';
let gh = null;          // { owner, repo, branch, token }
let burgers = [];
let editing = null;     // id of the burger being edited

const say = msg => { $('status').textContent = msg; if (msg) $('status').scrollIntoView({ block: 'nearest' }); };

async function api(path, options = {}, raw = false) {
  const res = await fetch(`https://api.github.com/repos/${gh.owner}/${gh.repo}${path}`, {
    ...options, cache: 'no-store',
    headers: { Authorization: 'Bearer ' + gh.token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' }
  });
  if (!res.ok) {
    const hints = { 401: 'The token was rejected. It may be wrong or expired.',
      403: 'The token is not allowed to do that. It needs Contents: Read and write.',
      404: 'Not found. Check the username, repository, branch and token access.' };
    const err = new Error(hints[res.status] || 'GitHub error ' + res.status);
    err.status = res.status;
    throw err;
  }
  return raw ? res.text() : res.json();
}
const post = (path, body, method = 'POST') => api(path, { method, body: JSON.stringify(body) });
const readFile = (path, ref) => api(`/contents/${path}?ref=${encodeURIComponent(ref || gh.branch)}`, {}, true);

// One commit per save, built on the latest version of the repo.
// build(head) returns [{path, content}] | [{path, base64}] | [{path, remove:true}]
async function commit(message, build) {
  for (let attempt = 1; ; attempt++) {
    const head = (await api('/git/ref/heads/' + gh.branch)).object.sha;
    const baseTree = (await api('/git/commits/' + head)).tree.sha;
    const tree = [];
    for (const f of await build(head)) {
      const entry = { path: f.path, mode: '100644', type: 'blob' };
      if (f.remove) entry.sha = null;
      else if (f.base64) entry.sha = (await post('/git/blobs', { content: f.base64, encoding: 'base64' })).sha;
      else entry.content = f.content;
      tree.push(entry);
    }
    const newTree = (await post('/git/trees', { base_tree: baseTree, tree })).sha;
    const newCommit = (await post('/git/commits', { message, tree: newTree, parents: [head] })).sha;
    try {
      await post('/git/refs/heads/' + gh.branch, { sha: newCommit }, 'PATCH');
      return;
    } catch (err) {
      if (err.status !== 422 || attempt >= 3) throw err;   // someone else saved first: redo
    }
  }
}

async function run(form, label, task) {
  const buttons = document.querySelectorAll('#panel button, #login button');
  buttons.forEach(b => b.disabled = true);
  say(label);
  try { say(await task()); }
  catch (err) { say(err.message); }
  buttons.forEach(b => b.disabled = false);
}

function list() {
  const ranked = addRanks(burgers).sort((a, b) => a.rank - b.rank);
  $('rows').replaceChildren(...ranked.map(b => {
    const change = el('button', { type: 'button' }, 'Edit');
    const remove = el('button', { type: 'button' }, 'Delete');
    change.onclick = () => startEdit(b.id);
    remove.onclick = () => deleteBurger(b);
    return el('li', {}, el('span', {}, `${b.rank}${b.tied ? ' (tied)' : ''} · ${score(b.score)} · ${b.name}, ${b.burger}`), change, remove);
  }));
}

function startEdit(id) {
  editing = id;
  const b = burgers.find(x => x.id === id), form = $('edit');
  form.reset();
  for (const f of ['name','website','address','burger','score','price','date','description']) form.elements[f].value = b[f] ?? '';
  $('editTitle').textContent = 'Edit ' + b.name;
  $('cancel').hidden = false;
  form.scrollIntoView();
}

function stopEdit() {
  editing = null;
  $('edit').reset();
  $('editTitle').textContent = 'Add a burger';
  $('cancel').hidden = true;
}

// Shrinks phone photos so the repository stays small. Also strips location data.
async function shrink(file) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { throw new Error('This browser cannot read that image. Use a JPG or PNG.'); }
  const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
  const canvas = el('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82).split(',')[1];
}

async function change(message, edit) {
  let next;
  await commit(message, async head => {
    const current = parseCSV(await readFile(CSV, head));
    const extra = [];
    next = edit(current, extra);
    return [{ path: CSV, content: toCSV(next) }, ...extra];
  });
  burgers = next;
  list();
}

$('edit').addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target;
  run(form, 'Saving…', async () => {
    const value = n => form.elements[n].value.trim();
    const id = editing || Date.now().toString(36);
    const b = { id, name: value('name'), website: value('website'), address: value('address'), burger: value('burger'),
      score: String(Number(value('score'))), price: Number(value('price').replace(/[$\s]/g, '').replace(',', '.')).toFixed(2), date: value('date'), description: value('description') };
    const file = form.elements.photo.files[0];
    const image = file ? await shrink(file) : null;
    const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'burger';
    const newPhoto = image ? `${slug}-${Date.now().toString(36)}.jpg` : '';
    await change((editing ? 'Update ' : 'Add ') + b.name, (current, extra) => {
      const old = current.find(x => x.id === id);
      if (editing && !old) throw new Error('That burger was deleted elsewhere. Sign in again.');
      const row = { ...b, photo: newPhoto || old?.photo || '' };
      if (newPhoto) {
        extra.push({ path: 'photos/' + newPhoto, base64: image });
        if (old?.photo && !current.some(x => x.id !== id && x.photo === old.photo)) extra.push({ path: 'photos/' + old.photo, remove: true });
      }
      return old ? current.map(x => x.id === id ? row : x) : [...current, row];
    });
    stopEdit();
    return 'Saved. The site updates in a minute or two.';
  });
});

function deleteBurger(target) {
  if (!confirm(`Delete ${target.name}?`)) return;
  run(null, 'Deleting…', async () => {
    await change('Delete ' + target.name, (current, extra) => {
      const old = current.find(x => x.id === target.id);
      if (old?.photo && !current.some(x => x.id !== old.id && x.photo === old.photo)) extra.push({ path: 'photos/' + old.photo, remove: true });
      return current.filter(x => x.id !== target.id);
    });
    if (editing === target.id) stopEdit();
    return 'Deleted.';
  });
}

/* Process page: plain text <-> the HTML between the two markers */
const MARKS = /(<!-- PROCESS START[\s\S]*?-->)([\s\S]*?)([ \t]*<!-- PROCESS END -->)/;

function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.body.children].map(n => (/^H\d$/.test(n.tagName) ? '## ' : '') + n.textContent.trim()).join('\n\n');
}
function textToHtml(text) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return text.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).map(block =>
    block.startsWith('## ') && !block.includes('\n')
      ? `      <h2>${esc(block.slice(3))}</h2>`
      : `      <p>${esc(block).replace(/\n/g, '<br>\n')}</p>`).join('\n');
}

$('processForm').addEventListener('submit', e => {
  e.preventDefault();
  run(e.target, 'Saving…', async () => {
    await commit('Update process page', async head => {
      const page = await readFile('process.html', head);
      if (!MARKS.test(page)) throw new Error('process.html is missing its PROCESS START / END comments.');
      return [{ path: 'process.html', content: page.replace(MARKS, (_, a, __, c) => `${a}\n${textToHtml($('processText').value)}\n${c}`) }];
    });
    return 'Process page saved.';
  });
});

$('settings').addEventListener('submit', e => {
  e.preventDefault();
  run(e.target, 'Saving…', async () => {
    const json = JSON.stringify({ web3formsKey: $('w3key').value.trim() }, null, 2) + '\n';
    await commit('Update form key', async () => [{ path: 'data/site.json', content: json }]);
    return 'Key saved.';
  });
});

/* Sign in. The token lives in this tab only and is forgotten when it closes. */
async function signIn(details) {
  gh = details;
  const info = await api('');
  if (info.permissions && !info.permissions.push) throw new Error('That token cannot write to this repository.');
  burgers = parseCSV(await readFile(CSV));
  const page = await readFile('process.html');
  // <br> becomes a newline again before reading the text
  $('processText').value = htmlToText((page.match(MARKS)?.[2] || '').replace(/<br>\s*/g, '\n'));
  $('w3key').value = JSON.parse(await readFile('data/site.json')).web3formsKey || '';
  try { sessionStorage.setItem('gh', JSON.stringify(gh)); } catch {}
  list();
  $('login').hidden = true;
  $('panel').hidden = false;
  return '';
}

$('login').addEventListener('submit', e => {
  e.preventDefault();
  const details = Object.fromEntries(['owner','repo','branch','token'].map(k => [k, $(k).value.trim()]));
  run(e.target, 'Signing in…', () => signIn(details).then(r => { $('token').value = ''; return r; }));
});
$('logout').onclick = () => { try { sessionStorage.removeItem('gh'); } catch {} location.reload(); };
$('cancel').onclick = stopEdit;

// Fill in username and repository from the web address: name.github.io/repo/
if (location.hostname.endsWith('.github.io')) {
  $('owner').value = location.hostname.split('.')[0];
  $('repo').value = location.pathname.split('/').length > 2 ? location.pathname.split('/')[1] : location.hostname;
}
try {
  const saved = JSON.parse(sessionStorage.getItem('gh'));
  if (saved) run(null, 'Signing in…', () => signIn(saved));
} catch {}
