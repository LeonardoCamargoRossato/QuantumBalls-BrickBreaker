/** @typedef {{ status: string, score: number, lives: number, particles: number, blocks: number, phase: number, phases: number, stats: { collisions: number, tunnelAttempts: number, tunnelSuccesses: number } }} EngineSnapshot */
/** @typedef {{ outcome: 'cleared'|'lost', levelIndex: number, score: number, lives: number, levelScore?: number, stars?: number }} EngineResult */
/** @typedef {{ type: 'sound', tone: string } | { type: 'quantum-tunneling', x: number, y: number, barrierId: string } | { type: 'powerup', powerupId: string, label: string, x: number, y: number } | { type: 'quantum-power', power: string, x: number, y: number, label: string } | { type: 'quantum-result', result: 'success'|'failure', x: number, y: number, label: string }} EngineEvent */
/** @typedef {{ random?: () => number, onEvent?: (event: EngineEvent) => void, onSnapshot?: (snapshot: EngineSnapshot) => void, onEnd?: (result: EngineResult) => void, maxParticles?: number, reducedMotion?: boolean }} EngineOptions */

import { circleRectContact, frameSeconds, paddleBounceVelocity, resolveBarrierImpact } from '../physics/frame.js';

export const MAX_PARTICLES = 512;
const FIXED_STEP = 1 / 120;
const COLOR_ROWS = ['#55b8ff', '#43d9c5', '#a4ec71', '#ffd166', '#ff9f5a', '#c48cff'];
const POWERUPS = [
  { id: 'add-three', label: '+3', color: '#37a8ff' },
  { id: 'triple', label: '×3', color: '#ff9c48' },
  { id: 'extra-life', label: '♥', color: '#ff6e9e' },
  { id: 'wide', label: '↔', color: '#78e28b' },
];

export class QuantumBreakoutEngine {
  /** @param {Array<{id: string, layout: string[]}>} levels @param {EngineOptions} [options] */
  constructor(levels, { random = Math.random, onEvent = () => {}, onSnapshot = () => {}, onEnd = () => {}, maxParticles = MAX_PARTICLES, reducedMotion = false } = {}) {
    this.levels = levels;
    this.random = random;
    this.onEvent = onEvent;
    this.onSnapshot = onSnapshot;
    this.onEnd = onEnd;
    this.maxParticles = maxParticles;
    this.reducedMotion = reducedMotion;
    this.width = 800;
    this.height = 720;
    this.accumulator = 0;
    this.particles = [];
    this.particlePool = [];
    this.powerups = [];
    this.powerupPool = [];
    this.effects = [];
    this.photons = [];
    this.neutrinos = [];
    this.cinematic = null;
    this.score = 0;
    this.lives = 3;
    this.levelIndex = 0;
    this.status = 'ready';
    this.pausedFromStatus = null;
    this.stats = { collisions: 0, tunnelAttempts: 0, tunnelSuccesses: 0 };
    this.levelScore = 0;
    this.paddle = { x: 400, y: 640, width: 112, height: 14, targetX: 400 };
    this.basePaddleWidth = 112;
    this.wideRemaining = 0;
    this.grid = [];
    this.blocks = [];
    this.metricsTimer = 0;
    this.speedFactor = 1;
    this.debugRoll = null;
    this.nextParticleId = 1;
    this.layoutLevel(0);
  }

  resize(width, height) {
    const oldWidth = this.width;
    const oldHeight = this.height;
    this.width = Math.max(320, width);
    this.height = Math.max(360, height);
    const scaleX = this.width / oldWidth;
    const scaleY = this.height / oldHeight;
    this.paddle.y = this.height - Math.max(54, this.height * 0.09);
    this.basePaddleWidth = Math.max(86, Math.min(196, this.width * 0.18));
    this.paddle.width = this.wideRemaining > 0 ? Math.min(this.width * 0.34, this.basePaddleWidth * 1.45) : this.basePaddleWidth;
    this.paddle.x = Math.max(this.paddle.width / 2 + 12, Math.min(this.width - this.paddle.width / 2 - 12, this.paddle.x * scaleX));
    this.paddle.targetX = Math.max(this.paddle.width / 2 + 12, Math.min(this.width - this.paddle.width / 2 - 12, this.paddle.targetX * scaleX));
    for (const particle of this.particles) {
      particle.x *= scaleX;
      particle.y *= scaleY;
      particle.radius = Math.max(4, Math.min(8, this.width * 0.009));
      if (!particle.attached) {
        particle.vx *= scaleX;
        particle.vy *= scaleY;
        const magnitude = Math.hypot(particle.vx, particle.vy) || 1;
        const speed = this.ballSpeed();
        particle.vx = (particle.vx / magnitude) * speed;
        particle.vy = (particle.vy / magnitude) * speed;
      }
    }
    for (const powerup of this.powerups) {
      powerup.x *= scaleX;
      powerup.y *= scaleY;
      powerup.vy *= scaleY;
    }
    for (const effect of this.effects) {
      effect.x *= scaleX;
      effect.y *= scaleY;
    }
    const attached = this.particles.find((particle) => particle.attached);
    if (attached) {
      attached.x = this.paddle.x;
      attached.y = this.paddle.y - attached.radius - this.paddle.height / 2 - 2;
    }
    this.positionBlocks();
  }

