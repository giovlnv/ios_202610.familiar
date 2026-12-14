import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (...files) => spawnSync('python3', ['scripts/validate_combos.py', ...files], { encoding: 'utf8' });

test('sample combo files are valid', () => {
  execFileSync('python3', ['scripts/validate_combos.py']);
});

test('validator rejects broken files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'combos-'));
  const good = JSON.parse(readFileSync('combos/m19-m21.json', 'utf8'));
  const bad = structuredClone(good);
  bad.readings[1].first = 'm19';
  bad.readings[0].keywords.en = ['one'];
  bad.readings[0].summary.en = 'Embrace the journey — too short!';
  delete bad.readings[0].reversed.both;
  writeFileSync(join(dir, 'm21-m19.json'), JSON.stringify(bad));
  const r = run(join(dir, 'm21-m19.json'));
  assert.equal(r.status, 1);
  for (const msg of ['file name m21-m19 should be m19-m21', 'want first=m21 second=m19', '1 items', 'banned "embrace"', 'banned "—"', 'words, want 30-70', 'want first, second, both'])
    assert.ok(r.stdout.includes(msg), msg);
});

test('validator checks the Portuguese side', () => {
  const dir = mkdtempSync(join(tmpdir(), 'combos-pt-'));
  const good = JSON.parse(readFileSync('combos/m00-m01.json', 'utf8'));
  writeFileSync(join(dir, 'm00-m01.json'), JSON.stringify(good));
  assert.equal(run('--require-pt', join(dir, 'm00-m01.json')).status, 0);
  const bad = structuredClone(good);
  bad.readings[0].summary.pt = 'Você está cansado e o Mágico pede uma jornada — sem plano.';
  bad.readings[0].advice.pt = 'Isso é um facto, então siga em frente agora.';
  delete bad.readings[1].jungian.pt;
  writeFileSync(join(dir, 'm00-m01.json'), JSON.stringify(bad));
  const r = run('--require-pt', join(dir, 'm00-m01.json'));
  assert.equal(r.status, 1);
  for (const msg of ['gendered address', 'banned "jornada"', 'banned "—"', '"facto" is not Brazilian', 'pt should name Mago', '1 of 18 texts missing'])
    assert.ok(r.stdout.includes(msg), msg);
});
