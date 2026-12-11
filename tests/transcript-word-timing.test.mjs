import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createApproximateWordTimings,
  normalizeWordTimestamps,
} from '../server.mjs';

test('distributes a caption interval across its individual words', () => {
  const words = createApproximateWordTimings('करेक्ट हुआ तो', 12, 15);

  assert.deepEqual(
    words.map((word) => word.text),
    ['करेक्ट', 'हुआ', 'तो']
  );
  assert.equal(words[0].start, 12);
  assert.equal(words.at(-1).end, 15);
  assert.ok(words.every((word) => word.end > word.start));
  assert.ok(words.every((word, index) => index === 0 || word.start >= words[index - 1].end));
});

test('returns no timings for empty caption text', () => {
  assert.deepEqual(createApproximateWordTimings('  ', 0, 2), []);
});

test('reads exact word timings nested in Whisper segments', () => {
  const words = normalizeWordTimestamps({
    segments: [
      {
        words: [
          { word: 'hello', start: 0.12, end: 0.38 },
          { text: 'world', start: 0.4, end: 0.8 },
          { word: '', start: 0.8, end: 0.9 },
        ],
      },
    ],
  });

  assert.deepEqual(words, [
    { text: 'hello', start: 0.12, end: 0.38 },
    { text: 'world', start: 0.4, end: 0.8 },
  ]);
});

test('prefers top-level word timings when the provider supplies them', () => {
  const words = normalizeWordTimestamps({
    words: [{ word: 'first', start: 1, end: 1.2 }],
    segments: [{ words: [{ word: 'fallback', start: 2, end: 2.2 }] }],
  });

  assert.deepEqual(words, [{ text: 'first', start: 1, end: 1.2 }]);
});
