import { cardUri, LENORMAND_DECK, listDecks } from './decks';
import { LENORMAND } from './lenormand';
import { CARDS, INTRO, READING } from './card-study/lenormand';
import type { L, Study } from './cardStudy';

export type CiganoStudy = Study & {
  verse?: L;
  reading: { polarity: L; person: L; pair: L; tradition: { text: L; entity?: L; herbs?: L; florals?: L } };
};
export type CiganoPage = { title: L; lead: L; parts: { title: L; text: L }[]; dash?: L; credit?: L };
export type CiganoIntro = { title: L; tagline: L; pages: CiganoPage[] };
export type ReadingGroup = { title: L; lead: L; books: { title: string; author: string; note: L; url?: string }[] };
export type CiganoReading = ReadingGroup & { online: ReadingGroup };

export const ciganoIntro = INTRO as CiganoIntro;
export const ciganoReading = READING as CiganoReading;
export const ciganoStudy = (id: string) => CARDS[id] as CiganoStudy | undefined;

export const pageId = (i: number) => `intro-${i + 1}`;
export const introPage = (id: string) => (id.startsWith('intro-') ? ciganoIntro.pages[Number(id.slice(6)) - 1] : undefined);
export const ciganoOrder = (): string[] => [...ciganoIntro.pages.map((_, i) => pageId(i)), ...LENORMAND.map((c) => c.id).filter((id) => id in CARDS)];

export const hasDondorf = () => listDecks().some((d) => d.id === LENORMAND_DECK);
/** Crops are drawn on the Dondorf 1910 scans, so the study always uses that deck. */
export const dondorfUri = (id: string) => (hasDondorf() ? cardUri(id, LENORMAND_DECK) : undefined);
export const DONDORF_RATIO = 970 / 600;
