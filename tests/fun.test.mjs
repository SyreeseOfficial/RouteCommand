import { test } from 'node:test';
import assert from 'node:assert/strict';
import './_env.mjs';
const { pickJoke, pickGreeting, greetingText } = await import('../js/fun.js');

test('pickJoke never repeats the last line', () => {
  let last = '';
  for (let i = 0; i < 500; i++) { const j = pickJoke(last); assert.notEqual(j, last); last = j; }
});

test('greetingText fills tokens, uses first name, blank gives none', () => {
  assert.equal(greetingText('{timeofday}, {name}. Let\'s roll.', 'Syreese Delos Santos', 8), "Morning, Syreese. Let's roll.");
  assert.equal(greetingText('{timeofday}', 'A', 13), 'Afternoon');
  assert.equal(greetingText('{timeofday}', 'A', 20), 'Evening');
  assert.equal(greetingText('Hi {name}', '', 9), 'Hi there');
  assert.equal(greetingText('   ', 'A', 9), '');
});

test('pickGreeting never repeats and every greeting renders without leftover tokens', () => {
  let last = '';
  for (let i = 0; i < 500; i++) { const g = pickGreeting(last); assert.notEqual(g, last); assert.ok(!/\{(?!name\}|timeofday\})/.test(g)); assert.ok(!/\{/.test(greetingText(g, 'Sam Lee', 9))); last = g; }
});
