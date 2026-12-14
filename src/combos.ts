// Card combinations booklet (#9): file shape, lookup and the version check. Pure, so node can test it.
// One file per unordered pair (combos/<a>-<b>.json, a before b in deck order) holding both orders.
// The files ship as a zip on the `combos` release, next to the deck photos; manifest.json there names the newest.

/** English now; `pt` gets filled in later, same as the card study's {pt, en}. */
export type T<V = string> = { en: V; pt?: V };

export type Reading = {
  first: string;
  second: string;
  title: T;
  keywords: T<string[]>;
  summary: T;
  negative: T;
  advice: T;
  reversed: { first: T; second: T; both: T };
  jungian: T;
};

export type ComboFile = {
  pair: [string, string];
  by: 'claude' | 'qwen';
  reviewed: boolean;
  readings: [Reading, Reading];
};

export type Manifest = { version: number; file: string; pairs: number };

const two = (n: number) => String(n).padStart(2, '0');
const ORDER = [
  ...Array.from({ length: 22 }, (_, i) => `m${two(i)}`),
  ...['wands', 'cups', 'swords', 'pents'].flatMap((s) => Array.from({ length: 14 }, (_, i) => `${s}${two(i + 1)}`)),
];
export const TOTAL_PAIRS = (ORDER.length * (ORDER.length - 1)) / 2;
export const isComboCard = (id: string) => ORDER.includes(id);

/** File name (without .json) holding both orders of the pair a, b. */
export const pairKey = (a: string, b: string) => (ORDER.indexOf(a) < ORDER.indexOf(b) ? `${a}-${b}` : `${b}-${a}`);

/** The reading where `first` came out first. */
export const readingOf = (file: ComboFile, first: string) => file.readings.find((r) => r.first === first);

/** Portuguese when asked for and written, English otherwise. */
export const tx = <V>(t: T<V>, lang: string): V => (lang === 'pt' && t.pt !== undefined ? t.pt : t.en);

/** Zip entries worth keeping: `<a>-<b>.json` for two different cards in deck order. Anything else is skipped. */
export function comboEntry(name: string) {
  const m = name.match(/^([a-z]+\d\d)-([a-z]+\d\d)\.json$/);
  return !!m && isComboCard(m[1]) && isComboCard(m[2]) && ORDER.indexOf(m[1]) < ORDER.indexOf(m[2]);
}

/** A combo file the app can show: the pair matches its name and both orders are there. */
export function validCombo(name: string, data: unknown): data is ComboFile {
  const d = data as ComboFile;
  if (!comboEntry(name) || !Array.isArray(d?.pair) || `${d.pair[0]}-${d.pair[1]}.json` !== name || d.readings?.length !== 2) return false;
  return d.readings.every((r) => d.pair.includes(r.first) && d.pair.includes(r.second) && r.first !== r.second && !!r.title?.en);
}

export function parseManifest(text: string): Manifest | null {
  try {
    const m = JSON.parse(text) as Manifest;
    const ok = Number.isInteger(m.version) && m.version > 0 && /^combos-\d+\.zip$/.test(m.file) && Number.isInteger(m.pairs);
    return ok ? { version: m.version, file: m.file, pairs: m.pairs } : null;
  } catch {
    return null;
  }
}

/** The installed version from combos/version.txt; 0 when nothing is installed. */
export const parseVersion = (text: string | null | undefined) => {
  const n = Number((text ?? '').trim());
  return Number.isInteger(n) && n > 0 ? n : 0;
};

/** Publish version: the UTC minute it was packed, so each publish is newer than the last. */
export const versionAt = (d: Date) => Number(d.toISOString().slice(0, 16).replace(/\D/g, ''));

export type ComboIO = { local: () => number; manifest: () => Promise<string>; install: (m: Manifest) => Promise<void> };

/** Fetch the manifest and install its zip when it is newer than what the phone has. */
export async function updateCombos(io: ComboIO): Promise<'current' | 'updated'> {
  const m = parseManifest(await io.manifest());
  if (!m) throw new Error('Bad combos manifest');
  if (m.version <= io.local()) return 'current';
  await io.install(m);
  return 'updated';
}
