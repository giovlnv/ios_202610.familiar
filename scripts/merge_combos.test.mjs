import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { merge, mergePair } from './merge_combos.mjs';

const t = (en, pt) => (pt === undefined ? { en } : { en, pt });
const reading = (first, second, en, pt) => ({
  first,
  second,
  title: t(`${en} title`, pt && `${pt} título`),
  keywords: t([`${en} kw`], pt && [`${pt} pc`]),
  summary: t(`${en} summary`, pt && `${pt} resumo`),
  reversed: { first: t(`${en} rev`, pt && `${pt} inv`), second: t('x'), both: t('y') },
});
const file = (by, reviewed, en, pt, pair = ['m00', 'm01']) => ({
  pair,
  by,
  reviewed,
  readings: [reading(pair[0], pair[1], en, pt), reading(pair[1], pair[0], en, pt)],
});

test('English from the reviewed copy, pt from the pt copy', () => {
  const { data, stale } = mergePair(file('qwen', false, 'raw'), file('claude', true, 'old'), file('claude', false, 'old', 'velho'));
  assert.equal(data.by, 'claude');
  assert.equal(data.reviewed, true);
  assert.deepEqual(data.readings[0].title, { en: 'old title', pt: 'velho título' });
  assert.deepEqual(data.readings[1].keywords, { en: ['old kw'], pt: ['velho pc'] });
  assert.deepEqual(data.readings[1].reversed.first, { en: 'old rev', pt: 'velho inv' });
  assert.deepEqual(stale, []);
});

test('English from the format copy when the review copy is not reviewed; its own pt is ignored', () => {
  const { data } = mergePair(file('qwen', false, 'raw'), file('claude', false, 'other', 'outro'), undefined);
  assert.deepEqual(data.readings[0].title, { en: 'raw title' });
  assert.equal(data.reviewed, false);
});

test('pt translated from other English is dropped and reported', () => {
  const pt = file('claude', false, 'raw', 'cru');
  pt.readings[0].summary.en = 'older summary';
  pt.readings[1].keywords.en = ['older kw'];
  const { data, stale } = mergePair(file('qwen', false, 'raw'), undefined, pt);
  assert.deepEqual(data.readings[0].summary, { en: 'raw summary' });
  assert.deepEqual(data.readings[0].title, { en: 'raw title', pt: 'cru título' });
  assert.deepEqual(data.readings[1].keywords, { en: ['raw kw'] });
  assert.deepEqual(stale, ['m00>m01.summary', 'm01>m00.keywords']);
});

test('merge: union of pairs, invalid ones skipped, counts', () => {
  const root = mkdtempSync(join(tmpdir(), 'merge-'));
  const [format, review, pt, out] = ['format', 'review', 'pt', 'out'].map((d) => join(root, d));
  for (const d of [format, review, pt]) mkdirSync(d);
  const w = (dir, name, data) => writeFileSync(join(dir, name), typeof data === 'string' ? data : JSON.stringify(data));
  w(format, 'm00-m01.json', file('qwen', false, 'raw'));
  w(review, 'm00-m01.json', file('claude', true, 'rev'));
  w(pt, 'm00-m01.json', file('claude', false, 'raw', 'cru'));
  w(format, 'm00-m02.json', file('qwen', false, 'raw', undefined, ['m00', 'm02']));
  w(pt, 'm00-m02.json', file('claude', false, 'raw', 'cru', ['m00', 'm02']));
  w(format, 'm00-m03.json', '{"pair":');
  w(review, 'm00-m03.json', file('claude', true, 'rev', undefined, ['m00', 'm04']));
  const { counts, stale, skipped } = merge({ format, review, pt }, out);
  assert.deepEqual(counts, { total: 2, reviewed: 1, pt: 1, stale: 8 });
  assert.equal(stale[0], 'm00-m01 m00>m01.title');
  assert.deepEqual(skipped, ['m00-m03.json']);
  const a = JSON.parse(readFileSync(join(out, 'm00-m01.json'), 'utf8'));
  assert.deepEqual(a.readings[0].summary, { en: 'rev summary' });
  const b = JSON.parse(readFileSync(join(out, 'm00-m02.json'), 'utf8'));
  assert.deepEqual(b.readings[1].summary, { en: 'raw summary', pt: 'cru resumo' });
});
