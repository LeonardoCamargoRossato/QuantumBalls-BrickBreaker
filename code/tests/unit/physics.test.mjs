import test from 'node:test';
import assert from 'node:assert/strict';
import { circleRectContact, circleTriangleContact, frameSeconds, paddleBounceVelocity, resolveBarrierImpact } from '../../src/game/physics/frame.js';

test('caps long frames and treats invalid durations as zero', () => {
  assert.equal(frameSeconds(16), 0.016);
  assert.equal(frameSeconds(200), 0.05);
  assert.equal(frameSeconds(0), 0);
  assert.equal(frameSeconds(-1), 0);
});

test('paddle rebound is vertical at its center, aimed by offset, and keeps speed', () => {
  const center = paddleBounceVelocity(100, 100, 100, 500);
  const left = paddleBounceVelocity(50, 100, 100, 500);
  const right = paddleBounceVelocity(150, 100, 100, 500);
  assert.ok(Math.abs(center.vx) < 1e-8);
  assert.ok(center.vy < 0);
  assert.ok(left.vx < 0);
  assert.ok(right.vx > 0);
  for (const velocity of [center, left, right]) assert.ok(Math.abs(Math.hypot(velocity.vx, velocity.vy) - 500) < 1e-8);
  assert.ok(Math.abs(left.vy) >= 150);
});

test('circle contact identifies the nearest face and ignores distant blocks', () => {
  const block = { x: 100, y: 100, width: 40, height: 20 };
  assert.deepEqual(circleRectContact(100, 85, 6, block, 0, 1), { nx: 0, ny: -1, overlap: 1 });
  assert.equal(circleRectContact(10, 10, 4, block), null);
});

test('triangle collision detects all three prism tips and ignores a remote particle', () => {
  const triangle = { x: 100, y: 100, width: 40, height: 30 };
  for (const point of [{ x: 100, y: 85 }, { x: 80, y: 115 }, { x: 120, y: 115 }]) {
    assert.ok(circleTriangleContact(point.x, point.y, 4, triangle, 0, 1));
  }
  assert.equal(circleTriangleContact(160, 160, 4, triangle), null);
});

test('a draw of 7 tunnels through one eligible barrier and preserves velocity', () => {
  const ball = { x: 50, y: 102, vx: 0, vy: -120, radius: 4 };
  const barrier = { id: 'barrier-a', x: 50, y: 100, width: 60, height: 12, indestructible: true, tunnelable: true };
  const result = resolveBarrierImpact(ball, barrier, { nx: 0, ny: 1 }, 1, () => 7);
  assert.deepEqual(result, { kind: 'tunneled', roll: 7 });
  assert.equal(ball.y, 88);
  assert.deepEqual([ball.vx, ball.vy], [0, -120]);
  assert.equal(barrier.indestructible, true);
});

test('the other 19 outcomes reflect and place the ball outside the barrier', () => {
  for (let roll = 1; roll <= 20; roll += 1) {
    const ball = { x: 50, y: 108, vx: 10, vy: -120, radius: 4 };
    const barrier = { x: 50, y: 100, width: 60, height: 12, indestructible: true, tunnelable: true };
    const result = resolveBarrierImpact(ball, barrier, { nx: 0, ny: 1 }, 1, () => roll);
    if (roll === 7) {
      assert.equal(result.kind, 'tunneled');
      assert.equal(ball.vy, -120);
    } else {
      assert.equal(result.kind, 'reflected');
      assert.equal(result.roll, roll);
      assert.equal(ball.vy, 120);
      assert.equal(ball.y, 111);
    }
  }
});

test('two or more active particles disable the lottery without consuming randomness', () => {
  const ball = { x: 50, y: 108, vx: 0, vy: -120, radius: 4 };
  const barrier = { x: 50, y: 100, width: 60, height: 12, indestructible: true, tunnelable: true };
  let draws = 0;
  const result = resolveBarrierImpact(ball, barrier, { nx: 0, ny: 1 }, 2, () => { draws += 1; return 7; });
  assert.equal(result.kind, 'reflected');
  assert.equal(result.roll, null);
  assert.equal(draws, 0);
  assert.equal(ball.vy, 120);
});

test('non-eligible barriers never draw and always remain solid', () => {
  for (const tunnelable of [false, undefined]) {
    const ball = { x: 50, y: 108, vx: 0, vy: -120, radius: 4 };
    const barrier = { x: 50, y: 100, width: 60, height: 12, indestructible: true, tunnelable };
    let draws = 0;
    const result = resolveBarrierImpact(ball, barrier, { nx: 0, ny: 1 }, 1, () => { draws += 1; return 7; });
    assert.equal(result.kind, 'reflected');
    assert.equal(draws, 0);
  }
});

test('independent consecutive barriers need independent successful rolls', () => {
  const rolls = [7, 8];
  const outcomes = [];
  for (const id of ['barrier-a', 'barrier-b']) {
    const ball = { x: 50, y: 108, vx: 0, vy: -120, radius: 4 };
    const barrier = { id, x: 50, y: 100, width: 60, height: 12, indestructible: true, tunnelable: true };
    outcomes.push(resolveBarrierImpact(ball, barrier, { nx: 0, ny: 1 }, 1, () => rolls.shift()));
  }
  assert.deepEqual(outcomes.map(({ kind, roll }) => [kind, roll]), [['tunneled', 7], ['reflected', 8]]);
});

test('a forced tunneling impact bypasses the lottery and supports multiple active balls', () => {
  const ball = { x: 50, y: 102, vx: 0, vy: -120, radius: 4 };
  const barrier = { id: 'barrier-forced', x: 50, y: 100, width: 60, height: 12, indestructible: true, tunnelable: true };
  let draws = 0;
  const result = resolveBarrierImpact(ball, barrier, { nx: 0, ny: 1 }, 3, () => { draws += 1; return 1; }, true);
  assert.deepEqual(result, { kind: 'tunneled', roll: null });
  assert.equal(ball.y, 88);
  assert.deepEqual([ball.vx, ball.vy], [0, -120]);
  assert.equal(draws, 0);
});
