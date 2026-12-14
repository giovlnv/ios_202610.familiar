import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mb, netKind, photoStep, RWS_BYTES } from './photos.ts';

const base = { done: false, hasDeck: false, waiting: false };

test('downloads on Wi-Fi without asking, even after "Wait for Wi-Fi"', () => {
  assert.equal(photoStep({ ...base, net: 'wifi' }), 'download');
  assert.equal(photoStep({ ...base, waiting: true, net: 'wifi' }), 'download');
});

test('asks on cellular, then waits once the user chose to wait', () => {
  assert.equal(photoStep({ ...base, net: 'cellular' }), 'ask');
  assert.equal(photoStep({ ...base, waiting: true, net: 'cellular' }), 'skip');
});

test('offline does nothing and tries again later', () => {
  assert.equal(photoStep({ ...base, net: 'offline' }), 'skip');
});

test('never again once done or when a tarot deck exists', () => {
  for (const net of ['wifi', 'cellular', 'offline']) {
    assert.equal(photoStep({ ...base, done: true, net }), 'done');
    assert.equal(photoStep({ ...base, hasDeck: true, net }), 'done');
  }
});

test('network kind from the two probes', async () => {
  const probe = (wifi, cell) => async (wifiOnly) => (wifiOnly ? wifi : cell);
  assert.equal(await netKind(probe(true, true)), 'wifi');
  assert.equal(await netKind(probe(false, true)), 'cellular');
  assert.equal(await netKind(probe(false, false)), 'offline');
  let calls = 0;
  await netKind(async () => (calls++, true));
  assert.equal(calls, 1);
});

test('size in the prompt', () => {
  assert.equal(mb(RWS_BYTES), 16);
  assert.equal(mb(100), 1);
});
