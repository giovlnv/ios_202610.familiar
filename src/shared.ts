/** Listening and reading progress shared with Calliope and the Kindle through the calliope api (kosync underneath).
 * Every spot carries when it was taken; ares keeps the most recent. Spots wait in an outbox while ares is away. */
import { File, Paths } from 'expo-file-system';
import { put } from './calliope';

type Spot =
  | { kind: 'listen'; id: number; track: number; seconds: number; listened: number; at: number }
  | { kind: 'read'; id: number; xpointer: string; at: number };

const file = () => new File(Paths.document, 'progress-outbox.json');
let outbox: Spot[] = (() => {
  try {
    return JSON.parse(file().textSync()) as Spot[];
  } catch {
    return [];
  }
})();
const save = () => {
  const f = file();
  if (!f.exists) f.create();
  f.write(JSON.stringify(outbox));
};

/** queues a spot (one per book and kind, the newest; listening time adds up) and sends what's waiting */
export function share(s: Spot) {
  const old = outbox.find((x) => x.kind === s.kind && x.id === s.id);
  const next = old?.kind === 'listen' && s.kind === 'listen' ? { ...s, listened: s.listened + old.listened } : s;
  outbox = [...outbox.filter((x) => x !== old), next];
  save();
  void flush();
}

let flushing: Promise<boolean> | null = null;
/** sends waiting spots; spots queued meanwhile go in the same run */
export function flush(): Promise<boolean> {
  flushing ??= send()
    .then((ok) => (ok && outbox.length ? send() : ok))
    .finally(() => (flushing = null));
  return flushing;
}

async function send() {
  for (const s of [...outbox]) {
    const body =
      s.kind === 'listen'
        ? { track: s.track, seconds: s.seconds, listened: s.listened, at: s.at / 1000 }
        : { xpointer: s.xpointer, at: s.at / 1000 };
    let status: number;
    try {
      status = await put(s.kind === 'listen' ? `/audiobooks/${s.id}/position` : `/read/calliope/${s.id}/position`, body);
    } catch {
      return false;
    }
    if (status >= 500) return false;
    outbox = outbox.filter((x) => x !== s);
    save();
  }
  return true;
}
