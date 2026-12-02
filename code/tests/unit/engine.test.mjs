import test from 'node:test';
import assert from 'node:assert/strict';
import levels from '../../src/game/levels/levels.json' with { type: 'json' };
import { MAX_PARTICLES, QuantumBreakoutEngine } from '../../src/game/engine/QuantumBreakoutEngine.js';

test('seventy declarative phases preserve identifiers, grouping and unique layouts', () => {
  assert.equal(levels.length, 70);
  assert.equal(new Set(levels.map((level) => level.id)).size, 70);
  assert.equal(new Set(levels.map((level) => level.layout.join('|'))).size, 70);
  for (const level of levels) assert.ok(level.layout.some((row) => /[1-3A-J]/.test(row)), `${level.id} has no destructible target`);
  for (let group = 0; group < 7; group += 1) assert.deepEqual(levels.slice(group * 10, group * 10 + 10).map((level) => level.campaignLevel), Array(10).fill(group));
  for (const level of levels.slice(20)) assert.ok((level.layout.join('').match(/N/g) ?? []).length <= 2, `${level.id} has too many original neutrinos`);
  assert.ok(levels.slice(50, 60).every((level) => level.slitGate?.splitCount === 5 && level.lastBlockChallenge));
  assert.ok(levels.slice(60).every((level) => level.layout.join('').includes('P')));
});

test('slit diffraction splits into five reduced-force mini-particles once', () => {
  const events = [];
  const engine = new QuantumBreakoutEngine(levels, { onEvent: (event) => events.push(event) });
  engine.resize(400, 800);
  engine.startLevel(50);
  engine.launch();
  const original = engine.particles[0];
  const originalRadius = original.radius;
  original.x = engine.cell.left + (5.5 * engine.cell.width);
  const gateY = engine.cell.top + levels[50].slitGate.row * engine.cell.height;
  original.y = gateY + 1;
  original.vx = 0;
  original.vy = -engine.ballSpeed();
  engine.step(1 / 120);
  assert.equal(engine.particles.length, 5);
  assert.ok(engine.particles.every((particle) => particle.diffractionUsed && particle.damage === 0.5 && particle.radius < originalRadius));
  assert.ok(engine.effects.some((effect) => effect.label === 'Difração quântica'));
  assert.ok(events.some((event) => event.type === 'sound' && event.tone === 'diffraction'));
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
  assert.equal(draws, 1);
  assert.equal(events.filter((event) => event.type === 'quantum-tunneling').length, 1);
  assert.equal(barrier.indestructible, true);
  assert.equal(barrier.hp, Infinity);
});

test('multiple balls and external walls do not roll or emit a tunnel event', () => {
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
  engine.resolveWalls({ x: 4, y: 100, vx: -80, vy: 0, radius: 4 });
  assert.equal(engine.stats.tunnelAttempts, 0);
  assert.equal(events.some((event) => event.type === 'quantum-tunneling'), false);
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
});

test('intermediate levels apply real speed, unique block scores and temporary cascade recovery', () => {
  const engine = new QuantumBreakoutEngine(levels, { random: () => 0.1 });
  for (let group = 0; group < 6; group += 1) {
    engine.startLevel(group * 10);
    assert.equal(engine.ballSpeed(), engine.height * 0.47 * [0.7, 0.8, 0.9, 1, 1.1, 1.2][group]);
  }
  engine.startLevel(30);
  const scored = engine.blocks.find((block) => block.scoreValue === 50);
  assert.ok(scored && scored.hp === 1 && scored.blockType === 'common');
  const original = engine.score;
  engine.destroyBlock(scored);
  engine.destroyBlock(scored);
  assert.equal(engine.score, original + 50);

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
  assert.ok(stone && stone.moveInterval > 0);
  const previousRow = stone.row;
  stones.updateMovingStones(stone.moveInterval + 0.01);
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
});
