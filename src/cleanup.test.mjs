import assert from 'node:assert/strict';
import { test } from 'node:test';
import { staleAudio, staleCache } from './cleanup.ts';

const files = ['001.m4a', '002.mp3', 'book.json', 'notes.json', 'explained.json'];

test('old Familiar books lose only their audio', () => {
  assert.deepEqual(staleAudio({ title: 'The Hero with a Thousand Faces', sections: [] }, files), ['001.m4a', '002.mp3']);
});

test('calliope books, own audiobooks and folders without book.json keep everything', () => {
  assert.deepEqual(staleAudio({ title: 'x', sections: [], calibre_id: 12 }, files), []);
  assert.deepEqual(staleAudio({ title: 'x', sections: [], phone: true }, files), []);
  assert.deepEqual(staleAudio(null, files), []);
});

test('only explanation audio leaves the cache', () => {
  assert.deepEqual(staleCache(['explain-abc.m4a', 'live-a-1-3.wav', 'deck-download.zip', 'explain-.m4a']), ['explain-abc.m4a']);
});
