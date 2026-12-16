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

test('progress migration preserves legacy unlocks and accepts phase 100 records', () => {
  storage(JSON.stringify({ unlockedPhase: 72, lastPhase: 71, bestScores: { 'phase-70': 12, 'phase-71': 13, 'phase-100': 25, 'phase-101': 99 }, stars: { 'phase-70': 1 } }));
  const progress = loadProgress();
  assert.equal(progress.unlockedPhase, 72);
  assert.equal(progress.lastPhase, 71);
  assert.deepEqual(progress.bestScores, { 'phase-70': 12, 'phase-71': 13, 'phase-100': 25 });
  assert.equal(progress.unlockedPhase <= 99, true);
  delete globalThis.localStorage;
});
