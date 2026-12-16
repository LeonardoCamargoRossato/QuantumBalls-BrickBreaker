import test from 'node:test';
import assert from 'node:assert/strict';
import { loadHardcoreRecords, saveHardcoreRecord } from '../../src/storage/hardcore.ts';

test('Hardcore history stays local, ranks by score and retains ten attempts', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  for (let score = 0; score < 12; score += 1) saveHardcoreRecord({ score, waves: score + 1, elapsedSeconds: score * 10, collisions: score, tunnelAttempts: 0, tunnelSuccesses: 0, date: new Date(2026, 0, score + 1).toISOString(), screenshot: `capture-${score}` });
  const records = loadHardcoreRecords();
  assert.equal(records.length, 10);
  assert.equal(records[0].score, 11);
  assert.equal(records.at(-1)?.score, 2);
  delete globalThis.localStorage;
});
