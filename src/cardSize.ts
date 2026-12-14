export const LARGE = 6;
export const NAMED = [
  { stop: 0, label: 'Small' },
  { stop: 3, label: 'Medium' },
  { stop: LARGE, label: 'Large' },
] as const;

export const cardScale = (stop: number) => (stop <= 3 ? 0.45 + (0.25 * stop) / 3 : 0.7 + (0.3 * (stop - 3)) / 3);

export function parseCardSize(s: string) {
  const n = Number(s);
  return s !== '' && Number.isInteger(n) && n >= 0 && n <= LARGE ? n : LARGE;
}

// large fills the stage as before; the height a smaller card frees goes to the passage
export function cardLayout(w: number, h: number, lineH: number, stop: number) {
  const base = Math.max(2, Math.min(3, Math.floor((h * 0.3 - 20) / lineH)));
  const full = Math.max(70, Math.min(w - 48, (h - 50 - (lineH * base + 20) - 10) / 1.72));
  const width = Math.max(70, full * cardScale(stop));
  const lines = base + Math.floor(((full - width) * 1.72) / lineH);
  return { width, lines, passageH: lineH * lines + 20 };
}
