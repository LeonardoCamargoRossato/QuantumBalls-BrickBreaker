import test from 'node:test';
import assert from 'node:assert/strict';
import { loadProgress } from '../../src/storage/progress.ts';
import { CURRENT_TUTORIAL_VERSION } from '../../src/storage/progress.ts';

function storage(value) {
  globalThis.localStorage = { getItem: () => value };
}

test('tutorial seen state is backward compatible with campaign saves', () => {
  storage(JSON.stringify({ unlockedPhase: 12, lastPhase: 5, bestScores: { 'phase-06': 40 }, stars: {} }));
  assert.equal(loadProgress().tutorialSeen, true);
  assert.equal(loadProgress().tutorialVersion, 0, 'legacy campaign progress does not imply completion of the updated tutorial');
  storage(JSON.stringify({ unlockedPhase: 0, lastPhase: 0, bestScores: {}, stars: {} }));
  assert.equal(loadProgress().tutorialSeen, false);
  storage(JSON.stringify({ unlockedPhase: 0, lastPhase: 0, tutorialSeen: true }));
  assert.equal(loadProgress().tutorialSeen, true);
  storage(JSON.stringify({ tutorialVersion: CURRENT_TUTORIAL_VERSION, tutorialSeen: true }));
  assert.equal(loadProgress().tutorialVersion, CURRENT_TUTORIAL_VERSION);
  delete globalThis.localStorage;
});
