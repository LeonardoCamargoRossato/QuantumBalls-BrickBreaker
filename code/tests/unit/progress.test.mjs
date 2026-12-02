import test from 'node:test';
import assert from 'node:assert/strict';
import { loadProgress } from '../../src/storage/progress.ts';

function storage(value) {
  globalThis.localStorage = { getItem: () => value };
}

test('tutorial seen state is backward compatible with campaign saves', () => {
  storage(JSON.stringify({ unlockedPhase: 12, lastPhase: 5, bestScores: { 'phase-06': 40 }, stars: {} }));
  assert.equal(loadProgress().tutorialSeen, true);
  storage(JSON.stringify({ unlockedPhase: 0, lastPhase: 0, bestScores: {}, stars: {} }));
  assert.equal(loadProgress().tutorialSeen, false);
  storage(JSON.stringify({ unlockedPhase: 0, lastPhase: 0, tutorialSeen: true }));
  assert.equal(loadProgress().tutorialSeen, true);
  delete globalThis.localStorage;
});