  layoutLevel(index) {
    this.levelIndex = Math.max(0, Math.min(this.levels.length - 1, index));
    const level = this.levels[this.levelIndex];
    this.blocks = [];
    level.layout.forEach((row, rowIndex) => {
      [...row].forEach((symbol, column) => {
        if (symbol === '.' || symbol === ' ') return;
        const barrier = symbol === 'T' || symbol === '#';
        const special = symbol === 'F' ? 'radiation' : symbol === 'N' ? 'neutrino' : null;
        const hp = barrier ? Infinity : Math.max(1, Number(symbol) || 1);
        const block = {
          id: `${level.id}-r${rowIndex}-c${column}`,
          row: rowIndex,
          column,
          x: 0,
          y: 0,
          width: 0,
          height: 0,
          hp,
          maxHp: hp,
          indestructible: barrier,
          tunnelable: symbol === 'T',
          special,
          barrierId: barrier ? `${level.id}-barrier-r${rowIndex}-c${column}` : null,
          thickness: 0,
          color: barrier ? (symbol === 'T' ? '#727b8b' : '#555d6b') : special === 'radiation' ? '#ffd34f' : special === 'neutrino' ? '#5feaff' : COLOR_ROWS[rowIndex % COLOR_ROWS.length],
        };
        this.blocks.push(block);
      });
    });
    this.positionBlocks();
  }

  positionBlocks() {
    const level = this.levels[this.levelIndex];
    const columns = Math.max(...level.layout.map((row) => row.length));
    const cellWidth = Math.min((this.width * 0.92) / columns, 84);
    const cellHeight = Math.max(22, Math.min(34, this.height * 0.034));
    const top = Math.max(66, this.height * 0.105);
    const left = (this.width - cellWidth * columns) / 2;
    this.cell = { width: cellWidth, height: cellHeight, left, top, columns };
    this.grid = level.layout.map((row) => Array.from({ length: columns }, () => null));
    for (const block of this.blocks) {
      block.x = left + (block.column + 0.5) * cellWidth;
      block.y = top + (block.row + 0.5) * cellHeight;
      block.width = cellWidth * 0.88;
      block.height = cellHeight * 0.67;
      block.thickness = block.indestructible ? Math.min(block.width, block.height) : 0;
      this.grid[block.row][block.column] = block;
    }
  }

  startLevel(index = this.levelIndex, { score = this.score, lives = this.lives } = {}) {
    this.releaseAllParticles();
    this.releaseAllPowerups();
    this.photons.length = 0;
    this.neutrinos.length = 0;
    this.cinematic = null;
    this.score = score;
    this.levelScore = 0;
    this.lives = lives;
    this.wideRemaining = 0;
    this.paddle.width = this.basePaddleWidth;
    this.stats = { collisions: 0, tunnelAttempts: 0, tunnelSuccesses: 0 };
    this.layoutLevel(index);
    this.status = 'ready';
    this.pausedFromStatus = null;
    this.spawnParticle(true);
    this.emitSnapshot();
  }

  setTarget(x) {
    this.paddle.targetX = Math.max(this.paddle.width / 2 + 12, Math.min(this.width - this.paddle.width / 2 - 12, x));
  }

  launch() {
    if (this.status !== 'ready') return;
    this.status = 'playing';
    const particle = this.particles.find((item) => item.attached);
    if (!particle) return;
    particle.attached = false;
    const speed = this.ballSpeed();
    const initialAngle = (this.random() - 0.5) * 0.72;
    particle.vx = Math.sin(initialAngle) * speed;
    particle.vy = -Math.cos(initialAngle) * speed;
    this.onEvent({ type: 'sound', tone: 'launch' });
    this.emitSnapshot();
  }

