// Merges the committed combos of several worktrees and packs them: per pair, a copy with Portuguese, else a reviewed one, else the first valid one.
// node scripts/merge_combos.mjs [--publish] [<worktree>...]   (defaults to the pt, review and qwen worktrees; uncommitted files are ignored)
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validCombo } from '../src/combos.ts';
import { pack, publish } from './pack_combos.mjs';

const TREES = ['familiar-combos-pt', 'familiar-combos-review', 'familiar-combos'].map((w) => join(homedir(), 'wt', w));

const rank = (d) => (d.readings.some((r) => r.title.pt) ? 2 : 0) + (d.reviewed ? 1 : 0);

/** Best valid copy of each pair across dirs, earlier dirs winning ties. */
export function merge(dirs, out) {
  const best = {};
  for (const dir of dirs) {
    for (const name of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      let data;
      try {
        data = JSON.parse(readFileSync(join(dir, name), 'utf8'));
      } catch {
        continue;
      }
      if (validCombo(name, data) && (!best[name] || rank(data) > best[name].rank)) best[name] = { path: join(dir, name), rank: rank(data) };
    }
  }
  mkdirSync(out, { recursive: true });
  const counts = { total: 0, reviewed: 0, pt: 0 };
  for (const [name, { path, rank: r }] of Object.entries(best)) {
    copyFileSync(path, join(out, name));
    counts.total++;
    if (r & 1) counts.reviewed++;
    if (r & 2) counts.pt++;
  }
  return counts;
}

/** The combos/ dir of a worktree as committed at HEAD. */
function committed(tree, tmp) {
  const dir = mkdtempSync(join(tmp, 'tree-'));
  execSync(`git -C '${tree}' archive HEAD combos | tar -x -C '${dir}'`);
  return join(dir, 'combos');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const trees = args.filter((x) => !x.startsWith('--'));
  const tmp = mkdtempSync(join(tmpdir(), 'combos-merge-'));
  const dirs = (trees.length ? trees : TREES).filter((t) => existsSync(t)).map((t) => committed(t, tmp));
  const counts = merge(dirs, join(tmp, 'merged'));
  const { zip, manifest } = pack(join(tmp, 'merged'));
  const out = join(tmp, 'dist');
  mkdirSync(out);
  writeFileSync(join(out, manifest.file), zip);
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest));
  console.log(`${manifest.file}: ${counts.total} pairs, ${counts.reviewed} reviewed, ${counts.pt} with pt (${tmp})`);
  if (args.includes('--publish')) publish(out, manifest);
}
