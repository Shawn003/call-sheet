// Connects the page to the logic in sheet.js.
import {
  STORAGE_KEY, emptySheet, newId, normalizeSheet, byTime,
  formatTime, formatDate, encodeSheet, decodeSheet, parseSceneList,
} from './sheet.js';

const $ = (sel) => document.querySelector(sel);

let state = emptySheet();
let shared = false; // true when opened from a share link (read-only)

// ---------- saving ----------
function load() {
  try {
    return normalizeSheet(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return emptySheet();
  }
}

function save() {
  if (shared) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked: the app still works for this visit
  }
}

// ---------- helpers ----------
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, 2500);
}

// ---------- edit view ----------
const FIELDS = {
  scenes: [
    { key: 'number', label: 'Scene', type: 'text', placeholder: '12A' },
    { key: 'description', label: 'Description', type: 'text', placeholder: 'INT. KITCHEN - Breakfast' },
    { key: 'time', label: 'Time', type: 'time' },
  ],
  cast: [
    { key: 'name', label: 'Name', type: 'text', placeholder: 'Actor name' },
    { key: 'character', label: 'Character', type: 'text', placeholder: 'Role' },
    { key: 'time', label: 'Call', type: 'time' },
  ],
};

function renderRows(listName) {
  const rows = state[listName].map((item) => `
    <div class="row ${listName}">
      ${FIELDS[listName].map((f) => `
        <label><span>${f.label}</span>
          <input type="${f.type}" value="${escapeHtml(item[f.key])}"
            placeholder="${f.placeholder || ''}"
            data-list="${listName}" data-id="${escapeHtml(item.id)}" data-key="${f.key}">
        </label>`).join('')}
      <button type="button" class="remove" aria-label="Remove"
        data-remove="${listName}" data-id="${escapeHtml(item.id)}">✕</button>
    </div>`).join('');
  $(`#${listName === 'scenes' ? 'scene' : 'cast'}-rows`).innerHTML =
    rows || '<p class="empty">Nothing added yet.</p>';
}

function renderEdit() {
  document.querySelectorAll('[data-day]').forEach((input) => {
    input.value = state.day[input.dataset.day];
  });
  renderRows('scenes');
  renderRows('cast');
}

function addRow(listName, focus = true) {
  const item = listName === 'scenes'
    ? { id: newId(), number: '', description: '', time: '' }
    : { id: newId(), name: '', character: '', time: '' };
  state[listName].push(item);
  save();
  renderRows(listName);
  if (focus) document.querySelector(`[data-id="${item.id}"]`)?.focus();
}

// ---------- sheet view ----------
function renderSheet() {
  const { day } = state;
  const cast = byTime(state.cast);
  const scenes = byTime(state.scenes);

  const castRows = cast.map((c) => `
    <li><time>${formatTime(c.time)}</time>
      <div><strong>${escapeHtml(c.name || 'Unnamed')}</strong>
      ${c.character ? `<span>as ${escapeHtml(c.character)}</span>` : ''}</div>
    </li>`).join('');

  const sceneRows = scenes.map((s) => `
    <li><time>${formatTime(s.time)}</time>
      <div><strong>${s.number ? `Sc ${escapeHtml(s.number)}` : 'Scene'}</strong>
      ${s.description ? `<span>${escapeHtml(s.description)}</span>` : ''}</div>
    </li>`).join('');

  $('#sheet').innerHTML = `
    <header class="sheet-head">
      <p class="eyebrow">Call sheet</p>
      <h2>${escapeHtml(formatDate(day.date) || 'Date not set')}</h2>
      <dl>
        <div><dt>Location</dt><dd>${escapeHtml(day.location || '—')}</dd></div>
        <div class="general-call"><dt>General call</dt><dd>${formatTime(day.generalCall)}</dd></div>
      </dl>
    </header>
    <section>
      <h3>Cast calls</h3>
      ${castRows ? `<ol class="timeline">${castRows}</ol>` : '<p class="empty">No cast added.</p>'}
    </section>
    <section>
      <h3>Scenes</h3>
      ${sceneRows ? `<ol class="timeline">${sceneRows}</ol>` : '<p class="empty">No scenes added.</p>'}
    </section>`;
}

// ---------- tabs ----------
function showTab(tab) {
  document.querySelectorAll('#tabs button').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tab);
  });
  $('#edit-view').hidden = tab !== 'edit';
  $('#sheet-view').hidden = tab !== 'sheet';
  if (tab === 'sheet') renderSheet();
}

// ---------- events ----------
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.day) {
    state.day[el.dataset.day] = el.value;
    save();
  } else if (el.dataset.list) {
    const item = state[el.dataset.list].find((x) => x.id === el.dataset.id);
    if (item) {
      item[el.dataset.key] = el.value;
      save();
    }
  }
});

document.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;

  if (el.dataset.tab) showTab(el.dataset.tab);

  if (el.dataset.add) addRow(el.dataset.add);

  if (el.dataset.remove) {
    const list = el.dataset.remove;
    state[list] = state[list].filter((x) => x.id !== el.dataset.id);
    save();
    renderRows(list);
  }
});

$('#paste-fill').addEventListener('click', () => {
  const { scenes, skipped } = parseSceneList($('#paste-text').value);
  state.scenes.push(...scenes);
  save();
  renderRows('scenes');
  $('#paste-result').textContent = `Added ${scenes.length} scene(s).`
    + (skipped.length ? ` Couldn't read ${skipped.length} line(s): ${skipped.join(' / ')}` : '');
  if (scenes.length) $('#paste-text').value = '';
});

$('#clear-all').addEventListener('click', () => {
  if (!window.confirm('Clear the whole call sheet?')) return;
  state = emptySheet();
  save();
  renderEdit();
});

$('#share').addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}#s=${encodeSheet(state)}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Call sheet', url });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return; // user closed the share menu
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied. Anyone with it can open this sheet.');
  } catch {
    window.prompt('Copy this link:', url);
  }
});

$('#print').addEventListener('click', () => window.print());
window.addEventListener('beforeprint', renderSheet);

// a new share link pasted into the address bar: load it
window.addEventListener('hashchange', () => location.reload());

$('#copy-shared').addEventListener('click', () => {
  const own = load();
  const hasOwn = own.day.date || own.day.location || own.scenes.length || own.cast.length;
  if (hasOwn && !window.confirm('This will replace the call sheet saved on this device. Continue?')) return;
  shared = false;
  save();
  history.replaceState(null, '', location.pathname);
  document.body.classList.remove('shared');
  $('#shared-banner').hidden = true;
  renderEdit();
  showTab('edit');
  toast('Saved as your own sheet.');
});

// ---------- start ----------
function start() {
  const match = /^#s=(.+)$/.exec(location.hash);
  const fromLink = match && decodeSheet(match[1]);
  if (fromLink) {
    state = fromLink;
    shared = true;
    document.body.classList.add('shared');
    $('#shared-banner').hidden = false;
    showTab('sheet');
    return;
  }
  state = load();
  renderEdit();
  showTab('edit');
  if (match) toast("That share link is broken, so your own sheet is shown.");
}

start();
