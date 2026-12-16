import test from 'node:test';
import assert from 'node:assert/strict';
import { isStrategyUnlocked, STRATEGY_CATALOG } from '../../src/game/strategies/strategyCatalog.ts';

test('battle strategy knowledge unlocks at the campaign phase where each mechanic appears', () => {
  assert.equal(new Set(STRATEGY_CATALOG.map((entry) => entry.id)).size, STRATEGY_CATALOG.length);
  const byId = Object.fromEntries(STRATEGY_CATALOG.map((entry) => [entry.id, entry]));
  assert.equal(isStrategyUnlocked(byId['diffraction'], 49), false);
  assert.equal(isStrategyUnlocked(byId['diffraction'], 50), true);
  assert.equal(isStrategyUnlocked(byId['launcher-entanglement'], 69), false);
  assert.equal(isStrategyUnlocked(byId['launcher-entanglement'], 70), true);
  assert.equal(isStrategyUnlocked(byId['atomic-bomb'], 89), false);
  assert.equal(isStrategyUnlocked(byId['atomic-bomb'], 90), true);
});
