import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CLOCK_INTERVAL_SECONDS, GameClock } from '../../src/game/engine/GameClock.js';
import { QuantumBreakoutEngine } from '../../src/game/engine/QuantumBreakoutEngine.js';
import levels from '../../src/game/levels/levels.json' with { type: 'json' };

test('shared clock emits deterministic cycles and keeps its fractional remainder', () => {
  const clock = new GameClock();
  assert.equal(GAME_CLOCK_INTERVAL_SECONDS, 3);
  assert.equal(clock.advance(1.25), 0);
  assert.equal(clock.advance(1.75), 1);
  assert.equal(clock.cycles, 1);
  assert.equal(clock.advance(-10), 0);
  assert.equal(clock.advance(6.5), 2);
  assert.ok(Math.abs(clock.elapsedSeconds - 0.5) < 1e-10);
  clock.reset();
  assert.equal(clock.cycles, 0);
  assert.equal(clock.elapsedSeconds, 0);
});

test('engine clock advances only with live simulation and resets per attempt', () => {
  const engine = new QuantumBreakoutEngine(levels);
  engine.startLevel(0);
  engine.status = 'playing';
  for (let frame = 0; frame < GAME_CLOCK_INTERVAL_SECONDS * 1000 / 50; frame += 1) engine.update(50);
  assert.equal(engine.clock.cycles, 1);
  engine.pause();
  for (let frame = 0; frame < GAME_CLOCK_INTERVAL_SECONDS * 1000 / 50; frame += 1) engine.update(50);
  assert.equal(engine.clock.cycles, 1);
  engine.startLevel(0);
  assert.equal(engine.clock.cycles, 0);
});

test('clock interval can be configured per phase without changing the shared default', () => {
  const level = { ...levels[0], clockIntervalSeconds: 2 };
  const engine = new QuantumBreakoutEngine([level]);
  engine.startLevel(0);
  assert.equal(engine.clock.intervalSeconds, 2);
  engine.status = 'playing';
  for (let frame = 0; frame < 2000 / 50; frame += 1) engine.update(50);
  assert.equal(engine.clock.cycles, 1);
  assert.equal(new GameClock().intervalSeconds, GAME_CLOCK_INTERVAL_SECONDS);
});
