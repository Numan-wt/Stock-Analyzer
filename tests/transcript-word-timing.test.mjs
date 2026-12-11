import assert from 'node:assert/strict';
import test from 'node:test';
import { createApproximateWordTimings } from '../server.mjs';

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
