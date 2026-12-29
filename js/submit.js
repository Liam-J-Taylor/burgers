'use strict';
const form = document.getElementById('suggest');
const status = document.getElementById('status');
const button = form.querySelector('button');
let key = '';

fetch('data/site.json', { cache: 'no-cache' }).then(r => r.json()).then(c => { key = c.web3formsKey; })
  .catch(() => {}).finally(() => {
    if (!key) { button.disabled = true; status.textContent = 'Suggestions are not switched on yet.'; }
  });

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!key) return;
  const data = new FormData(form);
  data.append('access_key', key);
  data.append('subject', 'Burger suggestion: ' + data.get('place'));
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const res = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: data, headers: { Accept: 'application/json' } });
    if (!res.ok || !(await res.json()).success) throw new Error();
    form.reset();
    status.textContent = 'Sent. Thanks for the tip.';
  } catch {
    status.textContent = 'That did not send. Try again in a minute.';
  }
  button.disabled = false;
});
