/** one-time cleanup after explanations went (Mars 2026-11-30): Familiar's own audio and explanation audio leave the phone */
import type { Book } from './types';

export const CLEANUP_FLAG = '.cleanup-2026-11-30';

/** calliope's audio and the user's own audiobooks stay; anything else is Familiar's old audio */
export const keepsAudio = (book: Book) => !!book.calibre_id || !!(book as { phone?: boolean }).phone;

export const staleAudio = (book: Book | null, names: string[]) =>
  book && !keepsAudio(book) ? names.filter((n) => /\.(m4a|mp3|aac)$/i.test(n)) : [];

export const staleCache = (names: string[]) => names.filter((n) => /^explain-.+\.m4a$/.test(n));

export const staleSettings = ['explain-chips.txt'];
