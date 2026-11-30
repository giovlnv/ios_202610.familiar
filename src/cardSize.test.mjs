import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cardLayout, cardScale, LARGE, parseCardSize } from './cardSize.ts';

test('large keeps the old layout', () => {
  const lineH = 26;
  const lines = Math.max(2, Math.min(3, Math.floor((600 * 0.3 - 20) / lineH)));
  const passageH = lineH * lines + 20;
  const width = Math.max(70, Math.min(390 - 48, (600 - 50 - passageH - 10) / 1.72));
  assert.deepEqual(cardLayout(390, 600, lineH, LARGE), { width, lines, passageH });
});

test('smaller cards leave more lines, never fewer', () => {
  let last = cardLayout(390, 600, 26, LARGE);
  for (let stop = LARGE - 1; stop >= 0; stop--) {
    const l = cardLayout(390, 600, 26, stop);
    assert.ok(l.width < last.width && l.lines >= last.lines);
    last = l;
  }
  assert.ok(last.lines > cardLayout(390, 600, 26, LARGE).lines);
});

test('stops, minimum width and saved values', () => {
  assert.equal(cardScale(0), 0.45);
  assert.equal(cardScale(3), 0.7);
  assert.equal(cardScale(LARGE), 1);
  assert.equal(cardLayout(390, 200, 26, 0).width, 70);
  assert.equal(parseCardSize(''), LARGE);
  assert.equal(parseCardSize('x'), LARGE);
  assert.equal(parseCardSize('9'), LARGE);
  assert.equal(parseCardSize('0'), 0);
  assert.equal(parseCardSize('4'), 4);
});
