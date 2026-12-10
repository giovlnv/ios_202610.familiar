import { Directory, File, Paths } from 'expo-file-system';
import { unzipSync } from 'fflate';
import { downloadRws, listDecks } from './decks';
import { ComboFile, comboEntry, Manifest, pairKey, parseVersion, updateCombos } from './combos';

const COMBOS_URL = 'https://github.com/giovlnv/ios_202610.familiar/releases/download/combos';
const HOUR = 3600_000;

const dir = () => new Directory(Paths.document, 'combos');
export const combosVersion = () => {
  const f = new File(dir(), 'version.txt');
  return f.exists ? parseVersion(f.textSync()) : 0;
};

export const writtenPairs = () => (dir().exists ? dir().list().filter((x) => x instanceof File && x.name.endsWith('.json')).length : 0);

export function loadCombo(a: string, b: string): ComboFile | null {
  const f = new File(dir(), `${pairKey(a, b)}.json`);
  if (!f.exists) return null;
  try {
    return JSON.parse(f.textSync()) as ComboFile;
  } catch {
    return null;
  }
}

const put = (f: File, data: string | Uint8Array) => (f.create({ overwrite: true }), f.write(data));

async function install(m: Manifest) {
  const tmp = new File(Paths.cache, 'combos.zip');
  if (tmp.exists) tmp.delete();
  await File.downloadFileAsync(`${COMBOS_URL}/${m.file}`, tmp);
  try {
    const next = new Directory(Paths.document, 'combos-new');
    if (next.exists) next.delete();
    next.create();
    const files = unzipSync(await tmp.bytes(), { filter: (x) => comboEntry(x.name) });
    for (const [name, data] of Object.entries(files)) put(new File(next, name), data);
    put(new File(next, 'version.txt'), String(m.version));
    if (dir().exists) dir().delete();
    next.rename('combos');
  } finally {
    tmp.delete();
  }
}

export type ComboStatus = 'idle' | 'downloading' | 'failed';
let status: ComboStatus = 'idle';
let checked = 0;
const listeners = new Set<() => void>();
export const comboStatus = () => status;
export const onCombos = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));
const setStatus = (s: ComboStatus) => ((status = s), listeners.forEach((fn) => fn()));

/** Installs a newer combos zip when the release has one; checks at most once an hour unless forced. */
export async function syncCombos(force = false) {
  if (status === 'downloading' || (!force && Date.now() - checked < HOUR)) return;
  checked = Date.now();
  try {
    await updateCombos({
      local: combosVersion,
      manifest: async () => {
        const r = await fetch(`${COMBOS_URL}/manifest.json`, { cache: 'no-store' });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      },
      install: async (m) => {
        setStatus('downloading');
        await install(m);
      },
    });
    setStatus('idle');
  } catch {
    setStatus('failed');
  }
}

/** First open: the Rider-Waite-Smith photos when there is no tarot deck yet, then the combos zip (two files, one step). */
export async function firstOpen() {
  const flag = new File(Paths.document, '.first-open-photos');
  if (!flag.exists) {
    try {
      if (!listDecks('tarot').length) await downloadRws(() => {});
      put(flag, String(Date.now()));
    } catch {}
  }
  await syncCombos();
}
