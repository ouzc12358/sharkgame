import assert from 'node:assert/strict';
import { pictureWords, magic, patterns, places } from '../src/modules/explore/questions.ts';
import { lessons } from '../src/modules/cat/lessons.ts';
assert.equal(new Set(pictureWords.map((x) => x.char)).size, 110);
for (const { char, word } of pictureWords) assert.ok(word.includes(char), word);
for (const [prompt, a, others, why] of [...magic, ...patterns, ...places]) {
  assert.ok(prompt && a && why && others.length);
  assert.equal(new Set([a, ...others]).size, 1 + others.length, prompt);
}
for (const [prompt, answer, others] of magic) {
  const char = prompt.match(/“(.)”/)?.[1];
  if (char)
    assert.deepEqual(
      [answer, ...others].filter((x) => x.includes(char)),
      [answer],
    );
}
assert.equal(new Set(magic.map(([p, a]) => p + a)).size, magic.length);
for (const { steps } of lessons) for (const [s, d] of steps) assert.ok(s && d.startsWith('M'));
console.log({
  lessons: lessons.length,
  steps: lessons.flatMap((l) => l.steps).length,
  magic: magic.length,
  patterns: patterns.length,
  places: places.length,
});
