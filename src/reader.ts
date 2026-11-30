import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { clean, join, openEpub } from './ownBooks';
import { idOf, loadConnection, originalUrl, remoteRead } from './calliope';
import { blockOf, newest, paraOf, stamp, xpointerOf } from './positions';
import { share } from './shared';
import { Book } from './types';

export type Block = { t: 'h' | 'p' | 'img'; text?: string; src?: string; ratio?: number; at?: [number, number] };
export type Chapter = { title: string; blocks: Block[] };
export type ReaderBook = { version: 1; chapters: Chapter[] };

const dir = (folder: string) => new Directory(Paths.document, 'books', folder);
export const sourceFile = (folder: string) => ['source.epub', 'source.pdf'].map((n) => new File(dir(folder), n)).find((f) => f.exists);
const readerFile = (folder: string) => new File(dir(folder), 'reader.json');
export const imageUri = (folder: string, src: string) => new File(dir(folder), 'reader', src).uri;

export function keepSource(folder: string, uri: string, name: string) {
  const ext = /\.pdf$/i.test(name) ? 'pdf' : 'epub';
  const dest = new File(dir(folder), `source.${ext}`);
  if (dest.exists) dest.delete();
  new File(uri).copySync(dest);
}

/** the original EPUB/PDF from calibre through the calliope api */
export async function fetchSource(folder: string) {
  const book = (() => {
    try {
      return JSON.parse(new File(dir(folder), 'book.json').textSync()) as Book;
    } catch {
      return null;
    }
  })();
  const id = idOf(folder, book);
  if (!id) throw new Error('This book has no original on ares.');
  await loadConnection();
  const src = originalUrl(id);
  if (!src) throw new Error('Add the ares address and token in Settings → Backups.');
  const r = await fetch(src.uri, { headers: src.headers });
  if (r.status === 401) throw new Error('ares refused the token');
  if (!r.ok) throw new Error('The original file is not on ares.');
  const ext = /pdf/i.test(r.headers.get('content-type') ?? '') ? 'pdf' : 'epub';
  const dest = new File(dir(folder), `source.${ext}`);
  for (const old of ['source.epub', 'source.pdf']) {
    const f = new File(dir(folder), old);
    if (f.exists) f.delete();
  }
  dest.create();
  dest.write(new Uint8Array(await r.arrayBuffer()));
  return dest;
}

const key = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 50);

function blocks(html: string, base: string, img: (src: string) => string | undefined): Block[] {
  const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html).replace(/<(script|style)[\s\S]*?<\/\1>/gi, '');
  const marked = body
    .replace(/<img[^>]*?src=["']([^"']+)["'][^>]*>/gi, (_, src: string) => `\n\n\u0002${src}\n\n`)
    .replace(/<image[^>]*?href=["']([^"']+)["'][^>]*>/gi, (_, src: string) => `\n\n\u0002${src}\n\n`)
    .replace(/<h[1-6][^>]*>/gi, '\n\n\u0001')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<\/?(p|div|li|blockquote|section|br|tr|figure|figcaption)[^>]*>/gi, '\n\n');
  const out: Block[] = [];
  for (const raw of marked.split(/\n\n+/)) {
    if (raw.startsWith('\u0002')) {
      const src = img(join(base, raw.slice(1).trim()));
      if (src) out.push({ t: 'img', src });
      continue;
    }
    const text = clean(raw.replace('\u0001', ''));
    if (text) out.push({ t: raw.includes('\u0001') ? 'h' : 'p', text });
  }
  return out;
}

export function loadReader(folder: string): ReaderBook | null {
  try {
    const f = readerFile(folder);
    return f.exists ? JSON.parse(f.textSync()) : null;
  } catch {
    return null;
  }
}

