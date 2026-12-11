import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { merge } from './merge_combos.mjs';

const file = (by, reviewed, pt) => {
  const r = (first, second) => ({ first, second, title: pt ? { en: 'x', pt: 'y' } : { en: 'x' } });
  return { pair: ['m00', 'm01'], by, reviewed, readings: [r('m00', 'm01'), r('m01', 'm00')] };
};

test('prefers a copy with pt, then a reviewed one, then the first valid one', () => {
  const root = mkdtempSync(join(tmpdir(), 'merge-'));
  const [pt, rev, raw, out] = ['pt', 'rev', 'raw', 'out'].map((d) => join(root, d));
  for (const d of [pt, rev, raw]) mkdirSync(d);
  writeFileSync(join(pt, 'm00-m01.json'), JSON.stringify(file('pt', true, false)));
  writeFileSync(join(rev, 'm00-m01.json'), JSON.stringify(file('rev', true, false)));
  writeFileSync(join(raw, 'm00-m01.json'), JSON.stringify(file('raw', false, true)));
  writeFileSync(join(pt, 'm00-m02.json'), '{"pair":');
  writeFileSync(join(raw, 'm00-m02.json'), JSON.stringify({ ...file('raw', false, false), pair: ['m00', 'm02'], readings: file('raw', false, false).readings.map((r) => ({ ...r, first: r.first === 'm01' ? 'm02' : r.first, second: r.second === 'm01' ? 'm02' : r.second })) }));
  assert.deepEqual(merge([pt, rev, raw], out), { total: 2, reviewed: 0, pt: 1 });
  assert.equal(JSON.parse(readFileSync(join(out, 'm00-m01.json'), 'utf8')).by, 'raw');
  assert.equal(JSON.parse(readFileSync(join(out, 'm00-m02.json'), 'utf8')).by, 'raw');
  assert.deepEqual(merge([pt, rev], join(root, 'out2')), { total: 1, reviewed: 1, pt: 0 });
});
