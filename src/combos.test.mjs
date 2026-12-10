import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comboEntry, pairKey, parseManifest, parseVersion, readingOf, TOTAL_PAIRS, tx, updateCombos, validCombo, versionAt } from './combos.ts';

const reading = (first, second) => ({ first, second, title: { en: `${first} then ${second}` } });
const file = { pair: ['m19', 'm21'], by: 'claude', reviewed: false, readings: [reading('m19', 'm21'), reading('m21', 'm19')] };

test('one file per unordered pair, in deck order', () => {
  assert.equal(TOTAL_PAIRS, 3003);
  assert.equal(pairKey('m21', 'm19'), 'm19-m21');
  assert.equal(pairKey('m19', 'm21'), 'm19-m21');
  assert.equal(pairKey('pents04', 'wands10'), 'wands10-pents04');
  assert.equal(pairKey('swords14', 'cups12'), 'cups12-swords14');
  assert.equal(pairKey('m00', 'cups01'), 'm00-cups01');
});

test('order picks the reading', () => {
  assert.equal(readingOf(file, 'm19').title.en, 'm19 then m21');
  assert.equal(readingOf(file, 'm21').title.en, 'm21 then m19');
  assert.equal(readingOf(file, 'm00'), undefined);
});

test('portuguese falls back to english until written', () => {
  assert.equal(tx({ en: 'Joy' }, 'pt'), 'Joy');
  assert.equal(tx({ en: 'Joy', pt: 'Alegria' }, 'pt'), 'Alegria');
  assert.equal(tx({ en: 'Joy', pt: 'Alegria' }, 'en'), 'Joy');
});

test('only pair files come out of the zip', () => {
  assert.ok(comboEntry('m19-m21.json'));
  assert.ok(comboEntry('wands10-pents04.json'));
  assert.ok(!comboEntry('m21-m19.json'));
  assert.ok(!comboEntry('m19-m19.json'));
  assert.ok(!comboEntry('m19-m22.json'));
  assert.ok(!comboEntry('../m19-m21.json'));
  assert.ok(!comboEntry('combos/m19-m21.json'));
  assert.ok(!comboEntry('version.txt'));
});

test('a file is valid when its pair matches its name and both orders are there', () => {
  assert.ok(validCombo('m19-m21.json', file));
  assert.ok(!validCombo('m19-m20.json', file));
  assert.ok(!validCombo('m19-m21.json', { ...file, readings: [file.readings[0]] }));
  assert.ok(!validCombo('m19-m21.json', { ...file, readings: [file.readings[0], reading('m21', 'm21')] }));
  assert.ok(!validCombo('m19-m21.json', null));
});

test('manifest and version parsing', () => {
  assert.deepEqual(parseManifest('{"version":202612101530,"file":"combos-202612101530.zip","pairs":1000,"x":1}'), {
    version: 202612101530,
    file: 'combos-202612101530.zip',
    pairs: 1000,
  });
  assert.equal(parseManifest('{"version":1,"file":"../evil.zip","pairs":1}'), null);
  assert.equal(parseManifest('{"version":0,"file":"combos-0.zip","pairs":1}'), null);
  assert.equal(parseManifest('<html>'), null);
  assert.equal(parseVersion('202612101530\n'), 202612101530);
  assert.equal(parseVersion(''), 0);
  assert.equal(parseVersion(null), 0);
  assert.equal(parseVersion('abc'), 0);
  assert.equal(versionAt(new Date('2026-12-10T15:30:59Z')), 202612101530);
  assert.ok(versionAt(new Date('2026-12-10T15:31:00Z')) > versionAt(new Date('2026-12-10T15:30:00Z')));
});

const io = (local, manifest) => {
  const installed = [];
  return { installed, local: () => local, manifest: async () => manifest, install: async (m) => void installed.push(m.version) };
};

test('downloads when the release is newer, not otherwise', async () => {
  const m = (v) => JSON.stringify({ version: v, file: `combos-${v}.zip`, pairs: 3 });
  const fresh = io(0, m(5));
  assert.equal(await updateCombos(fresh), 'updated');
  assert.deepEqual(fresh.installed, [5]);
  const newer = io(4, m(5));
  assert.equal(await updateCombos(newer), 'updated');
  const same = io(5, m(5));
  assert.equal(await updateCombos(same), 'current');
  assert.deepEqual(same.installed, []);
  const older = io(6, m(5));
  assert.equal(await updateCombos(older), 'current');
  await assert.rejects(updateCombos(io(0, 'Not Found')));
});
