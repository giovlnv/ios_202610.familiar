// Merges the committed combos of the format, review and pt worktrees field by field and packs them.
// English comes from the review copy when it is reviewed, else from the format copy; Portuguese comes from the pt copy,
// but only where the English it was translated from is the English being published (otherwise it is dropped as stale).
// node scripts/merge_combos.mjs [--publish]   (uncommitted files are ignored)
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validCombo } from '../src/combos.ts';
import { pack, publish } from './pack_combos.mjs';

const WT = join(homedir(), 'wt');
const TREES = { format: join(WT, 'familiar-combos'), review: join(WT, 'familiar-combos-review'), pt: join(WT, 'familiar-combos-pt') };
const REPORT = join(homedir(), 'combos-runs', 'stale-pt.txt');

const read = (dir, name) => {
  try {
    return JSON.parse(readFileSync(join(dir, name), 'utf8'));
  } catch {
    return undefined;
  }
};
const names = (dir) => (dir && existsSync(dir) ? readdirSync(dir).filter((x) => x.endsWith('.json')) : []);
const isText = (v) => !!v && typeof v === 'object' && 'en' in v;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** English copy of `node` with pt from `ptNode` where it was translated from the same English; the rest go to `stale`. */
function fill(node, ptNode, path, stale) {
  if (isText(node)) {
    const t = { en: node.en };
    if (isText(ptNode) && ptNode.pt !== undefined) {
      if (same(ptNode.en, node.en)) t.pt = ptNode.pt;
      else stale.push(path);
    }
    return t;
  }
  if (Array.isArray(node)) return node.map((v, i) => fill(v, ptNode?.[i], `${path}[${i}]`, stale));
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, fill(v, ptNode?.[k], `${path}.${k}`, stale)]));
  }
  return node;
}

/** One pair: English from the reviewed (else format) copy, pt from the pt copy. */
export function mergePair(format, review, pt) {
  const base = review?.reviewed ? review : (format ?? review ?? pt);
  const stale = [];
  const readings = base.readings.map((r) => {
    const p = pt?.readings?.find?.((x) => x.first === r.first && x.second === r.second);
    return fill(r, p, `${r.first}>${r.second}`, stale);
  });
  return { data: { ...base, readings }, stale };
}

/** Merges the combos dirs into `out`; returns counts, the stale pt fields and the skipped pairs. */
export function merge({ format, review, pt }, out) {
  mkdirSync(out, { recursive: true });
  const counts = { total: 0, reviewed: 0, pt: 0, stale: 0 };
  const stale = [];
  const skipped = [];
  for (const name of [...new Set([format, review, pt].flatMap(names))].sort()) {
    const [f, r, p] = [format, review, pt].map((d) => (d ? read(d, name) : undefined));
    const ok = (x) => (validCombo(name, x) ? x : undefined);
    const m = (ok(f) || ok(r) || ok(p)) && mergePair(ok(f), ok(r), p);
    if (!m || !validCombo(name, m.data)) {
      skipped.push(name);
      continue;
    }
    writeFileSync(join(out, name), JSON.stringify(m.data, null, 2));
    counts.total++;
    if (m.data.reviewed) counts.reviewed++;
    if (m.data.readings.some((x) => JSON.stringify(x).includes('"pt":'))) counts.pt++;
    counts.stale += m.stale.length;
    stale.push(...m.stale.map((s) => `${name.slice(0, -5)} ${s}`));
  }
  return { counts, stale, skipped };
}

/** The combos/ dir of a worktree as committed at HEAD. */
function committed(tree, tmp) {
  const dir = mkdtempSync(join(tmp, 'tree-'));
  execSync(`git -C '${tree}' archive HEAD combos | tar -x -C '${dir}'`);
  return join(dir, 'combos');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tmp = mkdtempSync(join(tmpdir(), 'combos-merge-'));
  const dirs = Object.fromEntries(Object.entries(TREES).map(([k, t]) => [k, existsSync(t) ? committed(t, tmp) : undefined]));
  const { counts, stale, skipped } = merge(dirs, join(tmp, 'merged'));
  for (const s of skipped) console.warn(`skipped invalid ${s}`);
  mkdirSync(dirname(REPORT), { recursive: true });
  writeFileSync(REPORT, stale.map((s) => `${s}\n`).join(''));
  const { zip, manifest } = pack(join(tmp, 'merged'));
  const out = join(tmp, 'dist');
  mkdirSync(out);
  writeFileSync(join(out, manifest.file), zip);
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest));
  console.log(`${manifest.file}: ${counts.total} pairs, ${counts.reviewed} reviewed, ${counts.pt} with pt, ${counts.stale} pt texts dropped as stale (${REPORT}; ${tmp})`);
  if (process.argv.includes('--publish')) publish(out, manifest);
}