  pause() {
    if (this.status === 'playing' || this.status === 'ready') {
      this.pausedFromStatus = this.status;
      this.status = 'paused';
    }
    this.emitSnapshot();
  }

  resume() {
    if (this.status === 'paused') {
      this.status = this.pausedFromStatus ?? 'playing';
      this.pausedFromStatus = null;
    }
    this.emitSnapshot();
  }

  update(deltaMs) {
    if (this.status !== 'playing') return;
    const elapsed = Math.min(deltaMs, 50);
    let timeScale = 1;
    if (this.cinematic) {
      this.cinematic.remaining = Math.max(0, this.cinematic.remaining - elapsed);
      timeScale = this.cinematic.suspension > 0 ? 0 : this.cinematic.scale;
      this.cinematic.suspension = Math.max(0, this.cinematic.suspension - elapsed);
      if (this.cinematic.remaining <= 0) this.cinematic = null;
    }
    this.accumulator += frameSeconds(elapsed * timeScale);
    while (this.accumulator >= FIXED_STEP) {
      this.step(FIXED_STEP);
      this.accumulator -= FIXED_STEP;
      if (this.status !== 'playing') break;
    }
    this.metricsTimer += Math.min(deltaMs, 50);
    if (this.metricsTimer >= 100) {
      this.metricsTimer = 0;
      this.emitSnapshot();
    }
  }

  step(dt) {
    if (this.wideRemaining > 0) {
      this.wideRemaining = Math.max(0, this.wideRemaining - dt);
      if (this.wideRemaining < 1e-9) this.wideRemaining = 0;
      if (this.wideRemaining === 0) this.paddle.width = this.basePaddleWidth;
    }
    const move = Math.min(1, dt * 18);
    this.paddle.x += (this.paddle.targetX - this.paddle.x) * move;
    const attached = this.particles.find((particle) => particle.attached);
    if (attached) {
      attached.x = this.paddle.x;
      attached.y = this.paddle.y - attached.radius - this.paddle.height / 2 - 2;
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      if (particle.attached) continue;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      this.resolveWalls(particle);
      if (this.status !== 'playing') return;
      this.resolvePaddle(particle);
      this.resolveNearbyBlocks(particle);
      if (particle.y - particle.radius > this.height + 4) this.releaseParticleAt(i);
    }

    this.updateSpecialProjectiles(dt);
    this.updatePowerups(dt);
    this.updateEffects(dt);
    if (this.particles.length === 0) this.loseParticleSet();
  }

  resolveWalls(particle) {
    const left = 12;
    const right = this.width - 12;
    const top = 48;
    let collided = false;
    if (particle.x - particle.radius < left) {
      particle.x = left + particle.radius;
      particle.vx = Math.abs(particle.vx);
      this.noteCollision();
      collided = true;
    } else if (particle.x + particle.radius > right) {
      particle.x = right - particle.radius;
      particle.vx = -Math.abs(particle.vx);
      this.noteCollision();
      collided = true;
    }
    if (particle.y - particle.radius < top) {
      particle.y = top + particle.radius;
      particle.vy = Math.abs(particle.vy);
      this.noteCollision();
      collided = true;
    }
    if (collided) this.onEvent({ type: 'sound', tone: 'hit' });
  }

  resolvePaddle(particle) {
    if (particle.vy <= 0) return;
    const paddle = this.paddle;
    const verticalHit = particle.y + particle.radius >= paddle.y - paddle.height / 2
      && particle.y - particle.radius <= paddle.y + paddle.height / 2;
    const horizontalHit = Math.abs(particle.x - paddle.x) <= paddle.width / 2 + particle.radius;
    if (!verticalHit || !horizontalHit) return;
    particle.y = paddle.y - paddle.height / 2 - particle.radius - 1;
    const bounce = paddleBounceVelocity(particle.x, paddle.x, paddle.width, Math.hypot(particle.vx, particle.vy));
    particle.vx = bounce.vx;
    particle.vy = bounce.vy;
    this.noteCollision();
    this.onEvent({ type: 'sound', tone: 'hit' });
  }