export async function buildReader(folder: string, book: Book, onStep?: (msg: string) => void): Promise<ReaderBook> {
  const src = sourceFile(folder);
  if (!src || !src.name.endsWith('.epub')) throw new Error('No EPUB for this book.');
  const { zip, text, spine } = openEpub(await src.bytes());
  const imgDir = new Directory(dir(folder), 'reader');
  if (imgDir.exists) imgDir.delete();
  imgDir.create();
  const pics: { name: string; path: string }[] = [];
  const img = (path: string) => {
    if (!zip[path]) return undefined;
    const name = `${pics.length + 1}${path.match(/\.[^.]+$/)?.[0]?.toLowerCase() ?? '.jpg'}`;
    pics.push({ name, path });
    return name;
  };
  const chapters: Chapter[] = [];
  for (const it of spine) {
    const bs = blocks(text(it.href), it.href, img);
    if (!bs.length) continue;
    if (!it.named && chapters.length) chapters[chapters.length - 1].blocks.push(...bs);
    else chapters.push({ title: it.named ?? bs.find((b) => b.t === 'h')?.text ?? `${chapters.length + 1}`, blocks: bs });
  }
  const ratio: Record<string, { src: string; ratio: number }> = {};
  for (const [i, p] of pics.entries()) {
    onStep?.(`${i + 1}/${pics.length}`);
    const f = new File(imgDir, p.name);
    f.create();
    f.write(zip[p.path]);
    try {
      const im = await ImageManipulator.manipulate(f.uri).renderAsync();
      let w = im.width;
      let h = im.height;
      if (w > 1200 || !/\.(jpe?g|png)$/.test(p.name)) {
        const out = await ImageManipulator.manipulate(f.uri).resize({ width: Math.min(w, 1200) }).renderAsync();
        const saved = await out.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
        f.delete();
        const jpg = new File(imgDir, p.name.replace(/\.[^.]+$/, '.jpg'));
        new File(saved.uri).move(jpg);
        h = Math.round((h * Math.min(w, 1200)) / w);
        w = Math.min(w, 1200);
        ratio[p.name] = { src: jpg.name, ratio: w / h };
      } else ratio[p.name] = { src: p.name, ratio: w / h };
    } catch {
      f.delete();
    }
  }
  const at = new Map<string, [number, number]>();
  book.sections.forEach((s, si) => s.paras.forEach((p, pi) => p.kind !== 'explain' && p.kind !== 'explainhead' && key(p.text).length >= 12 && !at.has(key(p.text)) && at.set(key(p.text), [si, pi])));
  for (const ch of chapters)
    ch.blocks = ch.blocks.flatMap((b): Block[] => {
      if (b.t !== 'img') return [{ ...b, at: at.get(key(b.text!)) }];
      const r = ratio[b.src!];
      return r ? [{ ...b, src: r.src, ratio: r.ratio }] : [];
    });
  const out: ReaderBook = { version: 1, chapters };
  readerFile(folder).write(JSON.stringify(out));
  return out;
}

/** where the reader stands; at: when (ms), for the most-recent-wins sync with Calliope and the Kindle */
export type ReadPos = { chapter: number; block: number; at?: number };
const posFile = (folder: string) => new File(dir(folder), 'reader-pos.json');
export function getPos(folder: string): ReadPos {
  try {
    return JSON.parse(posFile(folder).textSync());
  } catch {
    return { chapter: 0, block: 0 };
  }
}
const writePos = (folder: string, p: ReadPos) => {
  const f = posFile(folder);
  if (!f.exists) f.create();
  f.write(JSON.stringify(p));
};
export function setPos(folder: string, chapter: number, block: number) {
  const old = getPos(folder);
  if (old.chapter === chapter && old.block === block && old.at) return;
  writePos(folder, { chapter, block, at: Date.now() });
  due = folder;
  clearTimeout(timer);
  timer = setTimeout(sharePos, 5000);
}

let due: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const bookOf = (folder: string) => {
  try {
    return JSON.parse(new File(dir(folder), 'book.json').textSync()) as Book;
  } catch {
    return null;
  }
};

/** the reader's spot to ares as a KOReader xpointer (through the audio paras), now instead of after the pause */
export function sharePos() {
  clearTimeout(timer);
  const folder = due;
  due = null;
  const book = folder ? bookOf(folder) : null;
  const rb = folder ? loadReader(folder) : null;
  if (!folder || !book?.calibre_id || !rb) return;
  const p = getPos(folder);
  const x = xpointerOf(book, rb.chapters, p.chapter, p.block);
  if (x && p.at) share({ kind: 'read', id: book.calibre_id, xpointer: x, at: p.at });
}

/** a newer reading spot from Calliope, the Kindle or listening anywhere, as this reader's block; null when this phone's is newest */
export async function remotePos(folder: string): Promise<ReadPos | null> {
  const book = bookOf(folder);
  const rb = loadReader(folder);
  if (!book?.calibre_id || !rb) return null;
  const r = await remoteRead(book.calibre_id).catch(() => null);
  if (!r) return null;
  const local = getPos(folder);
  const remote = { xpointer: r.xpointer, at: stamp(r.updated) };
  if (newest({ ...local, at: local.at ?? 0 }, remote) !== remote) return null;
  const para = paraOf(book, r.xpointer);
  const b = para && blockOf(rb.chapters, para);
  if (!b) return null;
  const p = { ...b, at: remote.at };
  writePos(folder, p);
  return p;
}

export type PdfLinks = { at: Record<string, number>; first: ([number, number] | undefined)[] };

export async function pdfLinks(src: File, book: Book): Promise<PdfLinks> {
  const { default: AudioEncoder } = await import('../modules/audio-encoder');
  const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const pages = AudioEncoder.pdfPages(src.uri).map(norm);
  const at: Record<string, number> = {};
  const first: ([number, number] | undefined)[] = [];
  let pg = 0;
  book.sections.forEach((s, si) =>
    s.paras.forEach((p, pi) => {
      if (p.kind === 'explain' || p.kind === 'explainhead') return;
      let found = p.page;
      const k = found === undefined ? norm(p.text).slice(0, 40) : '';
      if (k.length >= 12)
        for (let i = pg; i < Math.min(pages.length, pg + 15); i++)
          if (pages[i].includes(k)) {
            found = i;
            break;
          }
      if (found === undefined) return;
      pg = found;
      at[`${si}:${pi}`] = found;
      first[found] ??= [si, pi];
    }),
  );
  return { at, first };
}
