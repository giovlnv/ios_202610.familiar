/** Progress shared with Calliope and the Kindle through ares: most recent wins, and reader blocks ↔ KOReader xpointers
 * through the audio paras (calliope's book.json gives every sentence its xpointer). Pure, so node can test it. */
type Stamped = { at: number };
type Paras = { sections: { paras: { xpointer?: string }[] }[] };
type Blocks = { blocks: { at?: [number, number] }[] }[];

/** the phone keeps its own spot this long: ares's record of the same spot lands a little after it */
export const SLACK = 60000;

/** the newer spot; the local one wins ties and stays ahead within `slack` */
export function newest<L extends Stamped, R extends Stamped>(local: L | null | undefined, remote: R | null | undefined, slack = SLACK): L | R | null {
  if (local && (!remote || local.at >= remote.at - slack)) return local;
  return remote ?? null;
}

/** an api time (iso, the server's local time) as ms, 0 when missing */
export const stamp = (iso?: string | null) => (iso ? Date.parse(iso) || 0 : 0);

const element = (xp: string) => xp.replace(/\/text\(\)(\[\d+\])?(\.\d+)?$/, '');
const doc = (xp: string) => Number(xp.match(/^\/body\/DocFragment\[(\d+)\]/)?.[1] ?? 0);

/** the audio para at an xpointer: the same sentence, else the first in the same element, else the first of the
 * nearest document before it */
export function paraOf(book: Paras, xp: string): [number, number] | null {
  const all = book.sections.flatMap((s, si) => s.paras.map((p, pi) => ({ x: p.xpointer, at: [si, pi] as [number, number] }))).filter((p) => p.x);
  const e = element(xp);
  const hit =
    all.find((p) => p.x === xp) ??
    all.find((p) => element(p.x!) === e || element(p.x!).startsWith(e + '/') || e.startsWith(element(p.x!) + '/')) ??
    [...all].reverse().find((p) => doc(p.x!) <= doc(xp) && doc(p.x!) > 0);
  return hit?.at ?? null;
}

const before = (a: [number, number], b: [number, number]) => a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]);

/** the reader block for an audio para: the block that starts it, else the last one before it */
export function blockOf(chapters: Blocks, at: [number, number]): { chapter: number; block: number } | null {
  let best: { chapter: number; block: number } | null = null;
  chapters.forEach((ch, ci) =>
    ch.blocks.forEach((b, bi) => {
      if (b.at && before(b.at, at)) best = { chapter: ci, block: bi };
    }),
  );
  return best;
}

/** the xpointer of a reader block: its audio para's, else the nearest block before it that has one */
export function xpointerOf(book: Paras, chapters: Blocks, chapter: number, block: number): string | null {
  for (let ci = chapter; ci >= 0; ci--) {
    const bs = chapters[ci]?.blocks ?? [];
    for (let bi = ci === chapter ? Math.min(block, bs.length - 1) : bs.length - 1; bi >= 0; bi--) {
      const at = bs[bi].at;
      const x = at && book.sections[at[0]]?.paras[at[1]]?.xpointer;
      if (x) return x;
    }
  }
  return null;
}
