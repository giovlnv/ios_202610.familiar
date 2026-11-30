// Card combinations booklet (issue #9): the shape of one combo file and how to find a reading in it.
// Files live in combos/<a>-<b>.json (one per unordered pair, a before b in deck order); see docs/combos/format.md.
import { CARDS } from './decks';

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

const index = (id: string) => CARDS.findIndex((c) => c.id === id);

/** File name (without .json) holding both orders of the pair a, b. */
export const pairKey = (a: string, b: string) => (index(a) < index(b) ? `${a}-${b}` : `${b}-${a}`);

/** The reading where `first` came out first. */
export const readingOf = (file: ComboFile, first: string) => file.readings.find((r) => r.first === first);