  resolveNearbyBlocks(particle) {
    const { width, height, left, top, columns } = this.cell;
    const centerColumn = Math.round((particle.x - left - width / 2) / width);
    const centerRow = Math.round((particle.y - top - height / 2) / height);
    for (let row = centerRow - 1; row <= centerRow + 1; row += 1) {
      if (row < 0 || row >= this.grid.length) continue;
      for (let column = centerColumn - 1; column <= centerColumn + 1; column += 1) {
        if (column < 0 || column >= columns) continue;
        const block = this.grid[row][column];
        if (!block) continue;
        const contact = circleRectContact(particle.x, particle.y, particle.radius, block, particle.vx, particle.vy);
        if (!contact) continue;
        if (block.indestructible) {
          const outcome = resolveBarrierImpact(particle, block, contact, this.particles.length, () => {
            this.stats.tunnelAttempts += 1;
            if (this.debugRoll !== null) return this.debugRoll;
            return Math.floor(this.random() * 20) + 1;
          });
          if (outcome.kind === 'tunneled') {
            this.stats.tunnelSuccesses += 1;
            const effect = { x: block.x, y: block.y, elapsed: 0, duration: 2 };
            this.effects.push(effect);
            this.onEvent({ type: 'quantum-tunneling', x: block.x, y: block.y, barrierId: block.barrierId });
          }
        } else {
          const dot = particle.vx * contact.nx + particle.vy * contact.ny;
          if (dot < 0) {
            particle.vx -= 2 * dot * contact.nx;
            particle.vy -= 2 * dot * contact.ny;
          }
          const distance = (Math.abs(contact.nx) ? block.width / 2 : block.height / 2) + particle.radius + 1;
          particle.x = block.x + contact.nx * distance;
          particle.y = block.y + contact.ny * distance;
          block.hp -= 1;
          if (block.hp <= 0) this.destroyBlock(block);
          else this.onEvent({ type: 'sound', tone: 'hit' });
        }
        this.noteCollision();
        this.normalizeParticle(particle);
        return;
      }
    }
  }

  destroyBlock(block, { allowBarrier = false } = {}) {
    if (block.indestructible && !allowBarrier) return;
    this.grid[block.row][block.column] = null;
    const index = this.blocks.indexOf(block);
    if (index >= 0) this.blocks.splice(index, 1);
    const points = block.indestructible ? 50 : 10 * block.maxHp;
    this.score += points;
    this.levelScore += points;
    this.onEvent({ type: 'sound', tone: 'break' });
    if (block.special === 'radiation') this.emitRadiation(block.x, block.y);
    if (block.special === 'neutrino') this.fireLethalNeutrino(block.x, block.y, block);
    if (this.random() < 0.14) this.spawnPowerup(block.x, block.y);
    if (!this.blocks.some((item) => !item.indestructible)) this.finishLevel();
  }

  emitRadiation(x, y) {
    this.onEvent({ type: 'sound', tone: 'radiation' });
    this.onEvent({ type: 'quantum-power', power: 'radiation', x, y, label: 'BOMBA DE RADIAÇÃO!' });
    this.cinematic = this.reducedMotion ? null : { remaining: 1050, suspension: 150, scale: 0.5 };
    this.effects.push({ x, y, elapsed: 0, duration: 0.85, kind: 'radiation', label: 'BOMBA DE RADIAÇÃO!' });
    for (let i = 0; i < 8; i += 1) {
      const angle = i * Math.PI / 4;
      this.photons.push({ x, y, vx: Math.cos(angle) * 390, vy: Math.sin(angle) * 390, radius: 5, life: 1.7 });
    }
  }

  fireLethalNeutrino(x, y, sourceBlock) {
    const target = this.blocks.filter((block) => block !== sourceBlock)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    this.onEvent({ type: 'sound', tone: 'neutrino' });
    this.onEvent({ type: 'quantum-power', power: 'neutrino', x, y, label: 'NEUTRINO LETAL!' });
    this.cinematic = this.reducedMotion ? null : { remaining: 1750, suspension: 250, scale: 0.35 };
    this.effects.push({ x, y, elapsed: 0, duration: 1.5, kind: 'neutrino', label: 'NEUTRINO LETAL!' });
    if (!target) return;
    const distance = Math.hypot(target.x - x, target.y - y) || 1;
    this.neutrinos.push({ x, y, target, vx: ((target.x - x) / distance) * 520, vy: ((target.y - y) / distance) * 520, remaining: distance, life: 2.2 });
  }

