import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blockOf, newest, paraOf, stamp, xpointerOf } from './positions.ts';

test('the most recent spot wins', () => {
  const phone = { at: 100000, from: 'phone' };
  assert.equal(newest(phone, { at: 200000, from: 'calliope' }).from, 'calliope');
  assert.equal(newest(phone, { at: 50000, from: 'kindle' }).from, 'phone');
  assert.equal(newest(null, { at: 1, from: 'kindle' }).from, 'kindle');
  assert.equal(newest(phone, null), phone);
  assert.equal(newest(null, null), null);
});

test('the phone keeps its spot within the slack and on ties', () => {
  const phone = { at: 100000 };
  assert.equal(newest(phone, { at: 100000 }), phone);
  assert.equal(newest(phone, { at: 150000 }), phone);
  assert.notEqual(newest(phone, { at: 170000 }), phone);
  assert.notEqual(newest(phone, { at: 100001 }, 0), phone);
});

test('api times', () => {
  assert.equal(stamp(null), 0);
  assert.equal(stamp('x'), 0);
  assert.ok(stamp('2026-11-30T19:00:00') > 0);
});

const book = {
  sections: [
    { paras: [{ xpointer: '/body/DocFragment[2]/body/h2/text().0' }, { xpointer: '/body/DocFragment[2]/body/p[1]/text().0' }, { xpointer: '/body/DocFragment[2]/body/p[1]/text().40' }] },
    { paras: [{ xpointer: '/body/DocFragment[4]/body/p[1]/b/text().0' }, { xpointer: '/body/DocFragment[4]/body/p[2]/text().0' }] },
  ],
};
const chapters = [{ blocks: [{ at: [0, 0] }, { at: [0, 1] }, {}] }, { blocks: [{}, { at: [1, 0] }, { at: [1, 1] }] }];

test('xpointer to audio para', () => {
  assert.deepEqual(paraOf(book, '/body/DocFragment[2]/body/p[1]/text().40'), [0, 2]);
  assert.deepEqual(paraOf(book, '/body/DocFragment[4]/body/p[1]/text().0'), [1, 0]);
  assert.deepEqual(paraOf(book, '/body/DocFragment[3]/body/p[9]/text().0'), [0, 2]);
  assert.equal(paraOf(book, '/body/DocFragment[1]/body/p/text().0'), null);
});

test('audio para to reader block', () => {
  assert.deepEqual(blockOf(chapters, [0, 2]), { chapter: 0, block: 1 });
  assert.deepEqual(blockOf(chapters, [1, 1]), { chapter: 1, block: 2 });
  assert.equal(blockOf(chapters, [-1, 0]), null);
});

test('reader block to xpointer', () => {
  assert.equal(xpointerOf(book, chapters, 1, 2), '/body/DocFragment[4]/body/p[2]/text().0');
  assert.equal(xpointerOf(book, chapters, 1, 0), '/body/DocFragment[2]/body/p[1]/text().0');
  assert.equal(xpointerOf(book, chapters, 0, 2), '/body/DocFragment[2]/body/p[1]/text().0');
  assert.equal(xpointerOf({ sections: [] }, chapters, 0, 0), null);
});
