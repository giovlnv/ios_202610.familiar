// Packs a combos dir into combos-<version>.zip + manifest.json and, with --publish, puts them on the `combos` release.
// node scripts/pack_combos.mjs <combos-dir> [--out <dir>] [--publish]
// Rerun as more pairs land: each run gets a newer version, and phones fetch the new zip on their next launch.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';
import { validCombo, versionAt } from '../src/combos.ts';

const REPO = 'giovlnv/ios_202610.familiar';
const KEEP = 2;

/** Minified valid pair files in one zip; files that don't parse or don't match their name (still being written) are skipped. */
export function pack(dir, now = new Date()) {
  const entries = {};
  const skipped = [];
  for (const name of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    let data;
    try {
      data = JSON.parse(readFileSync(join(dir, name), 'utf8'));
    } catch {
      data = null;
    }
    if (validCombo(name, data)) entries[name] = new TextEncoder().encode(JSON.stringify(data));
    else skipped.push(name);
  }
  const version = versionAt(now);
  const zip = zipSync(entries, { level: 9 });
  return { zip, skipped, manifest: { version, file: `combos-${version}.zip`, pairs: Object.keys(entries).length } };
}

export function publish(out, manifest) {
  const gh = (...args) => execFileSync('gh', [...args, '-R', REPO], { encoding: 'utf8' });
  try {
    gh('release', 'view', 'combos');
  } catch {
    gh('release', 'create', 'combos', '--title', 'Card combinations', '--notes', 'Combos booklet text (issue #9). The app reads manifest.json and downloads the zip it names.');
  }
  gh('release', 'upload', 'combos', join(out, manifest.file), '--clobber');
  gh('release', 'upload', 'combos', join(out, 'manifest.json'), '--clobber');
  const zips = JSON.parse(gh('release', 'view', 'combos', '--json', 'assets'))
    .assets.map((a) => a.name)
    .filter((n) => /^combos-\d+\.zip$/.test(n))
    .sort();
  for (const old of zips.slice(0, -KEEP)) gh('release', 'delete-asset', 'combos', old, '--yes');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const dir = args.find((x, i) => !x.startsWith('--') && args[i - 1] !== '--out');
  const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'dist/combos';
  if (!dir) {
    console.error('usage: node scripts/pack_combos.mjs <combos-dir> [--out <dir>] [--publish]');
    process.exit(1);
  }
  const { zip, skipped, manifest } = pack(dir);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, manifest.file), zip);
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest));
  console.log(`${manifest.file}: ${manifest.pairs} pairs, ${(zip.length / 1e6).toFixed(1)} MB${skipped.length ? `, skipped ${skipped.join(' ')}` : ''}`);
  if (args.includes('--publish')) publish(out, manifest);
}