  updateSpecialProjectiles(dt) {
    for (let i = this.photons.length - 1; i >= 0; i -= 1) {
      const photon = this.photons[i];
      photon.x += photon.vx * dt; photon.y += photon.vy * dt; photon.life -= dt;
      const hit = this.blocks.find((block) => circleRectContact(photon.x, photon.y, photon.radius, block, photon.vx, photon.vy));
      if (hit) {
        if (!hit.indestructible && !hit.special) this.destroyBlock(hit);
        this.photons.splice(i, 1);
      } else if (photon.life <= 0 || photon.x < 12 || photon.x > this.width - 12 || photon.y < 48 || photon.y > this.height - 20) {
        this.photons.splice(i, 1);
      }
    }
    for (let i = this.neutrinos.length - 1; i >= 0; i -= 1) {
      const neutrino = this.neutrinos[i];
      const target = neutrino.target;
      if (!this.blocks.includes(target)) { this.neutrinos.splice(i, 1); continue; }
      const dx = target.x - neutrino.x, dy = target.y - neutrino.y;
      const distance = Math.hypot(dx, dy);
      const travel = Math.min(distance, 520 * dt);
      const length = distance || 1;
      neutrino.x += (dx / length) * travel; neutrino.y += (dy / length) * travel; neutrino.life -= dt;
      if (distance <= 520 * dt + Math.max(target.width, target.height) * 0.45) {
        this.onEvent({ type: 'sound', tone: 'neutrino-impact' });
        const success = this.random() < 0.5;
        this.effects.push({ x: target.x, y: target.y, elapsed: 0, duration: 1.3, kind: success ? 'neutrino-success' : 'neutrino-fail', label: success ? 'Parabéns! Neutrino letal!' : 'Não foi dessa vez!' });
        if (success) {
          this.onEvent({ type: 'quantum-result', result: 'success', x: target.x, y: target.y, label: 'Parabéns! Neutrino letal!' });
          this.destroyBlock(target, { allowBarrier: true });
        }
        else this.onEvent({ type: 'quantum-result', result: 'failure', x: target.x, y: target.y, label: 'Não foi dessa vez!' });
        this.neutrinos.splice(i, 1);
      } else if (neutrino.life <= 0) this.neutrinos.splice(i, 1);
    }
  }

  spawnPowerup(x, y, kind = null) {
    const type = kind ?? POWERUPS[Math.floor(this.random() * POWERUPS.length)].id;
    const definition = POWERUPS.find((item) => item.id === type) ?? POWERUPS[0];
    const powerup = this.powerupPool.pop() ?? {};
    Object.assign(powerup, { x, y, vy: 115, ...definition, active: true });
    this.powerups.push(powerup);
  }

  updatePowerups(dt) {
    for (let i = this.powerups.length - 1; i >= 0; i -= 1) {
      const powerup = this.powerups[i];
      powerup.y += powerup.vy * dt;
      const caught = powerup.y >= this.paddle.y - this.paddle.height / 2 - 12
        && powerup.y <= this.paddle.y + this.paddle.height / 2 + 12
        && Math.abs(powerup.x - this.paddle.x) <= this.paddle.width / 2 + 12;
      if (caught) {
        this.applyPowerup(powerup);
        this.releasePowerupAt(i);
      } else if (powerup.y > this.height + 24) this.releasePowerupAt(i);
    }
  }

  applyPowerup(powerup) {
    if (powerup.id === 'add-three') this.addParticles(3);
    if (powerup.id === 'triple') this.addParticles(Math.max(0, this.particles.length * 2));
    if (powerup.id === 'extra-life') this.lives = Math.min(9, this.lives + 1);
    if (powerup.id === 'wide') {
      this.wideRemaining = 12;
      this.paddle.width = Math.min(this.width * 0.34, this.basePaddleWidth * 1.45);
    }
    this.onEvent({ type: 'powerup', powerupId: powerup.id, label: powerup.label, x: this.paddle.x, y: this.paddle.y });
    this.emitSnapshot();
  }

