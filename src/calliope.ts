/** Familiar's books from the calliope api on ares (same address and token as Backups, kept in the keychain).
 * The tester build has its own address and token and uses only the /familiar/books routes: no progress, no backups. */
import { Directory, File, Paths } from 'expo-file-system';
import { getAres } from './sync';
import { isTester } from './variant';

export type CalliopeBook = { id: number; title: string; authors: string[]; audio: boolean; complete: boolean; sections: number; seconds: number };

/** Book folders from the GitHub library era → calibre ids. Rider-Waite has no calliope audio and stays as it is. */
export const SLUG_IDS: Record<string, number> = {
  'seventy-eight-degrees-of-wisdom-o8uu': 457,
  'tarot-and-the-archetypal-journey-rmj1': 455,
  'the-pictorial-guide-to-the-tarot-um13': 458,
  'man-and-his-symbols-x78c': 456,
};

export const folderFor = (id: number) => Object.keys(SLUG_IDS).find((k) => SLUG_IDS[k] === id) ?? `calliope-${id}`;

/** calibre id of a book folder: GitHub-era slug, a `calliope-<id>` folder, or book.json's calibre_id */
export function idOf(folder: string, book?: { calibre_id?: number } | null): number | undefined {
  return SLUG_IDS[folder] ?? (Number(folder.match(/^calliope-(\d+)$/)?.[1]) || undefined) ?? book?.calibre_id;
}

let ares: { url: string; token: string } | null = null;
export const loadConnection = async () => (ares = await getAres(isTester ? 'calliope' : 'ares'));
export const connected = () => !!ares;

const timed = (ms: number) => {
  const ctl = new AbortController();
  setTimeout(() => ctl.abort(), ms);
  return ctl.signal;
};

const auth = () => (ares ? { Authorization: `Bearer ${ares.token}` } : undefined);

/** the same audio file Calliope plays: section n of calliope's book.json is audiobook track n */
export const audioUrl = (id: number, track: number, name: string) =>
  ares ? { uri: isTester ? `${ares.url}/familiar/books/${id}/audio/${name}` : `${ares.url}/audiobooks/${id}/tracks/${track}`, headers: auth() } : null;

export const originalUrl = (id: number) => (ares ? { uri: `${ares.url}${isTester ? `/familiar/books/${id}/file` : `/read/calliope/${id}/file`}`, headers: auth() } : null);

export const SETUP = isTester ? 'Add the address and token in Settings → Books.' : 'Add the ares address and token in Settings → Backups.';

/** a book without audio, for the own-book import (tester build) */
export async function downloadEpub(id: number) {
  const src = originalUrl(id);
  if (!src) throw new Error(SETUP);
  const dir = new Directory(Paths.cache, 'calliope');
  dir.create({ idempotent: true, intermediates: true });
  const dest = new File(dir, `calliope-${id}.epub`);
  if (dest.exists) dest.delete();
  await File.downloadFileAsync(src.uri, dest, { headers: src.headers, idempotent: true });
  return dest.uri;
}

async function get(path: string, ms = 20000) {
  if (!ares) throw new Error(SETUP);
  const r = await fetch(`${ares.url}${path}`, { headers: auth(), cache: 'no-store', signal: timed(ms) });
  if (r.status === 401) throw new Error('ares refused the token');
  return r;
}

export async function listCalliope(): Promise<CalliopeBook[]> {
  const r = await get('/familiar/books');
  if (!r.ok) throw new Error(`ares ${r.status}`);
  return r.json();
}

/** book.json text, or null when calliope has no audio for it (yet) */
export async function bookJsonText(id: number): Promise<string | null> {
  const r = await get(`/familiar/books/${id}/book.json`, 30000);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`ares ${r.status}`);
  return r.text();
}

export type Resume = { track: number; seconds: number; source: string; updated?: string | null };
type Kosync = { progress?: string | null; updated?: string | null };

/** the shared listening spot (kosync: Calliope, the Kindle, this app), or null when nobody has started the book */
export async function remoteListen(id: number): Promise<Resume | null> {
  if (isTester) return null;
  const r = await get(`/audiobooks/${id}`, 10000);
  if (!r.ok) throw new Error(`ares ${r.status}`);
  const resume: Resume | null = (await r.json()).resume;
  return resume && resume.source !== 'start' ? resume : null;
}

/** the shared reading spot: kosync's, or the phone spot ares keeps while the Kindle doesn't have the book */
export async function remoteRead(id: number): Promise<{ xpointer: string; updated?: string | null } | null> {
  if (isTester) return null;
  const r = await get(`/read/calliope/${id}`, 20000);
  if (!r.ok) throw new Error(`ares ${r.status}`);
  const j: { kosync?: Kosync | null; phone?: Kosync | null } = await r.json();
  const k = [j.kosync, j.phone].filter((x): x is Kosync => !!x?.progress?.startsWith('/body')).sort((a, b) => (b.updated ?? '').localeCompare(a.updated ?? ''))[0];
  return k ? { xpointer: k.progress!, updated: k.updated } : null;
}

/** a PUT to ares: throws on network trouble (try again later), returns the status otherwise */
export async function put(path: string, body: unknown) {
  if (isTester) return 204;
  if (!ares) await loadConnection();
  if (!ares) throw new Error('no ares connection');
  const r = await fetch(`${ares.url}${path}`, { method: 'PUT', headers: { ...auth(), 'content-type': 'application/json' }, body: JSON.stringify(body), signal: timed(15000) });
  return r.status;
}
