import test from 'node:test';
import assert from 'node:assert/strict';
import levels from '../../src/game/levels/levels.json' with { type: 'json' };
import { MAX_PARTICLES, QuantumBreakoutEngine } from '../../src/game/engine/QuantumBreakoutEngine.js';
import { GAME_CLOCK_INTERVAL_SECONDS } from '../../src/game/engine/GameClock.js';

test('one hundred declarative phases preserve identifiers, grouping and unique layouts', () => {
  assert.equal(levels.length, 100);
  assert.equal(new Set(levels.map((level) => level.id)).size, 100);
  assert.equal(new Set(levels.map((level) => level.layout.join('|'))).size, 100);
  for (const level of levels) assert.ok(level.layout.some((row) => /[1-3A-J]/.test(row)), `${level.id} has no destructible target`);
  for (let group = 0; group < 10; group += 1) assert.deepEqual(levels.slice(group * 10, group * 10 + 10).map((level) => level.campaignLevel), Array(10).fill(group));
  for (const level of levels.slice(20)) assert.ok((level.layout.join('').match(/N/g) ?? []).length <= 2, `${level.id} has too many original neutrinos`);
  assert.ok(levels.slice(50, 60).every((level) => level.lastBlockChallenge));
  assert.ok(levels.slice(60, 70).every((level) => level.layout.join('').includes('P')));
  assert.ok(levels.slice(70).every((level) => level.descendingNumberedBlocks && level.layout.join('').includes('M')));
  assert.equal(levels[99].name, 'COLAPSO QUÂNTICO');
  assert.equal(levels[99].boss, true);
  for (const [index, group] of [[70, 'launcher-entanglement'], [80, 'wormholes-chambers'], [90, 'atomic-bomb']]) assert.ok(levels.slice(index, index + 10).every((level) => level.hardMechanic === group));
  for (const level of levels.slice(70)) {
    const symbols = new Set(level.layout.join('').replace(/[. ]/g, ''));
    assert.ok([...symbols].every((symbol) => /[0-9M]/.test(symbol)), `${level.id} contains a non-descending common block`);
    assert.ok((level.layout.join('').match(/[0-9]/g) ?? []).length >= 20, `${level.id} has too few numbered blocks`);
  }
  for (const level of levels.slice(70)) {
    const guaranteed = level.guaranteedPowerups ?? {};
    assert.equal(level.powerDistribution.multiplierDrops, 2, `${level.id} needs two fixed multipliers`);
    assert.deepEqual(Object.values(guaranteed).sort(), ['add-three', 'triple'], `${level.id} needs one fixed +3 and one fixed ×3`);
    for (const [coordinate, kind] of Object.entries(guaranteed)) {
      const [row, column] = coordinate.split(',').map(Number);
      assert.match(level.layout[row]?.[column] ?? '.', /^[1-9]$/, `${level.id} ${kind} must be hidden in a destructible numbered block`);
    }
  }
  assert.ok(levels.slice(80, 90).every((level) => level.chamberFormation === 'falling-corridor'));
  assert.ok(levels.every((level) => Object.keys(level.guaranteedPowerups ?? {}).length <= 3));
});

