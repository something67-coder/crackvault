/* Optional: paste a Discord webhook URL here to forward suggestions. */
const CONFIG = { webhook: "" };

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

$$('.tab').forEach(tab => tab.addEventListener('click', () => {
  $$('.tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');
  const clients = tab.dataset.tab === 'clients';
  $('#view-clients').hidden = !clients;
  $('#view-suggest').hidden = clients;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}));

const grid = $('#grid');
$('#search').addEventListener('input', e => {
  const q = e.target.value.trim().toLowerCase();
  let shown = 0;
  $$('.card', grid).forEach(card => {
    const hit = !q || (card.dataset.name + ' ' + card.dataset.tags).includes(q);
    card.style.display = hit ? '' : 'none';
    if (hit) shown++;
  });
  $('#count').textContent = `Showing ${shown} of ${$$('.card', grid).length}`;
});

const modal = $('#modal');
let lastFocus = null;

function openModal(card) {
  lastFocus = card;
  $('#mPh').textContent    = $('.ph', card).textContent;
  $('#mTitle').textContent = $('h3', card).textContent;
  $('#mMeta').textContent  = $('.meta', card).textContent;
  $('#mDesc').textContent  = $('.desc', card).textContent;
  $('#mTags').innerHTML    = $('.tags', card).innerHTML;

  const old = $('#mImg');
  if (old) old.remove();
  const src = $('img', card);
  if (src) {
    const img = document.createElement('img');
    img.id = 'mImg';
    img.alt = $('h3', card).textContent + ' preview';
    img.src = src.getAttribute('src');
    img.onerror = () => img.remove();
    $('.modal-thumb').appendChild(img);
  }

  const file = card.dataset.file;
  const dl = $('#mDl');
  dl.href = file;
  dl.setAttribute('download', file.split('/').pop());
  $('#mFile').textContent = file;

  modal.hidden = false;
  document.body.style.overflow = 'hidden';
  $('.modal-x').focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.style.overflow = '';
  if (lastFocus) lastFocus.focus();
}

grid.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (card) openModal(card);
});
$$('[data-close]').forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

$('#mDl').addEventListener('click', () => {
  const t = $('#toast');
  t.textContent = 'Download starting…';
  t.classList.add('on');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('on'), 2200);
});

const KEY = 'cv_suggestions_v1', NAME_KEY = 'cv_name', log = $('#chatLog');
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const save = l => localStorage.setItem(KEY, JSON.stringify(l.slice(-200)));

function render() {
  const list = load();
  log.innerHTML = '';
  if (!list.length) {
    log.innerHTML = '<p class="hint" style="margin:auto;text-align:center">No suggestions yet — be the first.</p>';
    return;
  }
  list.forEach(m => {
    const el = document.createElement('div');
    el.className = 'msg';
    el.innerHTML = `<div class="av"></div>
      <div class="msg-body">
        <div class="msg-top"><span class="msg-name"></span>
        <span class="msg-time">${new Date(m.t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>
        <div class="msg-text"></div>
        <button class="vote" data-id="${m.id}">▲ <span>${m.votes || 0}</span></button>
      </div>`;
    $('.av', el).textContent = m.name.slice(0, 1).toUpperCase();
    $('.msg-name', el).textContent = m.name;
    $('.msg-text', el).textContent = m.text;
    log.appendChild(el);
  });
  log.scrollTop = log.scrollHeight;
}

log.addEventListener('click', e => {
  const btn = e.target.closest('.vote');
  if (!btn) return;
  const list = load(), m = list.find(x => x.id === btn.dataset.id);
  if (!m) return;
  m.votes = (m.votes || 0) + 1;
  save(list);
  btn.querySelector('span').textContent = m.votes;
  btn.classList.add('on');
});

$('#chatForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = ($('#chatName').value || 'anon').trim().slice(0, 24);
  const text = $('#chatText').value.trim();
  if (!text) return;
  const list = load();
  list.push({ id: Math.random().toString(36).slice(2), name, text, t: Date.now(), votes: 0 });
  save(list);
  localStorage.setItem(NAME_KEY, name);
  $('#chatText').value = '';
  render();
  if (CONFIG.webhook) {
    fetch(CONFIG.webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: `**${name}** suggested: ${text}` })
    }).catch(() => {});
  }
});

$('#chatText').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chatForm').requestSubmit(); }
});

$('#chatName').value = localStorage.getItem(NAME_KEY) || '';
$('#yr').textContent = new Date().getFullYear();
render();