  addParticles(count) {
    const sourceParticles = [...this.particles];
    if (sourceParticles.length === 0) return 0;
    const requested = Math.min(count, this.maxParticles - this.particles.length);
    if (requested <= 0) return 0;
    for (let i = 0; i < requested; i += 1) {
      const source = sourceParticles[i % sourceParticles.length] ?? this.particles[0];
      const angle = ((i + 1) / (requested + 1) - 0.5) * 1.7 + (i % 2 ? 0.16 : -0.16);
      const speed = Math.hypot(source.vx, source.vy) || this.ballSpeed();
      const angleBase = Math.atan2(source.vy, source.vx) + angle;
      const particle = this.acquireParticle();
      Object.assign(particle, {
        id: this.nextParticleId++,
        x: source.x + Math.cos(angleBase) * (source.radius * 1.6),
        y: source.y + Math.sin(angleBase) * (source.radius * 1.6),
        vx: Math.cos(angleBase) * speed,
        vy: Math.sin(angleBase) * speed,
        radius: source.radius,
        attached: false,
      });
      this.particles.push(particle);
    }
    this.emitSnapshot();
    return requested;
  }

  spawnParticle(attached = false, source = null) {
    if (this.particles.length >= this.maxParticles) return null;
    const particle = this.acquireParticle();
    const radius = Math.max(4, Math.min(8, this.width * 0.009));
    Object.assign(particle, {
      id: this.nextParticleId++,
      x: source?.x ?? this.paddle.x,
      y: source?.y ?? (this.paddle.y - radius - this.paddle.height / 2 - 2),
      vx: 0,
      vy: 0,
      radius,
      attached,
    });
    this.particles.push(particle);
    return particle;
  }

  acquireParticle() {
    this.nextParticleId ??= 1;
    return this.particlePool.pop() ?? {};
  }

  normalizeParticle(particle) {
    const speed = this.ballSpeed();
    const length = Math.hypot(particle.vx, particle.vy) || speed;
    particle.vx = (particle.vx / length) * speed;
    particle.vy = (particle.vy / length) * speed;
    const minimum = speed * 0.22;
    if (Math.abs(particle.vy) < minimum) {
      particle.vy = Math.sign(particle.vy || -1) * minimum;
      const horizontal = Math.sqrt(Math.max(0, speed * speed - particle.vy * particle.vy));
      particle.vx = Math.sign(particle.vx || 1) * horizontal;
    }
  }

  releaseParticleAt(index) {
    const [particle] = this.particles.splice(index, 1);
    if (particle) {
      particle.attached = false;
      this.particlePool.push(particle);
    }
  }

  releaseAllParticles() {
    while (this.particles.length) this.releaseParticleAt(this.particles.length - 1);
  }

  releasePowerupAt(index) {
    const [powerup] = this.powerups.splice(index, 1);
    if (powerup) {
      powerup.active = false;
      this.powerupPool.push(powerup);
    }
  }

  releaseAllPowerups() {
    while (this.powerups.length) this.releasePowerupAt(this.powerups.length - 1);
  }

  loseParticleSet() {
    if (this.lives > 0) this.lives -= 1;
    if (this.lives <= 0) {
      this.status = 'lost';
      this.onEvent({ type: 'sound', tone: 'lose' });
      this.onEnd({ outcome: 'lost', levelIndex: this.levelIndex, score: this.score, lives: this.lives });
    } else {
      this.status = 'ready';
      this.spawnParticle(true);
    }
    this.emitSnapshot();
  }

  finishLevel() {
    this.status = 'cleared';
    const stars = this.lives >= 3 ? 3 : this.lives === 2 ? 2 : 1;
    this.onEnd({ outcome: 'cleared', levelIndex: this.levelIndex, score: this.score, levelScore: this.levelScore, stars });
    this.onEvent({ type: 'sound', tone: 'victory' });
    this.emitSnapshot();
  }

  ballSpeed() {
    return Math.min(this.height * (0.47 + this.levelIndex * 0.018), this.height * 0.76) * this.speedFactor;
  }

  noteCollision() {
    this.stats.collisions += 1;
  }

  setDebugRoll(roll) {
    this.debugRoll = Number.isInteger(roll) && roll >= 1 && roll <= 20 ? roll : null;
  }

  updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i -= 1) {
      this.effects[i].elapsed += dt;
      if (this.effects[i].elapsed >= this.effects[i].duration) this.effects.splice(i, 1);
    }
  }

  emitSnapshot() {
    this.onSnapshot({
      status: this.status,
      score: this.score,
      lives: this.lives,
      particles: this.particles.length,
      blocks: this.blocks.filter((block) => !block.indestructible).length,
      phase: this.levelIndex + 1,
      phases: this.levels.length,
      stats: { ...this.stats },
    });
  }
}