test('tutorial, density, stone counts and diffraction boss configuration stay in campaign scope', () => {
  const targets = (level) => level.layout.join('').replace(/[.#TMP ]/g, '').length;
  assert.ok(levels.slice(10, 20).reduce((sum, level) => sum + targets(level), 0) >= Math.ceil(189 * 1.3));
  assert.ok(levels.slice(20, 30).reduce((sum, level) => sum + targets(level), 0) >= Math.ceil(173 * 1.5));
  assert.ok(levels.slice(30, 40).reduce((sum, level) => sum + targets(level), 0) >= Math.ceil(106 * 2));
  for (let phase = 41; phase <= 50; phase += 1) assert.equal((levels[phase - 1].layout.join('').match(/M/g) ?? []).length, phase - 40);
  assert.ok(levels.slice(49, 70).every((level) => (level.layout.join('').match(/M/g) ?? []).length >= 10));
  const gates = (level) => level.slitGates ?? (level.slitGate ? [level.slitGate] : []);
  assert.ok(levels.every((level) => gates(level).length <= 3));
  assert.ok(levels.every((level) => gates(level).every((gate) => gate.segments.every(([first, last]) => last - first + 1 <= 6))));
  const doubleSlit = levels[53].slitGate;
  assert.equal(doubleSlit.mode, 'double');
  assert.equal(doubleSlit.openings.length, 2);
  assert.ok(doubleSlit.segments[0][1] - doubleSlit.segments[0][0] + 1 <= 6);
  assert.equal(levels[59].boss, true);
  assert.equal(levels[59].slitGates.length, 3);
  assert.ok(levels[59].slitGates.every((gate) => gate.segments[0][1] - gate.segments[0][0] + 1 <= 6));
  assert.ok(levels.slice(60, 70).every((level) => level.layout.join('').includes('P')));
  assert.ok(levels.slice(50, 70).filter((level) => gates(level).length).length < 10);
  assert.ok(levels.slice(50, 70).every((level) => (level.guaranteedPowerups && Object.values(level.guaranteedPowerups).filter((kind) => ['add-three', 'triple'].includes(kind)).length <= 3)));
  assert.ok(levels.slice(10).every((level) => (level.layout.join('').match(/F/g) ?? []).length <= 3));
  assert.ok(levels.slice(20).every((level) => (level.layout.join('').match(/N/g) ?? []).length <= 2));
  assert.ok(levels.slice(60, 70).every((level) => (level.layout.join('').match(/P/g) ?? []).length === 2));
  assert.equal(levels[57].staticStoneFormation, 'ricochet-chamber');
  assert.equal(levels[57].staticFormationPolicy.entrance, 'bottom-center');
  for (const level of levels.slice(20, 30)) assert.ok(level.layout.join('').includes('F'), `${level.id} should retain radiation access`);
  for (const level of levels.slice(60, 70)) assert.ok(level.layout.join('').includes('N'), `${level.id} should retain neutrino access`);
  for (const level of [levels[51], levels[55], levels[64], levels[65]]) assert.ok(Object.keys(level.wordLabels ?? {}).length > 0, `${level.id} should show molecule letters`);
});

test('extra-life hearts are capped at two and only drop from the top third', () => {
  let roll = 0.8;
  const engine = new QuantumBreakoutEngine(levels, { random: () => roll });
  engine.startLevel(30);
  engine.spawnPowerup(50, 50, null, false);
  assert.notEqual(engine.powerups.at(-1)?.id, 'extra-life', 'lower blocks cannot generate heart drops');
  roll = 0.65;

  const first = engine.spawnPowerup(50, 50, null, true);
  assert.equal(first.id, 'extra-life');
  engine.applyPowerup(first);
  assert.equal(engine.lives, 2);

  const second = engine.spawnPowerup(60, 50, null, true);
  assert.equal(second.id, 'extra-life');
  engine.applyPowerup(second);
  assert.equal(engine.lives, 3);
  assert.equal(engine.heartDropsSpawned, 2);
  assert.equal(engine.extraLivesGranted, 2);

  engine.spawnPowerup(70, 50, null, true);
  assert.notEqual(engine.powerups.at(-1)?.id, 'extra-life', 'a third heart cannot appear during the attempt');
});

test('new attempt starts with one life and milestone rewards stop at three', () => {
  const engine = new QuantumBreakoutEngine(levels, { random: () => 0.99 });
  engine.startLevel(30);
  assert.equal(engine.lives, 1);
  const targets = [...engine.blocks].filter((block) => !block.indestructible);
  for (const block of targets.slice(0, Math.ceil(targets.length * 0.8))) engine.destroyBlock(block);
  assert.equal(engine.lives, 3);
  engine.applyPowerup({ id: 'extra-life', label: '♥' });
  assert.equal(engine.lives, 3);
});

test('Hard phases suppress random multiplier drops and keep their guaranteed types separate', () => {
  const level = { ...levels[70], guaranteedPowerups: {}, powerDistribution: { multiplierDrops: 0 } };
  const engine = new QuantumBreakoutEngine([level], { random: () => 0 });
  engine.startLevel(0);
  for (let i = 0; i < 8; i += 1) engine.spawnPowerup(50 + i, 50, null, false);
  assert.ok(engine.powerups.every((powerup) => !['add-three', 'triple'].includes(powerup.id)));
});

test('Hardcore starts and generated waves keep +3 and ×3 at fixed numbered cells', () => {
  const initial = { id: 'hardcore-test', layout: ['............', '............', '..1.2.3.4...', '............'], campaignLevel: 10, hardcore: true, descendingNumberedBlocks: true };
  const engine = new QuantumBreakoutEngine([initial], { random: () => 0.37 });
  engine.resize(400, 800);
  engine.startLevel(0);
  engine.generateHardcoreWave();
  const wave = engine.levels.at(-1);
  assert.equal(wave.layout[0][0], '1');
  assert.equal(wave.layout[0][11], '1');
  assert.deepEqual(wave.guaranteedPowerups, { '0,0': 'add-three', '0,11': 'triple' });
  assert.equal(wave.powerDistribution.multiplierDrops, 2);
});

test('platform remains at eighty percent after viewport sizing and every tutorial event is one-shot per attempt', () => {
  const events = [];
  const tutorial = [{ ...levels[0], tutorial: true }];
  const engine = new QuantumBreakoutEngine(tutorial, { onEvent: (event) => events.push(event) });
  engine.resize(390, 844);
  engine.startLevel(0);
  assert.equal(engine.paddle.y, 844 * 0.8);
  engine.emitTutorialEvent('paddle', 'CONTROLES', 'Deslize.');
  engine.emitTutorialEvent('paddle', 'CONTROLES', 'Deslize.');
  assert.equal(events.filter((event) => event.type === 'tutorial-event' && event.key === 'paddle').length, 1);
  engine.startLevel(0);
  engine.emitTutorialEvent('paddle', 'CONTROLES', 'Deslize.');
  assert.equal(events.filter((event) => event.type === 'tutorial-event' && event.key === 'paddle').length, 2);
});

test('last life waits for short-lived photons to resolve or expire', () => {
  const engine = new QuantumBreakoutEngine(levels);
  engine.startLevel(0);
  engine.status = 'playing';
  engine.releaseAllParticles();
  engine.photons = [{ x: 20, y: 55, vx: 0, vy: 0, radius: 1, life: 0.02 }];
  engine.step(0.01);
  assert.equal(engine.lives, 1);
  assert.equal(engine.status, 'playing');
  engine.step(0.02);
  assert.equal(engine.lives, 0);
  assert.equal(engine.status, 'lost');
});

test('phase 60 moves its diffraction barrier with stones and spawns the next stone at the top', () => {
  const engine = new QuantumBreakoutEngine(levels, { random: () => 0.5 });
  engine.resize(400, 800);
  engine.startLevel(59);
  const before = engine.blocks.filter((block) => block.moving).map((block) => block.row);
  const gateRow = engine.slitGateRows[0];
  const interval = engine.stoneCyclesPerMove * GAME_CLOCK_INTERVAL_SECONDS;
  engine.updateMovingStones(interval + 0.01, engine.clock.advance(interval + 0.01));
  assert.equal(engine.slitGateRows[0], gateRow + 1);
  assert.ok(engine.blocks.some((block) => block.moving && before.includes(block.row - 1)));
  engine.stoneSpawnCycleCount = engine.stoneSpawnEveryCycles - 1;
  engine.updateMovingStones(0.02, engine.clock.advance(3.01));
  const spawned = engine.blocks.find((block) => block.moving && block.row === -1);
  assert.ok(spawned);
});

test('Hard numbered blocks descend on their resistance cadence', () => {
  const hard = {
    ...levels[70],
    layout: ['3...........', '............'],
    movingStones: { timeToCriticalSeconds: 120, spawnIntervalSeconds: 30, maxActive: 1 },
  };
  const engine = new QuantumBreakoutEngine([hard], { random: () => 0.99 });
  engine.resize(400, 800);
  engine.startLevel(0);
  const numbered = engine.blocks.find((block) => block.symbol === '3');
  assert.equal(numbered.moving, true);
  assert.equal(numbered.descentCyclesRequired, 3);
  const originalRow = numbered.row;
  engine.updateMovingStones(0, 1);
  engine.updateMovingStones(0, 1);
  assert.equal(numbered.row, originalRow);
  engine.updateMovingStones(0, 1);
  assert.equal(numbered.row, originalRow + 1);
});

test('Hard launcher fires immediately in the selected direction on release', () => {
  const engine = new QuantumBreakoutEngine([levels[70]], { random: () => 0.99 });
  engine.resize(400, 800);
  engine.startLevel(0);
  engine.setLaunchAngle(0.4);
  engine.launch();
  assert.equal(engine.status, 'playing');
  assert.equal(engine.launchAngle, 0.4);
  assert.equal(engine.particles[0].attached, false);
  assert.ok(engine.particles[0].vx > 0);
  assert.ok(engine.particles[0].vy < 0);
});

test('Hard emanglement selects same-resistance blocks, distributes damage, and commits once', () => {
  const hard = { ...levels[70], layout: ['1112........', '............'], movingStones: { timeToCriticalSeconds: 120, spawnIntervalSeconds: 30, maxActive: 1 } };
  const engine = new QuantumBreakoutEngine([hard], { random: () => 0.99 });
  engine.resize(400, 800);
  engine.startLevel(0);
  assert.deepEqual(engine.getAvailableEntanglementResistances(), [1]);
  assert.equal(engine.beginEntanglementSelection(), true);
  assert.equal(engine.status, 'planning');
  assert.equal(engine.planningRemaining, 30);
  assert.equal(engine.selectEntanglementResistance(2), false);
  assert.equal(engine.selectEntanglementResistance(1), true);
  engine.setLaunchAngle(0.25);
  engine.confirmPlan();
  assert.equal(engine.status, 'playing');
  assert.equal(engine.hardPowerState.entanglementUsed, true);
  assert.equal(engine.particles.length, 1);
  const group = engine.blocks.filter((block) => block.entanglementGroupId);
  assert.equal(group.length, 3);
  assert.deepEqual(new Set(group.map((block) => block.entanglementSymbol)), new Set(['∞', 'Ψ', '↔']));
  const particle = engine.particles[0], target = group[0];
  Object.assign(particle, { attached: false, x: target.x, y: target.y - target.height / 2 + particle.radius * 0.5, vx: 0, vy: engine.ballSpeed() });
  engine.resolveNearbyBlocks(particle);
  for (const block of group) assert.ok(Math.abs(block.hp - 1 / 3) < 1e-8);
  assert.equal(engine.beginEntanglementSelection(), false);
});

test('hard powers unlock cumulatively from their campaign milestone and all unlock in Hardcore', () => {
  const engine = new QuantumBreakoutEngine([levels[70], levels[80], levels[90], { ...levels[0], campaignLevel: 1, hardcore: true }]);
  const unlocked = (index) => { engine.levelIndex = index; return ['entanglement', 'wormholes', 'atomic-bomb'].map((power) => engine.isHardPowerUnlocked(power)); };
  assert.deepEqual(unlocked(0), [true, false, false]);
  assert.deepEqual(unlocked(1), [true, true, false]);
  assert.deepEqual(unlocked(2), [true, true, true]);
  assert.deepEqual(unlocked(3), [true, true, true]);
});

test('atomic bomb destroys the center and applies regional percentages to numbered blocks', () => {
  const level = { ...levels[90], layout: ['111.........', '234.........', '151.........', '............'], movingStones: undefined };
  const engine = new QuantumBreakoutEngine([level], { random: () => 0.99 });
  engine.resize(400, 800);
  engine.startLevel(0);
  engine.status = 'playing';
  const center = engine.blocks.find((block) => block.row === 1 && block.column === 1);
  const orthogonal = [[0,1],[1,0],[1,2],[2,1]].map(([row,column]) => engine.blocks.find((block) => block.row === row && block.column === column));
  const outside = engine.blocks.find((block) => block.row === 0 && block.column === 0);
  assert.equal(engine.activateAtomicBomb(center.x, center.y), true);
  assert.ok(!engine.blocks.includes(center));
  assert.ok(orthogonal.every((block) => block && engine.blocks.includes(block) && block.hp === block.maxHp * 0.5));
  assert.equal(outside.hp, outside.maxHp * 0.75);
  assert.equal(engine.hardPowerState.atomicCooldownCycles, 10);
  assert.equal(engine.activateAtomicBomb(center.x, center.y), false);
});

test('a tunnelable stone against a wall forces escape when the ball is pinned', () => {
  const level = { ...levels[90], layout: ['M...........', '............'], movingStones: undefined };
  const events = [];
  const engine = new QuantumBreakoutEngine([level], { random: () => 0.2, onEvent: (event) => events.push(event) });
  engine.resize(400, 800);
  engine.startLevel(0);
  const stone = engine.blocks.find((block) => block.tunnelable);
  const ball = { id: 77, x: 16, y: stone.y, vx: -100, vy: 0, radius: 4, attached: false, barrierContacts: new Set() };
  engine.particles = [ball];
  engine.resolveWalls(ball);
  engine.resolveNearbyBlocks(ball);
  assert.equal(engine.stats.tunnelSuccesses, 1);
  assert.ok(ball.x > 12 + ball.radius + stone.width, 'ball is transported through the stone away from the wall');
  assert.equal(events.filter((event) => event.type === 'quantum-tunneling').length, 1);
});

test('atomic blast slows balls at easy speed for two seconds then restores speed gradually', () => {
  const engine = new QuantumBreakoutEngine([levels[90]], { random: () => 0.99 });
  engine.resize(400, 800);
  engine.startLevel(0);
  engine.status = 'playing';
  engine.beginAtomicSlowdown(2);
  assert.equal(engine.speedFactor, 0.48);
  engine.step(1);
  assert.equal(engine.speedFactor, 0.74);
  engine.step(1);
  assert.equal(engine.speedFactor, 1);
  assert.equal(engine.atomicSlowdownRemaining, 0);
});

test('wormholes transport particles and recharge after thirty gameplay cycles', () => {
  const engine = new QuantumBreakoutEngine([levels[80]], { random: () => 0.99 });
  engine.resize(400, 800);
  engine.startLevel(0);
  engine.status = 'playing';
  const first = { row: 0, column: 0 };
  const second = { row: 2, column: 2 };
  const point = ({ row, column }) => ({ x: engine.cell.left + (column + 0.5) * engine.cell.width, y: engine.cell.top + (row + 0.5) * engine.cell.height });
  assert.equal(engine.placeWormhole(...Object.values(point(first))), false);
  assert.equal(engine.placeWormhole(...Object.values(point(second))), true);
  const particle = engine.particles[0];
  Object.assign(particle, point(first), { attached: false, vx: 0, vy: -engine.ballSpeed() });
  engine.resolveWormhole(particle);
  assert.deepEqual({ x: particle.x, y: particle.y }, point(second));
  assert.equal(engine.hardPowerState.wormholeCooldownCycles, 30);
});

test('Hardcore generates endless descending waves and keeps attempt score and elapsed time', () => {
  const hard = { ...levels[0], id: 'hardcore-test', campaignLevel: 1, hardcore: true, layout: ['1...........', '............'], movingStones: { timeToCriticalSeconds: 90, spawnIntervalSeconds: 18, maxActive: 12 } };
  const engine = new QuantumBreakoutEngine([hard], { random: () => 0.99 });
  engine.resize(400, 800);
  engine.startLevel(0);
  engine.launch();
  engine.update(5000);
  engine.status = 'paused';
  engine.update(2000);
  assert.equal(engine.hardcoreElapsedSeconds, 7);
  const target = engine.blocks.find((block) => !block.indestructible);
  engine.status = 'playing';
  engine.destroyBlock(target);
  assert.equal(engine.hardcoreWave, 2);
  assert.equal(engine.levelIndex, 1);
  assert.equal(engine.score, target.scoreValue);
  assert.equal(engine.hardcoreElapsedSeconds, 7);
  assert.ok(engine.blocks.some((block) => block.moving));
});

test('slit diffraction splits into five reduced-force mini-particles once', () => {
  const events = [];
  const engine = new QuantumBreakoutEngine(levels, { onEvent: (event) => events.push(event) });
  engine.resize(400, 800);
  engine.startLevel(50);
  engine.launch();
  const original = engine.particles[0];
  const originalRadius = original.radius;
  original.x = engine.cell.left + (3.5 * engine.cell.width);
  const gateY = engine.cell.top + levels[50].slitGate.row * engine.cell.height;
  original.y = gateY + 1;
  original.vx = 0;
  original.vy = -engine.ballSpeed();
  engine.step(1 / 120);
  assert.equal(engine.particles.length, 5);
  assert.ok(engine.particles.every((particle) => particle.diffractionUsed && particle.damage === 0.2 && particle.radius < originalRadius));
  assert.equal(engine.particles.filter((particle) => particle.lifeRemaining == null).length, 1, 'one reduced-force particle remains playable after the temporary fan');
  assert.equal(engine.particles.reduce((sum, particle) => sum + particle.damage, 0), 1);
  assert.ok(engine.effects.some((effect) => effect.label === 'Difração quântica'));
  assert.ok(events.some((event) => event.type === 'sound' && event.tone === 'diffraction'));
});

test('already diffracted particles still collide with solid slit-gate sections', () => {
  const engine = new QuantumBreakoutEngine(levels);
  engine.resize(400, 800);
  engine.startLevel(50);
  const particle = engine.particles[0];
  const gate = engine.slitGates[0];
  const gateY = engine.cell.top + gate.row * engine.cell.height;
  particle.diffractionUsed = true;
  particle.x = engine.cell.left + engine.cell.width * gate.openings[0] + engine.cell.width * 0.9;
  particle.y = gateY - 2;
  particle.vy = -200;
  assert.equal(engine.resolveSlitGate(particle, gateY + 2, 0), true);
  assert.ok(particle.vy > 0);
  assert.equal(engine.particles.length, 1);
});

test('prism creates a linked half-force pair and recombines it at halo overlap', () => {
  const events = [];
  const engine = new QuantumBreakoutEngine(levels, { onEvent: (event) => events.push(event) });
  engine.startLevel(60);
  const prism = engine.blocks.find((block) => block.special === 'prism');
  const ball = engine.particles[0];
  ball.attached = false; ball.x = prism.x; ball.y = prism.y; ball.vx = 0; ball.vy = -engine.ballSpeed();
  engine.resolveNearbyBlocks(ball);
  assert.equal(engine.particles.length, 2);
  assert.ok(engine.particles.every((particle) => particle.entangled && particle.damage === 0.5 && particle.pairId === engine.particles[0].pairId));
  const [first, second] = engine.particles;
  first.x = second.x = 200; first.y = second.y = 300;
  engine.recombineEntangledPairs();
  assert.equal(engine.particles.length, 2, 'freshly divided particles need time to separate');
  first.entangledAge = second.entangledAge = 0.2;
  engine.recombineEntangledPairs();
  assert.equal(engine.particles.length, 1);
  assert.equal(engine.particles[0].damage, 1);
  assert.ok(engine.effects.some((effect) => effect.label === 'Interferência construtiva'));
  assert.ok(events.some((event) => event.type === 'sound' && event.tone === 'interference'));
});

test('prism splits on the three drawn tips and the trajectory guard breaks repeated surface cycles', () => {
  for (const tip of ['top', 'left', 'right']) {
    const engine = new QuantumBreakoutEngine(levels);
    engine.resize(400, 800);
    engine.startLevel(60);
    const prism = engine.blocks.find((block) => block.special === 'prism');
    const particle = engine.particles[0];
    particle.attached = false;
    particle.x = tip === 'left' ? prism.x - prism.width / 2 : tip === 'right' ? prism.x + prism.width / 2 : prism.x;
    particle.y = tip === 'top' ? prism.y - prism.height / 2 : prism.y + prism.height / 2;
    particle.vx = 0; particle.vy = -engine.ballSpeed();
    engine.resolveNearbyBlocks(particle);
    assert.equal(engine.particles.length, 2, `${tip} tip splits the particle`);
  }
  const guard = new QuantumBreakoutEngine(levels);
  guard.startLevel(69);
  const particle = guard.particles[0];
  particle.vx = 0; particle.vy = -guard.ballSpeed();
  const initialSpeed = Math.hypot(particle.vx, particle.vy);
  for (let cycle = 0; cycle < 5; cycle += 1) {
    guard.noteTrajectorySurface(particle, 'prism:phase-70-r1-c1');
    guard.noteTrajectorySurface(particle, 'wall:top');
  }
  assert.ok(Math.abs(particle.vy) >= initialSpeed * 0.54, 'loop recovery must steer decisively away from a shallow bounce corridor');
  assert.ok(Math.abs(Math.hypot(particle.vx, particle.vy) - initialSpeed) < 1e-8);
});

test('radiation emits four one-hit photons and neutrino resolves deterministically', () => {
  const bomb = new QuantumBreakoutEngine(levels, { random: () => 0.99 });
  bomb.startLevel(10);
  const radiation = bomb.blocks.find((block) => block.special === 'radiation');
  assert.ok(radiation);
  bomb.destroyBlock(radiation);
  assert.equal(bomb.photons.length, 4);
  assert.equal(bomb.cinematic, null);
  const common = bomb.blocks.find((block) => !block.indestructible && !block.special);
  bomb.photons = [{ x: common.x, y: common.y, vx: 120, vy: 0, radius: 5, life: 1 }];
  bomb.updateSpecialProjectiles(1 / 120);
  assert.equal(bomb.blocks.includes(common), false);
  assert.equal(bomb.photons.length, 0);

  const events = [];
  const engine = new QuantumBreakoutEngine(levels, { random: () => 0.1, onEvent: (event) => events.push(event) });
  engine.startLevel(20);
  const neutrinoBlock = engine.blocks.find((block) => block.special === 'neutrino');
  engine.grid[neutrinoBlock.row][neutrinoBlock.column] = null;
  engine.blocks.splice(engine.blocks.indexOf(neutrinoBlock), 1);
  engine.fireLethalNeutrino(neutrinoBlock.x, neutrinoBlock.y, neutrinoBlock);
  const projectile = engine.neutrinos[0];
  assert.ok(projectile);
  const target = projectile.target;
  projectile.x = target.x; projectile.y = target.y;
  engine.updateSpecialProjectiles(1 / 120);
  assert.equal(engine.blocks.includes(target), false);
  assert.ok(events.some((event) => event.type === 'quantum-result' && event.result === 'success'));

  const stoneGame = new QuantumBreakoutEngine(levels, { random: () => 0.1 });
  stoneGame.startLevel(20);
  const stone = stoneGame.blocks.find((block) => block.tunnelable);
  assert.ok(stone);
  stoneGame.neutrinos = [{ x: stone.x - 1, y: stone.y, vx: 520, vy: 0, target: stone, life: 1, generation: 0 }];
  stoneGame.cascade = { id: 'stone-test', elapsed: 0, generated: 1, targeted: new Set([stone.id]), cleared: false };
  stoneGame.updateSpecialProjectiles(1 / 120);
  assert.equal(stoneGame.blocks.includes(stone), false);

  const failureEvents = [];
  const failure = new QuantumBreakoutEngine(levels, { random: () => 0.9, onEvent: (event) => failureEvents.push(event) });
  failure.startLevel(20);
  const failureSource = failure.blocks.find((block) => block.special === 'neutrino');
  failure.grid[failureSource.row][failureSource.column] = null;
  failure.blocks.splice(failure.blocks.indexOf(failureSource), 1);
  failure.fireLethalNeutrino(failureSource.x, failureSource.y, failureSource);
  const failureShot = failure.neutrinos[0], failureTarget = failureShot.target;
  failureShot.x = failureTarget.x; failureShot.y = failureTarget.y;
  failure.updateSpecialProjectiles(1 / 120);
  assert.equal(failure.blocks.includes(failureTarget), true);
  assert.ok(failureEvents.some((event) => event.type === 'quantum-result' && event.result === 'failure'));
});

test('phase four and later configure eligible, non-eligible and independent barriers', () => {
  const engine = new QuantumBreakoutEngine(levels, { random: () => 0.3 });
  engine.startLevel(3);
  const eligible = engine.blocks.filter((block) => block.tunnelable);
  assert.ok(eligible.length > 0);
  assert.ok(eligible.every((block) => block.indestructible && block.barrierId && block.thickness > 0));
  engine.startLevel(7);
  assert.ok(engine.blocks.filter((block) => block.tunnelable).length >= 2);
});

test('particle additions stop at the configurable safety cap and reuse released objects', () => {
  const engine = new QuantumBreakoutEngine(levels, { random: () => 0.4 });
  engine.startLevel(0);
  assert.equal(engine.addParticles(600), MAX_PARTICLES - 1);
  assert.equal(engine.particles.length, MAX_PARTICLES);
  assert.equal(engine.addParticles(3), 0);
  const recycled = engine.particles.pop();
  engine.particlePool.push(recycled);
  const count = engine.particles.length;
  engine.addParticles(1);
  assert.equal(engine.particles.length, count + 1);
  assert.ok(engine.particles.includes(recycled));
});

test('a low-cost deterministic update keeps the game in a valid state', () => {
  const engine = new QuantumBreakoutEngine(levels, { random: () => 0.9 });
  engine.resize(390, 740);
  engine.startLevel(0);
  engine.launch();
  for (let frame = 0; frame < 240; frame += 1) engine.update(16.67);
  assert.ok(engine.particles.length >= 0 && engine.particles.length <= MAX_PARTICLES);
  assert.ok(['playing', 'ready', 'lost', 'cleared'].includes(engine.status));
});

test('pause and resume preserve an unlaunched particle in the ready state', () => {
  const engine = new QuantumBreakoutEngine(levels);
  engine.startLevel(0);
  engine.pause();
  assert.equal(engine.status, 'paused');
  engine.resume();
  assert.equal(engine.status, 'ready');
  assert.equal(engine.particles.length, 1);
  assert.equal(engine.particles[0].attached, true);
});

test('resizing preserves destroyed blocks and remaining hit points', () => {
  const engine = new QuantumBreakoutEngine(levels);
  engine.startLevel(1);
  const target = engine.blocks.find((block) => !block.indestructible && block.maxHp > 1);
  assert.ok(target);
  target.hp -= 1;
  const destroyed = engine.blocks.find((block) => !block.indestructible && block !== target);
  assert.ok(destroyed);
  engine.blocks.splice(engine.blocks.indexOf(destroyed), 1);

  engine.resize(390, 740);

  assert.equal(engine.grid[destroyed.row][destroyed.column], null);
  assert.equal(engine.grid[target.row][target.column].hp, target.hp);
  assert.equal(engine.blocks.includes(destroyed), false);
});

test('wide platform bonus expires after twelve seconds of active simulation', () => {
  const engine = new QuantumBreakoutEngine(levels);
  engine.startLevel(0);
  engine.applyPowerup({ id: 'wide', label: '↔' });
  const extendedWidth = engine.paddle.width;
  assert.ok(extendedWidth > engine.basePaddleWidth);
  engine.status = 'playing';
  for (let i = 0; i < 12 * 120; i += 1) engine.step(1 / 120);
  assert.equal(engine.wideRemaining, 0);
  assert.equal(engine.paddle.width, engine.basePaddleWidth);
});

test('debug lottery override is range checked and resets cleanly', () => {
  const engine = new QuantumBreakoutEngine(levels);
  engine.setDebugRoll(7);
  assert.equal(engine.debugRoll, 7);
  engine.setDebugRoll(21);
  assert.equal(engine.debugRoll, null);
  engine.setDebugRoll(null);
  assert.equal(engine.debugRoll, null);
});

test('engine emits one quantum event only after a successful collision on a marked barrier', () => {
  const events = [];
  let draws = 0;
  const engine = new QuantumBreakoutEngine(levels, {
    random: () => { draws += 1; return 0.3; },
    onEvent: (event) => events.push(event),
  });
  engine.startLevel(3);
  const barrier = engine.blocks.find((block) => block.tunnelable);
  const ball = { id: 99, x: barrier.x, y: barrier.y - barrier.height / 2 - 3, vx: 0, vy: 120, radius: 4, attached: false };
  engine.particles = [ball];
  engine.resolveNearbyBlocks(ball);
  assert.equal(engine.stats.tunnelAttempts, 1);
  assert.equal(engine.stats.tunnelSuccesses, 1);
  assert.equal(barrier.tunnelHitCount, 0, 'a successful chance tunnel resets that stone counter');
  const firstContactX = ball.x, firstContactY = ball.y;
  engine.resolveNearbyBlocks(ball);
  assert.equal(engine.stats.tunnelAttempts, 1, 'remaining overlap is one physical contact, not another lottery');
  engine.setDebugRoll(1);
  assert.equal(draws, 2);
  ball.barrierContacts.clear();
  ball.x = barrier.x; ball.y = barrier.y;
  engine.resolveNearbyBlocks(ball);
  assert.equal(engine.stats.tunnelAttempts, 2, 'a new physical contact gets an independent lottery');
  ball.x = firstContactX; ball.y = firstContactY;
  assert.equal(draws, 2);
  assert.equal(events.filter((event) => event.type === 'quantum-tunneling').length, 1);
  assert.equal(barrier.indestructible, true);
  assert.equal(barrier.hp, Infinity);
});

test('multiple balls skip the lottery but escape a tunnel stone on its tenth contact', () => {
  const events = [];
  let draws = 0;
  const engine = new QuantumBreakoutEngine(levels, {
    random: () => { draws += 1; return 0.3; },
    onEvent: (event) => events.push(event),
  });
  engine.startLevel(3);
  const barrier = engine.blocks.find((block) => block.tunnelable);
  const first = { id: 1, x: barrier.x, y: barrier.y - barrier.height / 2 - 3, vx: 0, vy: 120, radius: 4, attached: false };
  const second = { ...first, id: 2, x: first.x + 30 };
  engine.particles = [first, second];
  engine.resolveNearbyBlocks(first);
  assert.equal(engine.stats.tunnelAttempts, 0);
  assert.equal(draws, 0);
  assert.equal(barrier.tunnelHitCount, 1);

  for (let impact = 2; impact <= 10; impact += 1) {
    first.barrierContacts.clear();
    first.x = barrier.x;
    first.y = barrier.y - barrier.height / 2 - 3;
    engine.resolveNearbyBlocks(first);
    if (impact < 10) assert.equal(engine.stats.tunnelSuccesses, 0);
  }
  assert.equal(engine.stats.tunnelAttempts, 1);
  assert.equal(engine.stats.tunnelSuccesses, 1);
  assert.equal(barrier.tunnelHitCount, 0);
  assert.equal(draws, 0);
  assert.equal(events.filter((event) => event.type === 'quantum-tunneling').length, 1);
  engine.resolveWalls({ x: 4, y: 100, vx: -80, vy: 0, radius: 4 });
  assert.equal(engine.stats.tunnelAttempts, 1);
  assert.equal(draws, 0);
});
test('wall and paddle impacts emit throttled sound events; final life emits defeat sound', () => {
  const events = [];
  const engine = new QuantumBreakoutEngine(levels, { onEvent: (event) => events.push(event) });
  engine.startLevel(0, { lives: 1 });
  engine.status = 'playing';
  engine.resolveWalls({ x: 4, y: 200, vx: -100, vy: 0, radius: 4 });
  engine.resolvePaddle({ x: engine.paddle.x, y: engine.paddle.y, vx: 0, vy: 100, radius: 4 });
  engine.particles = [];
  engine.step(1 / 120);
  assert.ok(events.some((event) => event.type === 'sound' && event.tone === 'hit'));
  assert.ok(events.some((event) => event.type === 'sound' && event.tone === 'lose'));
});

test('clear and defeat states are reported to the application', () => {
  const results = [];
  const engine = new QuantumBreakoutEngine(levels, { onEnd: (result) => results.push(result) });
  engine.startLevel(0);
  engine.finishLevel();
  assert.equal(engine.status, 'cleared');
  assert.equal(results[0].outcome, 'cleared');

  engine.startLevel(0, { lives: 1 });
  engine.particles = [];
  engine.status = 'playing';
  engine.step(1 / 120);
  assert.equal(engine.status, 'lost');
  assert.equal(results[1].outcome, 'lost');
  assert.equal(results[1].reason, 'last-life');
});

test('intermediate levels apply real speed, unique block scores and temporary cascade recovery', () => {
  const engine = new QuantumBreakoutEngine(levels, { random: () => 0.1 });
  for (let group = 0; group < 6; group += 1) {
    engine.startLevel(group * 10);
    assert.equal(engine.ballSpeed(), engine.height * 0.47 * [0.7, 0.8, 0.9, 1, 1.1, 1.2][group]);
  }
  engine.startLevel(30);
  const scored = engine.blocks.find((block) => block.scoreValue === 5);
  assert.ok(scored && scored.hp === 5 && scored.resistanceOriginal === 5 && scored.blockType === 'common');
  const original = engine.score;
  engine.destroyBlock(scored);
  engine.destroyBlock(scored);
  assert.equal(engine.score, original + 5);

  engine.startLevel(20);
  engine.blocks = engine.blocks.filter((block) => block.special === 'neutrino' || block.tunnelable);
  engine.grid = engine.grid.map((row) => row.map((block) => block && (block.special === 'neutrino' || block.tunnelable) ? block : null));
  const source = engine.blocks.find((block) => block.special === 'neutrino');
  engine.fireLethalNeutrino(source.x, source.y, source);
  assert.equal(engine.neutrinos.length, 1);
  const shot = engine.neutrinos[0];
  assert.equal(shot.generation, 0);
  const target = shot.target;
  shot.x = target.x; shot.y = target.y;
  engine.updateSpecialProjectiles(1 / 120);
  for (let i = 0; engine.cascade && i < 100; i += 1) {
    const next = engine.neutrinos[0];
    if (next) { next.x = next.target.x; next.y = next.target.y; }
    engine.updateSpecialProjectiles(1 / 120);
  }
  if (engine.cascade?.cleared) engine.cascade.cleared = false;
  if (engine.cascade) engine.endNeutrinoCascade();
  assert.equal(engine.cascade, null);
  assert.equal(engine.speedFactor, 0.25);
  engine.status = 'playing';
  engine.updateRecovery(1.5);
  assert.ok(engine.speedFactor > 0.25 && engine.speedFactor < 1);
  engine.updateRecovery(1.5);
  assert.equal(engine.speedFactor, 1);
});

test('moving stones and final-block timer respect configured gameplay time', () => {
  const stones = new QuantumBreakoutEngine(levels, { random: () => 0.9 });
  stones.startLevel(40);
  const stone = stones.blocks.find((block) => block.moving);
  assert.ok(stone && stones.stoneCyclesPerMove > 0);
  const previousRow = stone.row;
  const interval = stones.stoneCyclesPerMove * GAME_CLOCK_INTERVAL_SECONDS;
  stones.updateMovingStones(interval + 0.01, stones.clock.advance(interval + 0.01));
  assert.equal(stone.row, previousRow + 1);

  const timed = new QuantumBreakoutEngine(levels, { random: () => 0.9 });
  timed.startLevel(50);
  timed.blocks.filter((block) => !block.indestructible).slice(1).forEach((block) => timed.destroyBlock(block));
  assert.equal(timed.lastBlockRemaining, 60);
  timed.updateLastBlockTimer(59);
  assert.equal(timed.status, 'ready');
  timed.status = 'playing';
  timed.updateLastBlockTimer(1);
  assert.equal(timed.status, 'lost');
  assert.equal(timed.endReason, 'timeout');

  const regenerating = new QuantumBreakoutEngine(levels, { random: () => 0 });
  regenerating.resize(400, 800);
  regenerating.startLevel(50);
  for (const stone of regenerating.blocks.filter((block) => block.moving)) {
    if (stone.row >= 0) regenerating.grid[stone.row][stone.column] = null;
  }
  regenerating.blocks = regenerating.blocks.filter((block) => !block.moving);
  regenerating.updateMovingStones(18, regenerating.clock.advance(18));
  const spawned = regenerating.blocks.find((block) => block.moving && block.id.startsWith('falling-stone-'));
  assert.ok(spawned, 'new stones do not depend on a surviving initial stone');
  assert.equal(regenerating.grid[spawned.row][spawned.column], spawned);
});
