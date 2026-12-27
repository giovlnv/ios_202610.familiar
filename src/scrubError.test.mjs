import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENERIC, scrubError } from './scrubError.ts';

const BUNDLE = '/private/var/containers/Bundle/Application/1A2B/Familiar.app/main.jsbundle';
const FRAMES = `    at saveReading (address at ${BUNDLE}:1:93120)\n    at apply (native)\n    at anonymous (address at ${BUNDLE}:1:7711)`;
const make = (message, stack, name = 'Error') => Object.assign(new Error(message), { name, stack });
const all = (e) => [e.name, e.message, e.stack, String(e), JSON.stringify(e), String(e.cause)].join('\n');

test('keeps the type and the code location, drops the message', () => {
  const s = scrubError(make('Unexpected token in "Dreamt of the tower"', `TypeError: Unexpected token in "Dreamt of the tower"\n${FRAMES}`, 'TypeError'));
  assert.equal(s.name, 'TypeError');
  assert.equal(s.message, GENERIC);
  assert.equal(s.stack, `TypeError: ${GENERIC}\n${FRAMES}`);
  assert.ok(!all(s).includes('Dreamt'));
});

test('a diary entry over several lines, even one shaped like a stack frame, does not get through', () => {
  const diary = `my secret\n    at home (address at ${BUNDLE}:1:2)\n    at kitchen (native)\nmore secret`;
  const s = scrubError(make(diary, `Error: ${diary}\n${FRAMES}`));
  assert.equal(s.stack, `Error: ${GENERIC}\n${FRAMES}`);
});

test('a stack that no longer matches its message keeps only the frames at the end', () => {
  const s = scrubError(make('changed later', `Error: my secret\n    at home (native)\nmore secret\n${FRAMES}`));
  assert.equal(s.stack, `Error: ${GENERIC}\n${FRAMES}`);
});

test('free text in a frame, a name, a cause or extra fields is dropped', () => {
  const e = make('x', `Error: x\n    at the lovers and me (address at ${BUNDLE}:1:2)\n${FRAMES}\n    at a (my secret:1:2)`, 'my secret name');
  e.cause = new Error('my secret');
  e.entry = 'my secret';
  e.componentStack = 'my secret';
  const s = scrubError(e);
  assert.equal(s.name, 'Error');
  assert.equal(s.stack, `Error: ${GENERIC}\n${FRAMES}`);
  assert.ok(!all(s).includes('secret') && !all(s).includes('lovers'));
});

test('thrown values that are not errors say nothing', () => {
  for (const e of ['my secret', { message: 'my secret', stack: 'my secret' }, { note: 'my secret' }, 42, null, undefined]) {
    const s = scrubError(e);
    assert.ok(s instanceof Error);
    assert.equal(s.message, GENERIC);
    assert.equal(s.stack, `Error: ${GENERIC}`);
  }
});

test('an error that throws when read is still handled', () => {
  const s = scrubError(new Proxy({}, { get() { throw new Error('my secret'); } }));
  assert.equal(s.stack, `Error: ${GENERIC}`);
});
