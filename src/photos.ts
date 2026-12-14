// First-launch Rider-Waite-Smith photos: download on Wi-Fi, ask on cellular, never silently over mobile data. Pure, so node can test it.

/** The 78 JPGs on the `deck-rws` release. */
export const RWS_BYTES = 16_279_861;
export const mb = (bytes: number) => Math.max(1, Math.round(bytes / 1e6));

export type Net = 'wifi' | 'cellular' | 'offline';
export type Step = 'done' | 'download' | 'ask' | 'skip';

/** A wifi-only request (cellular access off) only gets through on Wi-Fi; a normal one tells cellular from offline. */
export async function netKind(probe: (wifiOnly: boolean) => Promise<boolean>): Promise<Net> {
  if (await probe(true)) return 'wifi';
  return (await probe(false)) ? 'cellular' : 'offline';
}

/** done: photos already fetched once or a tarot deck exists. waiting: the user chose "Wait for Wi-Fi". */
export function photoStep(s: { done: boolean; hasDeck: boolean; waiting: boolean; net: Net }): Step {
  if (s.done || s.hasDeck) return 'done';
  if (s.net === 'wifi') return 'download';
  if (s.net === 'offline' || s.waiting) return 'skip';
  return 'ask';
}
