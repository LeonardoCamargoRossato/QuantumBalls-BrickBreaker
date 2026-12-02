/**
 * Adapted from GH-Arcade's shared/frame.ts (MIT, commit ea7ae135c41782b0c67ab928b96c774f89d045e1).
 * Long frames are capped so a stalled tab cannot advance the simulation through a wall.
 */
export function frameSeconds(deltaMs, maxMs = 50) {
  return deltaMs > 0 ? Math.min(deltaMs, maxMs) / 1000 : 0;
}

/**
 * Adapted from GH-Arcade's games/breakout/scenes/GameScene.ts (MIT, same commit).
 * The impact offset maps smoothly to an angle, with a vertical minimum to avoid flat loops.
 */
export const PADDLE_MAX_BOUNCE_ANGLE = 1.08;

export function paddleBounceVelocity(ballX, paddleX, paddleWidth, speed, maxAngle = PADDLE_MAX_BOUNCE_ANGLE) {
  const offset = Math.max(-1, Math.min(1, (ballX - paddleX) / (paddleWidth / 2)));
  const angle = offset * maxAngle;
  let vx = speed * Math.sin(angle);
  let vy = -speed * Math.cos(angle);
  const minVertical = speed * 0.3;
  if (Math.abs(vy) < minVertical) vy = -minVertical;
  const length = Math.hypot(vx, vy) || speed;
  return { vx: (vx / length) * speed, vy: (vy / length) * speed };
}

export function circleRectContact(x, y, radius, rect, velocityX = 0, velocityY = 0) {
  const halfWidth = rect.width / 2;
  const halfHeight = rect.height / 2;
  const dx = x - rect.x;
  const dy = y - rect.y;
  const overlapX = radius + halfWidth - Math.abs(dx);
  const overlapY = radius + halfHeight - Math.abs(dy);
  if (overlapX <= 0 || overlapY <= 0) return null;

  let nx = 0;
  let ny = 0;
  if (overlapX < overlapY) {
    nx = dx === 0 ? (velocityX > 0 ? -1 : 1) : Math.sign(dx);
  } else if (overlapY < overlapX) {
    ny = dy === 0 ? (velocityY > 0 ? -1 : 1) : Math.sign(dy);
  } else if (Math.abs(velocityX) > Math.abs(velocityY)) {
    nx = dx === 0 ? (velocityX > 0 ? -1 : 1) : Math.sign(dx);
  } else {
    ny = dy === 0 ? (velocityY > 0 ? -1 : 1) : Math.sign(dy);
  }
  return { nx, ny, overlap: Math.min(overlapX, overlapY) };
}

/** Resolve a single eligible block impact using the independent 1-in-20 lottery. */
export function resolveBarrierImpact(ball, barrier, normal, activeBallCount, randomInteger) {
  const canTunnel = barrier.indestructible === true && barrier.tunnelable === true && activeBallCount === 1;
  if (!canTunnel) {
    reflectAndSeparate(ball, barrier, normal);
    return { kind: 'reflected', roll: null };
  }

  const roll = randomInteger();
  if (roll !== 7) {
    reflectAndSeparate(ball, barrier, normal);
    return { kind: 'reflected', roll };
  }

  const extent = Math.abs(normal.nx) > 0 ? barrier.width / 2 : barrier.height / 2;
  const distance = extent + ball.radius + 2;
  ball.x = barrier.x - normal.nx * distance;
  ball.y = barrier.y - normal.ny * distance;
  return { kind: 'tunneled', roll };
}

function reflectAndSeparate(ball, rect, normal) {
  const dot = ball.vx * normal.nx + ball.vy * normal.ny;
  if (dot < 0) {
    ball.vx -= 2 * dot * normal.nx;
    ball.vy -= 2 * dot * normal.ny;
  }
  const extent = Math.abs(normal.nx) > 0 ? rect.width / 2 : rect.height / 2;
  const distance = extent + ball.radius + 1;
  ball.x = rect.x + normal.nx * distance;
  ball.y = rect.y + normal.ny * distance;
}
