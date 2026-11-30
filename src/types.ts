export type ParaKind = 'title' | 'head' | 'book' | 'explainhead' | 'explain';

export type Para = { kind: ParaKind; text: string; start: number; end: number; page?: number; xpointer?: string };

export type Section = { id: string; title: string; summary?: string; audio: string; duration: number; paras: Para[]; explain?: string[] };

/** calibre_id: set on books from calliope (Kokoro audio on ares); GitHub-era books lack it */
export type Book = { title: string; sections: Section[]; calibre_id?: number };

export type Note = {
  id: string;
  section: string;
  time: number;
  para: number;
  quote: string;
  text: string;
  created: number;
};

/** at: when this spot was taken (ms), for the most-recent-wins sync with calliope */
export type Progress = { section: number; time: number; done?: string[]; at?: number };

export type Consult = {
  id: number;
  section: string;
  time: number;
  para: number;
  quote: string;
  question: string;
  answer?: string;
  parent?: number;
  status: 'asked' | 'answered';
  noted?: boolean;
  created: number;
  answered?: number;
};
