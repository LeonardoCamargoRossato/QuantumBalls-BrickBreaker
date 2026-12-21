import test from 'node:test';
import assert from 'node:assert/strict';
import levels from '../../src/game/levels/levels.json' with { type: 'json' };
import { QuantumBreakoutEngine } from '../../src/game/engine/QuantumBreakoutEngine.js';
import { ENTANGLEMENT_BALANCE } from '../../src/game/levels/balance.js';

function engineFor(layout, options = {}) {
  const engine = new QuantumBreakoutEngine([{ ...levels[90], layout, movingStones: undefined, guaranteedPowerups: {}, ...options }], { random: () => 0.99 });
  engine.resize(400, 800); engine.startLevel(0);
  return engine;
}
function groupOf(count, resistance = 5) {
  const cells = Array(count).fill(String(resistance)).concat(['2']);
  while (cells.length % 12) cells.push('.');
  const rows = [];
  for (let i = 0; i < cells.length; i += 12) rows.push(cells.slice(i, i + 12).join(''));
  const engine = engineFor(rows);
  assert.equal(engine.activateEntanglement(resistance), true);
  return { engine, group: engine.blocks.filter((b) => b.entanglementGroupId) };
}
function collide(engine, target, damage) {
  const p = engine.particles[0];
  Object.assign(p, { attached: false, x: target.x, y: target.y - target.height / 2 + p.radius * 0.5, vx: 0, vy: 100, damage });
  engine.resolveNearbyBlocks(p);
  assert.equal(p.damage, damage, 'impact must not modify particle strength');
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

for (const count of [2, 5, 10, 20]) for (const strength of [1, 0.5, 0.2]) {
  test(`V5.2: ${count} survivors, strength ${strength}, exactly 2x total`, () => {
    const { engine, group } = groupOf(count);
    collide(engine, group[0], strength);
    assert.equal(ENTANGLEMENT_BALANCE.damageAmplification, 2);
    for (const b of group) near(b.hp, 5 - 2 * strength / count);
    near(group.reduce((sum, b) => sum + 5 - b.hp, 0), strength * 2);
    assert.equal(engine.score, 0);
  });
}
test('fractional accumulation destroys the group once, independent of processing order', () => {
  for (const reverse of [false, true]) {
    const { engine, group } = groupOf(20, 1);
    if (reverse) engine.blocks.reverse();
    for (let i = 0; i < 10; i++) engine.applyImpactDamage(group[0], 1);
    assert.equal(engine.score, 20);
    assert.ok(group.every((b) => b.destroyed));
    engine.applyImpactDamage(group[0], 1);
    assert.equal(engine.score, 20);
  }
});
test('neutrinos remove only their targets; divisor follows survivors and singleton unlinks', () => {
  const { engine, group } = groupOf(10);
  for (const target of group.slice(0, 8)) engine.resolveNeutrinoTarget({ target, generation: 0 }, true);
  assert.equal(engine.entanglementMembers(group[8]).length, 2);
  assert.equal(group[8].hp, 5);
  engine.applyImpactDamage(group[8], 1);
  assert.equal(group[8].hp, 4); assert.equal(group[9].hp, 4);
  engine.resolveNeutrinoTarget({ target: group[8], generation: 0 }, true);
  assert.equal(group[9].entanglementGroupId, undefined);
  engine.applyImpactDamage(group[9], 1);
  assert.equal(group[9].hp, 3);
});
test('radiation photon uses remaining target hp once without generating projectiles', () => {
  const { engine, group } = groupOf(5);
  group[0].hp = 2;
  engine.photons.push({ x: group[0].x, y: group[0].y, vx: 0, vy: 0, radius: 5, life: 1 });
  engine.updateSpecialProjectiles(0);
  near(group[0].hp, 1.2);
  for (const b of group.slice(1)) near(b.hp, 4.2);
  assert.equal(engine.photons.length, 0); assert.equal(engine.score, 0);
  engine.updateSpecialProjectiles(0);
  near(group[1].hp, 4.2);
  const normal = engine.blocks.find((b) => !b.entanglementGroupId);
  engine.photons.push({ x: normal.x, y: normal.y, vx: 0, vy: 0, radius: 5, life: 1 });
  engine.updateSpecialProjectiles(0);
  assert.equal(normal.destroyed, true); assert.equal(engine.score, 2);
});
test('manual subset toggles eligible members only; minimum two and one use per attempt', () => {
  const engine = engineFor(['555LLMP.....']);
  assert.deepEqual(engine.getAvailableEntanglementResistances(), [5, 10]);
  engine.beginEntanglementSelection();
  const [first, second, third] = engine.entanglementCandidates();
  assert.equal(engine.entanglementSelectedIds.size, 3);
  assert.equal(engine.toggleEntanglementBlock(engine.blocks.find((b) => b.indestructible).id), false);
  engine.toggleEntanglementBlock(first.id); engine.toggleEntanglementBlock(second.id);
  assert.equal(engine.activateEntanglement(), false);
  engine.toggleEntanglementBlock(second.id);
  engine.confirmPlan();
  assert.equal(first.entanglementGroupId, undefined);
  assert.equal(second.entanglementGroupId, third.entanglementGroupId);
  assert.equal(engine.beginEntanglementSelection(), false);
});
test('atomic center combo destroys twenty blocks and awards exactly 100 points', () => {
  const { engine, group } = groupOf(20);
  assert.equal(engine.previewAtomicBomb(group[0].x, group[0].y), 20);
  assert.equal(engine.activateAtomicBomb(group[0].x, group[0].y), true);
  assert.ok(group.every((b) => b.destroyed)); assert.equal(engine.score, 100);
  assert.equal(engine.activateAtomicBomb(group[0].x, group[0].y), false);
  assert.equal(engine.score, 100);
  assert.ok(engine.effects.some((effect) => effect.kind === 'entanglement' && effect.members.length === 20));
});
test('indirect atomic percentages do not trigger sharing or group annihilation', () => {
  const engine = engineFor(['555.........', '525.........', '555.........', '5...........']);
  engine.activateEntanglement(5);
  const center = engine.grid[1][1], orthogonal = engine.grid[0][1], diagonal = engine.grid[0][0], distant = engine.grid[3][0];
  engine.activateAtomicBomb(center.x, center.y);
  assert.equal(engine.score, 2);
  assert.equal(orthogonal.hp, 2.5); assert.equal(diagonal.hp, 3.75); assert.equal(distant.hp, 4.5);
  assert.equal(engine.entanglementMembers(distant).length, 9);
});
test('atomic bomb destroys five stones in a cross, preserves diagonal and distant stones', () => {
  const engine = engineFor(['MMM.........', 'MMM.........', 'MMM.........', 'M5..........']);
  const center = engine.grid[1][1];
  engine.activateAtomicBomb(center.x, center.y);
  assert.equal(engine.blocks.filter((b) => b.blockType === 'stone').length, 5);
  assert.equal(engine.score, 0);
  assert.equal(engine.grid[0][0].blockType, 'stone');
});
for (const reverse of [false, true]) test(`wormhole preserves object and group; triple combo works, direction ${reverse}`, () => {
  const { engine, group } = groupOf(5);
  const b = group[0], id = b.id, groupId = b.entanglementGroupId;
  b.hp = 4.25;
  const source = { row: b.row + 1, column: b.column }, exit = { row: 8, column: 6 };
  engine.hardPowerState.wormholes = reverse ? [exit, source] : [source, exit];
  const props = { hp: b.hp, resistanceOriginal: b.resistanceOriginal, scoreValue: b.scoreValue, moving: b.moving, descentCyclesRequired: b.descentCyclesRequired };
  assert.equal(engine.moveDescendingBlock(b, engine.paddle.y - 20), true);
  assert.equal(engine.grid[exit.row][exit.column], b);
  assert.equal(b.id, id); assert.equal(b.entanglementGroupId, groupId);
  for (const [key,value] of Object.entries(props)) assert.equal(b[key], value);
  assert.equal(engine.score, 0); assert.equal(engine.blocks.length, 6);
  assert.equal(engine.hardPowerState.wormholeCooldownCycles, 30);
  assert.equal(engine.entanglementMembers(b).length, 5);
  engine.applyImpactDamage(b, 1);
  near(b.hp, 3.85); near(group[1].hp, 4.6);
  assert.equal(engine.previewAtomicBomb(b.x, b.y), 5);
  engine.activateAtomicBomb(b.x, b.y);
  assert.equal(engine.score, 25); assert.ok(group.every((b) => b.destroyed));
});
test('occupied portal exit finds a free cell without overwriting a block', () => {
  const { engine, group } = groupOf(5);
  const b = group[0], occupied = group[4];
  engine.hardPowerState.wormholes = [{ row: b.row + 1, column: b.column }, { row: occupied.row, column: occupied.column }];
  assert.equal(engine.moveDescendingBlock(b, engine.paddle.y - 20), true);
  assert.equal(engine.grid[occupied.row][occupied.column], occupied);
  assert.equal(engine.grid[b.row][b.column], b);
  assert.equal(new Set(engine.blocks.map((b) => b.id)).size, engine.blocks.length);
});
