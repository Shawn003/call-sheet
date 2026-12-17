// Pure logic for the call sheet. No DOM here, so everything is easy to test.

export const STORAGE_KEY = 'callsheet:v1';

export function emptySheet() {
  return {
    day: { date: '', location: '', generalCall: '' },
    scenes: [], // { id, number, description, time }
    cast: [],   // { id, name, character, time }
  };
}

let counter = 0;
export function newId() {
  counter += 1;
  return Date.now().toString(36) + counter.toString(36);
}

// "09:30" -> 570. Missing or bad times sort to the end.
export function toMinutes(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time || '');
  if (!m) return Infinity;
  return Number(m[1]) * 60 + Number(m[2]);
}

// "13:05" -> "1:05 PM"
export function formatTime(time) {
  const mins = toMinutes(time);
  if (!Number.isFinite(mins)) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// "2026-12-18" -> "Friday, 18 December 2026"
export function formatDate(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
  if (!m) return '';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// Earliest first; rows without a time go last. Does not change the input.
export function byTime(items) {
  return [...items].sort((a, b) => {
    const x = toMinutes(a.time);
    const y = toMinutes(b.time);
    if (x === y) return 0;
    return x < y ? -1 : 1;
  });
}

// Makes any loaded data (localStorage, share link) safe to use.
export function normalizeSheet(data) {
  const sheet = emptySheet();
  if (!data || typeof data !== 'object') return sheet;
  const str = (v) => (typeof v === 'string' ? v : '');
  const day = data.day || {};
  sheet.day = {
    date: str(day.date),
    location: str(day.location),
    generalCall: str(day.generalCall),
  };
  const safeId = (v) => (typeof v === 'string' && /^[a-z0-9]{1,30}$/i.test(v) ? v : newId());
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  sheet.scenes = list(data.scenes).map((s) => ({
    id: safeId(s.id),
    number: str(s.number),
    description: str(s.description),
    time: str(s.time),
  }));
  sheet.cast = list(data.cast).map((c) => ({
    id: safeId(c.id),
    name: str(c.name),
    character: str(c.character),
    time: str(c.time),
  }));
  return sheet;
}

// Share links: the whole sheet goes in the URL, so no server is needed.
export function encodeSheet(sheet) {
  const bytes = new TextEncoder().encode(JSON.stringify(sheet));
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeSheet(text) {
  try {
    let b64 = text.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return normalizeSheet(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}

// ---- Paste a scene list as plain text ----
// One scene per line, for example:
//   1 | INT. KITCHEN - Breakfast | 09:00
//   Sc 12A, Car chase, 2:30 pm
//   Scene 4 - EXT. BEACH - Fight - 4pm

function to24(h, m, ampm) {
  let hour = Number(h);
  const min = Number(m || 0);
  if (min > 59) return '';
  if (ampm) {
    if (hour < 1 || hour > 12) return '';
    const pm = ampm.toLowerCase() === 'pm';
    if (pm && hour < 12) hour += 12;
    if (!pm && hour === 12) hour = 0;
  } else if (hour > 23) {
    return '';
  }
  return `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function parseSceneLine(line) {
  let rest = line.trim();
  if (!rest) return null;

  let time = '';
  rest = rest.replace(/\b([ap])\.m\.?\s*$/i, '$1m'); // "9:30 a.m." -> "9:30 am"
  const withMinutes = /(\d{1,2})[:.](\d{2})\s*(am|pm)?\s*$/i.exec(rest);
  const hourOnly = /\b(\d{1,2})\s*(am|pm)\s*$/i.exec(rest);
  if (withMinutes) {
    time = to24(withMinutes[1], withMinutes[2], withMinutes[3]);
    rest = rest.slice(0, withMinutes.index);
  } else if (hourOnly) {
    time = to24(hourOnly[1], '0', hourOnly[2]);
    rest = rest.slice(0, hourOnly.index);
  }

  let number = '';
  const num = /^(?:sc(?:ene)?\.?\s*#?\s*)?(\d+[a-z]?)\b/i.exec(rest);
  if (num) {
    number = num[1].toUpperCase();
    rest = rest.slice(num[0].length);
  }

  const description = rest
    .replace(/^[\s|,.:\-–—@]+/, '')
    .replace(/[\s|,:\-–—@]+$/, '');

  if (!number && !time) return null;
  return { number, description, time };
}

export function parseSceneList(text) {
  const scenes = [];
  const skipped = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const scene = parseSceneLine(line);
    if (scene) scenes.push({ id: newId(), ...scene });
    else skipped.push(line.trim());
  }
  return { scenes, skipped };
}
