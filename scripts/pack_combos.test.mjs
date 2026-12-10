import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { pack } from './pack_combos.mjs';

const reading = (first, second) => ({ first, second, title: { en: 'x' } });

test('packs valid pairs minified and skips the rest', () => {
  const dir = mkdtempSync(join(tmpdir(), 'combos-'));
  const ok = { pair: ['m19', 'm21'], by: 'claude', reviewed: false, readings: [reading('m19', 'm21'), reading('m21', 'm19')] };
  writeFileSync(join(dir, 'm19-m21.json'), JSON.stringify(ok, null, 2));
  writeFileSync(join(dir, 'm00-m01.json'), '{"pair":["m00",');
  writeFileSync(join(dir, 'm02-m03.json'), JSON.stringify(ok));
  writeFileSync(join(dir, 'notes.txt'), 'hi');
  const { zip, skipped, manifest } = pack(dir, new Date('2026-12-10T15:30:00Z'));
  assert.deepEqual(manifest, { version: 202612101530, file: 'combos-202612101530.zip', pairs: 1 });
  assert.deepEqual(skipped, ['m00-m01.json', 'm02-m03.json']);
  const files = unzipSync(zip);
  assert.deepEqual(Object.keys(files), ['m19-m21.json']);
  assert.equal(new TextDecoder().decode(files['m19-m21.json']), JSON.stringify(ok));
});
