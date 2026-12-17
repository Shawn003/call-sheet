import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  toMinutes, formatTime, byTime, normalizeSheet, emptySheet,
  encodeSheet, decodeSheet, parseSceneLine, parseSceneList,
} from '../src/sheet.js';

test('toMinutes reads HH:MM and puts bad times last', () => {
  assert.equal(toMinutes('09:30'), 570);
  assert.equal(toMinutes(''), Infinity);
  assert.equal(toMinutes('soon'), Infinity);
});

test('formatTime shows 12-hour time', () => {
  assert.equal(formatTime('00:15'), '12:15 AM');
  assert.equal(formatTime('09:05'), '9:05 AM');
  assert.equal(formatTime('12:00'), '12:00 PM');
  assert.equal(formatTime('18:45'), '6:45 PM');
  assert.equal(formatTime(''), '—');
});

test('byTime sorts earliest first, missing times last, without changing input', () => {
  const items = [{ time: '14:00' }, { time: '' }, { time: '07:30' }];
  const sorted = byTime(items);
  assert.deepEqual(sorted.map((x) => x.time), ['07:30', '14:00', '']);
  assert.equal(items[0].time, '14:00');
});

test('normalizeSheet fixes broken or missing data', () => {
  assert.deepEqual(normalizeSheet(null), emptySheet());
  const s = normalizeSheet({ day: { location: 42 }, scenes: [null, { number: '1' }], cast: 'x' });
  assert.equal(s.day.location, '');
  assert.equal(s.scenes.length, 1);
  assert.equal(s.scenes[0].number, '1');
  assert.ok(s.scenes[0].id);
  assert.deepEqual(s.cast, []);
});

test('share link round-trips, including Malayalam text', () => {
  const sheet = normalizeSheet({
    day: { date: '2026-12-18', location: 'ഫോർട്ട് കൊച്ചി', generalCall: '06:30' },
    cast: [{ id: 'a', name: 'Anu', character: 'Meera', time: '07:00' }],
  });
  const back = decodeSheet(encodeSheet(sheet));
  assert.deepEqual(back, sheet);
});

test('share link cannot inject HTML through ids', () => {
  const evil = normalizeSheet({ scenes: [{ id: '"><img src=x onerror=alert(1)>', number: '1' }] });
  assert.match(evil.scenes[0].id, /^[a-z0-9]+$/i);
});

test('decodeSheet returns null for a broken link', () => {
  assert.equal(decodeSheet('not*valid'), null);
});

test('parseSceneLine handles common formats', () => {
  assert.deepEqual(parseSceneLine('1 | INT. KITCHEN - Breakfast | 09:00'),
    { number: '1', description: 'INT. KITCHEN - Breakfast', time: '09:00' });
  assert.deepEqual(parseSceneLine('Sc 12a, Car chase, 2:30 pm'),
    { number: '12A', description: 'Car chase', time: '14:30' });
  assert.deepEqual(parseSceneLine('Scene 4 - EXT. BEACH - Fight - 4pm'),
    { number: '4', description: 'EXT. BEACH - Fight', time: '16:00' });
  assert.deepEqual(parseSceneLine('7. Rooftop, 12am'),
    { number: '7', description: 'Rooftop', time: '00:00' });
  assert.deepEqual(parseSceneLine('1 | Kitchen | 9:30 a.m.'),
    { number: '1', description: 'Kitchen', time: '09:30' });
});

test('parseSceneList skips blank and unreadable lines', () => {
  const { scenes, skipped } = parseSceneList('1 | Kitchen | 9:00\n\njust some notes\n2 | Beach | 25:00');
  assert.equal(scenes.length, 2);
  assert.equal(scenes[1].time, ''); // 25:00 is not a real time
  assert.deepEqual(skipped, ['just some notes']);
});
