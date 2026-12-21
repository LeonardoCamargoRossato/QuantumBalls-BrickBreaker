/** @typedef {{ status: string, score: number, lives: number, particles: number, blocks: number, phase: number, phases: number, lastBlockRemaining: number|null, cascade: {active: boolean, generation: number, activeNeutrinos: number}, recoveryRemaining: number, clockCycles: number, planningRemaining: number, planningKind:string|null, launchAngle: number, entanglementPreviewResistance:number|null, entanglementOptions:number[], entanglementSelectedCount:number, hardPowerState: {entanglementUsed:boolean, atomicUses:number, atomicCooldownCycles:number, wormholeCooldownCycles:number, wormholes:Array<{row:number,column:number}>}, hardcore:boolean, hardcoreWave:number, hardcoreElapsedSeconds:number, stats: { collisions: number, tunnelAttempts: number, tunnelSuccesses: number } }} EngineSnapshot */
/** @typedef {{ outcome: 'cleared'|'lost', levelIndex: number, score: number, lives: number, levelScore?: number, stars?: number, reason?: string, hardcoreWave?: number, hardcoreElapsedSeconds?: number, hardcoreStats?: {collisions:number,tunnelAttempts:number,tunnelSuccesses:number} }} EngineResult */
/** @typedef {{ type: 'sound', tone: string } | { type: 'quantum-tunneling', x: number, y: number, barrierId: string } | { type: 'powerup', powerupId: string, label: string, x: number, y: number } | { type: 'quantum-power', power: string, x: number, y: number, label: string } | { type: 'quantum-result', result: 'success'|'failure', x: number, y: number, label: string } | { type: 'tutorial-event', key: string, label: string, text: string } | { type: 'tutorial-letter', letter: string, x: number, y: number } | { type: 'cinematic', active: boolean } | { type: 'challenge', label: string}} EngineEvent */
/** @typedef {{ random?: () => number, onEvent?: (event: EngineEvent) => void, onSnapshot?: (snapshot: EngineSnapshot) => void, onEnd?: (result: EngineResult) => void, maxParticles?: number, reducedMotion?: boolean }} EngineOptions */

import { circleRectContact, circleTriangleContact, frameSeconds, paddleBounceVelocity, resolveBarrierImpact } from '../physics/frame.js';
import { GAMEPLAY_LIMITS, ENTANGLEMENT_BALANCE, resistanceForSymbol } from '../levels/balance.js';
import { GAME_CLOCK_INTERVAL_SECONDS, GameClock } from './GameClock.js';

export const MAX_PARTICLES = 512;
export const MAX_LIVES = 3;
const FIXED_STEP = 1 / 120;
export const BLOCK_COLOR_PALETTE = Object.freeze(['#55b8ff', '#43d9c5', '#a4ec71', '#ffd166', '#ff9f5a', '#c48cff']);
const COLOR_ROWS = BLOCK_COLOR_PALETTE;
const POWERUPS = [
  { id: 'add-three', label: '+3', color: '#37a8ff' },
  { id: 'triple', label: '×3', color: '#ff9c48' },
  { id: 'extra-life', label: '♥', color: '#ff6e9e' },
  { id: 'wide', label: '↔', color: '#78e28b' },
];
const CAFE_LETTERS = { c: 'C', a: 'A', f: 'F', e: 'É' };
export const NEUTRINO_CASCADE_LIMITS = Object.freeze({ maxGeneration: 8, maxProjectiles: 64, branchesPerSuccess: 3, maxSeconds: 6, recoverySeconds: 3, recoveryStartSpeed: 0.25 });
export const LEVEL_SPEEDS = Object.freeze([0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6]);

export class QuantumBreakoutEngine {
  /** @param {Array<{id: string, name?: string, layout: string[], campaignLevel?: number, tutorial?: boolean, boss?: boolean, atomLabels?: Record<string,string>, wordLabels?: Record<string,string>, moleculeBonds?: string[][], scientificCaption?: string, lastBlockChallenge?: boolean, guaranteedPowerups?: Record<string,string>, movingStones?: {timeToCriticalSeconds: number, stepSeconds?: number, spawnIntervalSeconds?: number, maxActive?: number}, slitGates?: Array<{row:number,mode:string,openings:number[],segments?:number[][],splitCount?:number,movesWithStones?:boolean}>, slitGate?: {row: number, mode: string, openings: number[], segments?:number[][],movesWithStones?:boolean, splitCount?: number}}>} levels @param {EngineOptions} [options] */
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
    this.lives = 1;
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
    this.recoveryRemaining = 0;
    this.atomicSlowdownRemaining = 0;
    this.atomicSlowdownElapsed = 0;
    this.atomicSlowdownDuration = 2;
    this.cascade = null;
    this.lastBlockRemaining = null;
    this.endReason = null;
    this.fullscreenFallback = false;
    this.debugRoll = null;
    this.nextParticleId = 1;
    this.nextPairId = 1;
    this.clock = new GameClock();
    this.stoneMovementCycleCount = 0;
    this.stoneSpawnCycleCount = 0;
    this.stoneCyclesPerMove = 1;
    this.stoneSpawnEveryCycles = 0;
    this.spawnColumnCursor = 0;
    this.powerupCounts = { multipliers: 0, reservedMultipliers: 0 };
    this.hardPowerState = { entanglementUsed: false, atomicUses: 0, atomicCooldownCycles: 0, wormholeCooldownCycles: 0, wormholes: [] };
    this.planningKind = null;
    this.launchAngle = 0;
    this.planningRemaining = 0;
    this.pausedFromStatus = null;
    this.entanglementPreviewResistance = null;
    this.entanglementSelectionResistance = null;
    this.entanglementSelectedIds = new Set();
    this.atomicPreviewBlockId = null;
    this.entanglementGroupCounter = 1;
    this.hardcoreWave = 0;
    this.hardcoreStarted = false;
    this.hardcoreElapsedSeconds = 0;
    this.heartDropsSpawned = 0;
    this.extraLivesGranted = 0;
    this.slitGates = [];
    this.slitGateRows = [];
    this.destroyedTargets = 0;
    this.lifeMilestones = new Set();
    this.tutorialPaddleShown = false;
    this.tutorialDestroyShown = false;
    this.tutorialMultiplyShown = false;
    this.tutorialEventsShown = new Set();
    this.layoutLevel(0);
  }

  resize(width, height) {
    const oldWidth = this.width;
    const oldHeight = this.height;
    this.width = Math.max(320, width);
    this.height = Math.max(360, height);
    const scaleX = this.width / oldWidth;
    const scaleY = this.height / oldHeight;
    this.paddle.y = this.height * 0.8;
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
    this.configureMovingStones();
    for (const stone of this.blocks.filter((block) => block.moving)) stone.animationFromY = stone.y;
  }

  layoutLevel(index) {
    this.levelIndex = Math.max(0, Math.min(this.levels.length - 1, index));
    const level = this.levels[this.levelIndex];
    this.blocks = [];
    level.layout.forEach((row, rowIndex) => {
      [...row].forEach((symbol, column) => {
        if (symbol === '.' || symbol === ' ') return;
        const prism = symbol === 'P';
        const barrier = symbol === 'T' || symbol === '#' || symbol === 'M';
        const cafeLetter = CAFE_LETTERS[symbol] ?? null;
        const special = symbol === 'F' ? 'radiation' : symbol === 'N' ? 'neutrino' : prism ? 'prism' : cafeLetter ? 'cafe-letter' : null;
        const resistance = resistanceForSymbol(symbol);
        const hp = barrier || prism ? Infinity : resistance;
        const scoreValue = barrier || prism ? 0 : resistance;
        const atomLabel = level.atomLabels?.[`${rowIndex},${column}`] ?? null;
        const wordLabel = level.wordLabels?.[`${rowIndex},${column}`] ?? null;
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
          atomicIntegrity: barrier ? 2 : null,
          resistanceOriginal: hp,
          indestructible: barrier || prism,
          tunnelable: symbol === 'T' || symbol === 'M',
          tunnelHitCount: 0,
          special,
          atomLabel,
          wordLabel,
          cafeLabel: cafeLetter,
          powerupDrop: level.guaranteedPowerups?.[`${rowIndex},${column}`] ?? null,
          blockType: prism ? 'prism' : barrier ? 'stone' : special ?? 'common',
          scoreValue,
          symbol,
          moving: symbol === 'M' || (level.descendingNumberedBlocks === true && /^\d$/.test(symbol)),
          descentCyclesRequired: level.descendingNumberedBlocks === true && /^\d$/.test(symbol) ? Math.max(1, Number(symbol)) : 1,
          descentCycleProgress: 0,
          animationFromY: null,
          animationElapsed: 0,
          animationDuration: 0.24,
          barrierId: barrier ? `${level.id}-barrier-r${rowIndex}-c${column}` : null,
          thickness: 0,
          color: prism ? '#83e8ff' : barrier ? (symbol === 'T' ? '#727b8b' : '#555d6b') : special === 'radiation' ? '#ffd34f' : special === 'neutrino' ? '#5feaff' : special === 'cafe-letter' ? '#f4b6ff' : COLOR_ROWS[rowIndex % COLOR_ROWS.length],
          visitedPrisms: new Set(),
        };
        this.blocks.push(block);
      });
    });
    this.slitGates = level.slitGates ?? (level.slitGate ? [level.slitGate] : []);
    this.slitGateRows = this.slitGates.map((gate) => gate.row);
    this.initialTargetCount = this.blocks.filter((block) => !block.indestructible).length;
    const movingStone = this.blocks.find((block) => block.symbol === 'M') ?? this.blocks.find((block) => block.moving);
    this.movingStoneTemplate = movingStone ? { ...movingStone } : null;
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
    const criticalY = this.paddle.y - this.paddle.height / 2 - 14;
    const movementRows = Math.ceil((criticalY - top) / cellHeight) + 2;
    this.grid = Array.from({ length: Math.max(level.layout.length, movementRows) }, () => Array.from({ length: columns }, () => null));
    for (const block of this.blocks) {
      block.x = left + (block.column + 0.5) * cellWidth;
      block.targetY = top + (block.row + 0.5) * cellHeight;
      if (block.moving && block.animationFromY !== null && block.animationElapsed < block.animationDuration) {
        const t = Math.min(1, block.animationElapsed / block.animationDuration);
        block.y = block.animationFromY + (block.targetY - block.animationFromY) * t;
      } else block.y = block.targetY;
      block.width = cellWidth * 0.88;
      block.height = cellHeight * 0.67;
      block.thickness = block.indestructible ? Math.min(block.width, block.height) : 0;
      if (block.row >= 0 && block.row < this.grid.length) this.grid[block.row][block.column] = block;
    }
  }

  startLevel(index = this.levelIndex, { score = this.score, lives = this.lives } = {}) {
    this.accumulator = 0;
    this.effects.length = 0;
    this.releaseAllParticles();
    this.releaseAllPowerups();
    this.photons.length = 0;
    this.neutrinos.length = 0;
    this.cinematic = null;
    this.cascade = null;
    this.recoveryRemaining = 0;
    this.atomicSlowdownRemaining = 0;
    this.atomicSlowdownElapsed = 0;
    this.atomicSlowdownDuration = 2;
    this.speedFactor = 1;
    this.lastBlockRemaining = null;
    this.destroyedTargets = 0;
    this.lifeMilestones = new Set();
    this.tutorialEventsShown.clear();
    this.simulationTime = 0;
    this.clock.reset();
    this.stoneMovementCycleCount = 0;
    this.stoneSpawnCycleCount = 0;
    const selectedLevel = this.levels[Math.max(0, Math.min(this.levels.length - 1, index))];
    this.clock.configure(selectedLevel?.clockIntervalSeconds ?? GAME_CLOCK_INTERVAL_SECONDS);
    this.spawnColumnCursor = ((selectedLevel?.globalNumber ?? index + 1) * 5) % 12;
    const guaranteed = Object.values(selectedLevel?.guaranteedPowerups ?? {});
    this.powerupCounts = {
      multipliers: 0,
      reservedMultipliers: guaranteed.filter((kind) => kind === 'add-three' || kind === 'triple').length,
    };
    this.hardPowerState = { entanglementUsed: false, atomicUses: 0, atomicCooldownCycles: 0, wormholeCooldownCycles: 0, wormholes: [] };
    this.planningKind = null;
    this.launchAngle = 0;
    this.planningRemaining = 0;
    this.pausedFromStatus = null;
    this.entanglementPreviewResistance = null;
    this.entanglementSelectionResistance = null;
    this.entanglementSelectedIds = new Set();
    this.atomicPreviewBlockId = null;
    this.entanglementGroupCounter = 1;
    this.hardcoreWave = selectedLevel?.hardcore ? 1 : 0;
    this.hardcoreStarted = false;
    this.hardcoreElapsedSeconds = 0;
    this.heartDropsSpawned = 0;
    this.extraLivesGranted = 0;
    this.endReason = null;
    this.score = score;
    this.levelScore = 0;
    this.lives = Math.min(MAX_LIVES, Math.max(1, lives));
    this.wideRemaining = 0;
    this.paddle.width = this.basePaddleWidth;
    this.stats = { collisions: 0, tunnelAttempts: 0, tunnelSuccesses: 0 };
    this.layoutLevel(index);
    this.status = 'ready';
    this.pausedFromStatus = null;
    this.spawnParticle(true);
    this.configureMovingStones();
    if (this.levels[this.levelIndex]?.boss) {
      const bossLabel = this.levels[this.levelIndex]?.bossName ?? 'INTERFERÊNCIA';
      this.effects.push({ x: this.width / 2, y: 82, elapsed: 0, duration: 2.5, kind: 'boss', label: `BOSS FINAL — ${bossLabel}` });
    }
    this.emitSnapshot();
  }

  setTarget(x) {
    this.paddle.targetX = Math.max(this.paddle.width / 2 + 12, Math.min(this.width - this.paddle.width / 2 - 12, x));
  }

  launch() {
    if (this.status !== 'ready') return;
    if (this.hardcoreWave > 0) this.hardcoreStarted = true;
    if ((this.levels[this.levelIndex]?.campaignLevel ?? 0) >= 7) {
      this.launchWithAngle(this.launchAngle ?? 0);
      return;
    }
    this.launchWithAngle((this.random() - 0.5) * 0.72);
  }

  setLaunchAngle(angle) {
    if (!['ready', 'planning'].includes(this.status) || !Number.isFinite(angle)) return;
    this.launchAngle = Math.max(-1.05, Math.min(1.05, angle));
    this.emitSnapshot();
  }

  isHardPowerUnlocked(power) {
    const level = this.levels[this.levelIndex];
    if (!level) return false;
    if (level.hardcore) return true;
    const campaignLevel = level.campaignLevel ?? 0;
    return power === 'entanglement' ? campaignLevel >= 7
      : power === 'wormholes' ? campaignLevel >= 8
        : power === 'atomic-bomb' ? campaignLevel >= 9 : false;
  }

  getAvailableEntanglementResistances() {
    if (!this.isHardPowerUnlocked('entanglement')) return [];
    const counts = new Map();
    for (const block of this.blocks) {
      if (block.indestructible || block.special || block.blockType !== 'common') continue;
      counts.set(block.resistanceOriginal, (counts.get(block.resistanceOriginal) ?? 0) + 1);
    }
    return [...counts].filter(([, count]) => count >= 2).map(([resistance]) => resistance).sort((a, b) => a - b);
  }

  beginEntanglementSelection() {
    if (!this.isHardPowerUnlocked('entanglement') || this.hardPowerState.entanglementUsed || !['ready', 'playing'].includes(this.status)) return false;
    const options = this.getAvailableEntanglementResistances();
    if (!options.length) return false;
    this.pausedFromStatus = this.status;
    this.status = 'planning';
    this.planningKind = 'entanglement';
    this.planningRemaining = 30;
    this.entanglementSelectionResistance = options[0];
    this.entanglementPreviewResistance = options[0];
    this.entanglementSelectedIds = new Set(this.entanglementCandidates(options[0]).map((block) => block.id));
    this.emitSnapshot();
    return true;
  }

  selectEntanglementResistance(resistance) {
    if (this.status !== 'planning' || this.planningKind !== 'entanglement' || !this.getAvailableEntanglementResistances().includes(resistance)) return false;
    this.entanglementSelectionResistance = resistance;
    this.entanglementPreviewResistance = resistance;
    this.entanglementSelectedIds = new Set(this.entanglementCandidates(resistance).map((block) => block.id));
    this.emitSnapshot();
    return true;
  }

  entanglementCandidates(resistance = this.entanglementSelectionResistance) {
    return this.blocks.filter((block) => !block.indestructible && !block.special && block.blockType === 'common' && block.resistanceOriginal === resistance);
  }

  toggleEntanglementBlock(id) {
    if (this.status !== 'planning' || this.planningKind !== 'entanglement' || !this.entanglementCandidates().some((block) => block.id === id)) return false;
    if (this.entanglementSelectedIds.has(id)) this.entanglementSelectedIds.delete(id);
    else this.entanglementSelectedIds.add(id);
    this.emitSnapshot();
    return true;
  }

  entanglementMembers(block) {
    return block?.entanglementGroupId ? this.blocks.filter((candidate) => candidate.entanglementGroupId === block.entanglementGroupId) : [];
  }

  pulseEntanglement(members) {
    // One timestamped effect per event: every member uses exactly the same phase.
    const groupId = members[0]?.entanglementGroupId;
    const pulse = { kind: 'entanglement', groupId, elapsed: 0, duration: 0.55, x: 0, y: 0,
      members: members.map((block) => ({ id: block.id, x: block.x, y: block.y, width: block.width, height: block.height })) };
    const active = this.effects.find((effect) => effect.kind === 'entanglement' && effect.groupId === groupId);
    if (active) Object.assign(active, pulse);
    else this.effects.push(pulse);
  }

  applyImpactDamage(block, strength) {
    if (!this.blocks.includes(block) || block.indestructible) return;
    const members = this.entanglementMembers(block);
    const targets = members.length >= 2 ? members : [block];
    const damage = strength * (members.length >= 2 ? ENTANGLEMENT_BALANCE.damageAmplification : 1) / targets.length;
    if (members.length >= 2) this.pulseEntanglement(targets);
    // Snapshot count and damage before removing any target, independent of iteration order.
    for (const target of targets) {
      target.hp = Math.max(0, target.hp - damage);
      if (target.hp < 1e-9) this.destroyBlock(target);
    }
    if (targets.some((target) => this.blocks.includes(target))) this.onEvent({ type: 'sound', tone: 'hit' });
  }

  blockAtPoint(x, y) {
    if (!this.cell) return null;
    const column = Math.floor((x - this.cell.left) / this.cell.width);
    const row = Math.round((y - this.cell.top) / this.cell.height - 0.5);
    return this.blocks.find((block) => block.row === row && block.column === column) ?? null;
  }

  previewAtomicBomb(x, y) {
    const target = this.blockAtPoint(x, y);
    this.atomicPreviewBlockId = target?.id ?? null;
    return this.entanglementMembers(target).length;
  }

  confirmPlan() {
    if (this.status !== 'planning') return;
    if (this.planningKind === 'entanglement') {
      const resumeStatus = this.pausedFromStatus ?? 'playing';
      const committed = this.activateEntanglement(this.entanglementSelectionResistance);
      if (!committed && this.planningRemaining > 0) return;
      this.entanglementPreviewResistance = null;
      this.planningKind = null;
      this.planningRemaining = 0;
      this.pausedFromStatus = null;
      if (resumeStatus === 'ready') this.launchWithAngle(this.launchAngle ?? 0);
      else { this.status = 'playing'; this.emitSnapshot(); }
      if (!committed) this.hardPowerState.entanglementUsed = false;
      return;
    }
    this.planningKind = null;
    this.launchWithAngle(this.launchAngle ?? 0);
  }

  activateEntanglement(resistance = this.entanglementSelectionResistance) {
    if (!this.isHardPowerUnlocked('entanglement') || this.hardPowerState.entanglementUsed || !this.getAvailableEntanglementResistances().includes(resistance)) return false;
    const targets = this.entanglementCandidates(resistance).filter((block) => this.planningKind !== 'entanglement' || this.entanglementSelectedIds.has(block.id));
    if (targets.length < 2) return false;
    const groupId = `${this.levels[this.levelIndex].id}-entanglement-${this.entanglementGroupCounter++}`;
    const symbols = ['∞', 'Ψ', '↔'];
    targets.forEach((block, index) => {
      block.entanglementGroupId = groupId;
      block.entanglementSymbol = symbols[index % symbols.length];
    });
    this.pulseEntanglement(targets);
    this.hardPowerState.entanglementUsed = true;
    this.effects.push({ x: targets[0].x, y: targets[0].y, elapsed: 0, duration: 1, kind: 'interference', label: 'Blocos emaranhados' });
    this.onEvent({ type: 'quantum-power', power: 'entanglement', x: targets[0].x, y: targets[0].y, label: 'Blocos emaranhados' });
    this.emitSnapshot();
    return true;
  }

  placeWormhole(x, y) {
    if (!this.isHardPowerUnlocked('wormholes') || this.hardPowerState.wormholeCooldownCycles > 0 || !this.cell) return false;
    const column = Math.max(0, Math.min(this.cell.columns - 1, Math.floor((x - this.cell.left) / this.cell.width)));
    const row = Math.max(0, Math.min(this.grid.length - 1, Math.round((y - this.cell.top) / this.cell.height - 0.5)));
    const portals = this.hardPowerState.wormholes;
    if (portals.length >= 2) portals.length = 0;
    portals.push({ row, column });
    const complete = portals.length === 2;
    if (complete) this.effects.push({ x, y, elapsed: 0, duration: 1, kind: 'interference', label: 'Buraco de minhoca ativo' });
    this.emitSnapshot();
    return complete;
  }

  activateAtomicBomb(x, y) {
    if (!this.isHardPowerUnlocked('atomic-bomb') || this.hardPowerState.atomicUses >= 2 || this.hardPowerState.atomicCooldownCycles > 0 || !this.cell) return false;
    const center = this.blockAtPoint(x, y);
    if (!center) return false;
    const { row, column } = center;
    const field = [...this.blocks];
    const members = this.entanglementMembers(center);
    const comboIds = new Set(members.length >= 2 ? members.map((block) => block.id) : []);
    if (comboIds.size) {
      this.pulseEntanglement(members);
      for (const block of members) this.destroyBlock(block);
    }
    for (const block of field) {
      if (comboIds.has(block.id) || !this.blocks.includes(block)) continue;
      const dx = Math.abs(block.column - column), dy = Math.abs(block.row - row);
      if (dx + dy === 0 || (block.indestructible && dx + dy === 1)) {
        this.destroyBlock(block, { allowBarrier: true });
      } else if (!block.indestructible) {
        const fraction = dx + dy === 1 ? 0.5 : dx === 1 && dy === 1 ? 0.25 : 0.1;
        // Area damage never shares or triggers the central entanglement combo.
        block.hp = Math.max(0, block.hp - block.hp * fraction);
        if (block.hp < 1e-9) this.destroyBlock(block);
      }
    }
    this.atomicPreviewBlockId = null;
    this.hardPowerState.atomicUses += 1;
    this.hardPowerState.atomicCooldownCycles = 10;
    this.effects.push({ x: center.x, y: center.y, elapsed: 0, duration: 1.1, kind: 'radiation', label: 'BOMBA ATÔMICA' });
    this.onEvent({ type: 'quantum-power', power: 'atomic-bomb', x: center.x, y: center.y, label: 'Bomba atômica' });
    this.emitSnapshot();
    return true;
  }

  beginAtomicSlowdown(duration = 2) {
    this.atomicSlowdownDuration = Math.max(0.001, duration);
    this.atomicSlowdownElapsed = 0;
    this.atomicSlowdownRemaining = this.atomicSlowdownDuration;
    const previousFactor = this.speedFactor;
    this.speedFactor = this.atomicSlowdownRemaining > 0 ? 0.48 : 1;
    const scale = this.speedFactor / Math.max(0.01, previousFactor);
    for (const particle of this.particles) {
      if (!particle.attached) { particle.vx *= scale; particle.vy *= scale; }
    }
  }

  resolveWormhole(particle) {
    const portals = this.hardPowerState.wormholes;
    if (portals.length !== 2 || this.hardPowerState.wormholeCooldownCycles > 0 || !this.cell) return;
    for (let index = 0; index < 2; index += 1) {
      const source = portals[index];
      const target = portals[1 - index];
      const x = this.cell.left + (source.column + 0.5) * this.cell.width;
      const y = this.cell.top + (source.row + 0.5) * this.cell.height;
      if (Math.hypot(particle.x - x, particle.y - y) > Math.min(this.cell.width, this.cell.height) * 0.38) continue;
      particle.x = this.cell.left + (target.column + 0.5) * this.cell.width;
      particle.y = this.cell.top + (target.row + 0.5) * this.cell.height;
      particle.barrierContacts?.clear();
      this.hardPowerState.wormholeCooldownCycles = 30;
      this.effects.push({ x: particle.x, y: particle.y, elapsed: 0, duration: 0.65, kind: 'interference', label: 'Salto espacial' });
      this.onEvent({ type: 'quantum-power', power: 'wormhole', x: particle.x, y: particle.y, label: 'Buraco de minhoca' });
      return;
    }
  }

  launchWithAngle(initialAngle) {
    this.status = 'playing';
    this.planningRemaining = 0;
    const particle = this.particles.find((item) => item.attached);
    if (!particle) return;
    particle.attached = false;
    const speed = this.ballSpeed();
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
    if (this.hardcoreStarted && this.hardcoreWave > 0 && ['ready', 'planning', 'playing', 'paused'].includes(this.status) && Number.isFinite(deltaMs) && deltaMs > 0) {
      this.hardcoreElapsedSeconds += deltaMs / 1000;
    }
    if (this.status === 'planning') {
      const elapsed = Number.isFinite(deltaMs) ? Math.max(0, deltaMs) : 0;
      this.planningRemaining = Math.max(0, (this.planningRemaining ?? 30) - elapsed / 1000);
      this.metricsTimer += elapsed;
      if (this.planningRemaining <= 0) this.confirmPlan();
      else if (this.metricsTimer >= 100) { this.metricsTimer = 0; this.emitSnapshot(); }
      return;
    }
    if (this.status !== 'playing') return;
    const elapsed = Math.min(deltaMs, 50);
    if (this.cascade) {
      this.updateSpecialProjectiles(elapsed / 1000, true);
      this.cascade.elapsed += elapsed / 1000;
      if (this.cascade.cleared || this.cascade.elapsed >= NEUTRINO_CASCADE_LIMITS.maxSeconds) {
        this.neutrinos.length = 0;
        this.endNeutrinoCascade();
      } else if (this.neutrinos.length === 0) this.endNeutrinoCascade();
      this.updateEffects(elapsed / 1000);
      this.metricsTimer += elapsed;
      if (this.metricsTimer >= 100) { this.metricsTimer = 0; this.emitSnapshot(); }
      return;
    }
    if (this.recoveryRemaining > 0) this.updateRecovery(elapsed / 1000);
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
      if (this.status !== 'playing' || this.cascade) { this.accumulator = 0; break; }
    }
    this.metricsTimer += Math.min(deltaMs, 50);
    if (this.metricsTimer >= 100) {
      this.metricsTimer = 0;
      this.emitSnapshot();
    }
  }

  step(dt) {
    this.simulationTime += dt;
    if (this.atomicSlowdownRemaining > 0) {
      this.atomicSlowdownElapsed = Math.min(this.atomicSlowdownDuration, this.atomicSlowdownElapsed + dt);
      this.atomicSlowdownRemaining = Math.max(0, this.atomicSlowdownDuration - this.atomicSlowdownElapsed);
      const previousFactor = this.speedFactor;
      const progress = this.atomicSlowdownElapsed / this.atomicSlowdownDuration;
      this.speedFactor = 0.48 + 0.52 * progress;
      const scale = this.speedFactor / Math.max(0.01, previousFactor);
      for (const particle of this.particles) {
        if (!particle.attached) { particle.vx *= scale; particle.vy *= scale; }
      }
      if (this.atomicSlowdownRemaining === 0) this.speedFactor = 1;
    }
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
      const previousY = particle.y;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.entangled) particle.entangledAge = (particle.entangledAge ?? 0) + dt;
      if (particle.lifeRemaining != null && (particle.lifeRemaining -= dt) <= 0) { this.releaseParticleAt(i); continue; }
      if (this.resolveSlitGate(particle, previousY, i)) continue;
      this.resolveWalls(particle);
      if (this.status !== 'playing') return;
      this.resolveWormhole(particle);
      this.resolvePaddle(particle);
      this.refreshPrismContacts(particle);
      this.refreshBarrierContacts(particle);
      this.resolveNearbyBlocks(particle);
      if (this.cascade || this.status !== 'playing') return;
      if (particle.y - particle.radius > this.paddle.y + this.paddle.height / 2) this.releaseParticleAt(i);
    }

    this.recombineEntangledPairs();

    this.updateSpecialProjectiles(dt);
    if (this.status !== 'playing') return;
    this.updatePowerups(dt);
    if (this.status !== 'playing') return;
    this.updateEffects(dt);
    const clockCycles = this.clock.advance(dt);
    if (clockCycles > 0) {
      this.hardPowerState.atomicCooldownCycles = Math.max(0, this.hardPowerState.atomicCooldownCycles - clockCycles);
      this.hardPowerState.wormholeCooldownCycles = Math.max(0, this.hardPowerState.wormholeCooldownCycles - clockCycles);
    }
    this.updateMovingStones(dt, clockCycles);
    if (this.recoveryRemaining <= 0) this.updateLastBlockTimer(dt);
    if (this.particles.length === 0 && this.status === 'playing' && !this.photons.length && !this.neutrinos.length && !this.cascade) this.loseParticleSet();
  }

  resolveSlitGate(particle, previousY, particleIndex) {
    if (!this.slitGates.length || !this.cell) return false;
    for (let gateIndex = 0; gateIndex < this.slitGates.length; gateIndex += 1) {
      const gate = this.slitGates[gateIndex];
      const gateY = this.cell.top + this.slitGateRows[gateIndex] * this.cell.height;
      const crossed = (previousY > gateY && particle.y <= gateY) || (previousY < gateY && particle.y >= gateY);
      if (!crossed) continue;
      const movingUp = particle.y < previousY;
      const isInBarrier = (gate.segments ?? [[0, this.cell.columns - 1]]).some(([first, last]) => {
        const left = this.cell.left + first * this.cell.width;
        const right = this.cell.left + (last + 1) * this.cell.width;
        return particle.x >= left && particle.x <= right;
      });
      if (!isInBarrier) continue;
      const opening = (gate.openings ?? []).some((column) => {
        const center = this.cell.left + (column + 0.5) * this.cell.width;
        return Math.abs(particle.x - center) + particle.radius <= this.cell.width * 0.28;
      });
      if (!opening) {
        particle.y = gateY + (movingUp ? particle.radius + 1 : -particle.radius - 1);
        particle.vy = movingUp ? Math.abs(particle.vy) : -Math.abs(particle.vy);
        this.noteCollision();
        this.noteTrajectorySurface(particle, `slit:${gateIndex}`);
        this.onEvent({ type: 'sound', tone: 'hit' });
        return true;
      }
      if (particle.diffractionUsed) return false;
      const count = Math.max(3, Math.min(7, gate.splitCount ?? 5));
      const angle = Math.atan2(particle.vy, particle.vx);
      const speed = Math.hypot(particle.vx, particle.vy) || this.ballSpeed();
      const source = { x: particle.x, y: particle.y, radius: particle.radius, damage: particle.damage ?? 1, visitedPrisms: particle.visitedPrisms };
      this.releaseParticleAt(particleIndex);
      const spread = gate.mode === 'double' ? 0.56 : 0.44;
      for (let index = 0; index < count && this.particles.length < this.maxParticles; index += 1) {
        const offset = (index / (count - 1) - 0.5) * spread;
        const heading = angle + offset;
        const mini = this.acquireParticle();
        Object.assign(mini, {
          id: this.nextParticleId++, x: source.x, y: source.y,
          vx: Math.cos(heading) * speed, vy: Math.sin(heading) * speed,
          radius: source.radius * 0.72, attached: false, damage: source.damage / count,
          pairId: null, entangled: false, diffractionUsed: true,
          // Keep one reduced-force particle playable when the temporary fan expires.
          lifeRemaining: index === Math.floor(count / 2) ? null : 7.5,
          visitedPrisms: new Set(source.visitedPrisms ?? []), barrierContacts: new Set(), trajectoryState: null,
        });
        this.particles.push(mini);
      }
      const label = gate.mode === 'double' ? 'Dupla fenda · difração' : 'Difração quântica';
      this.effects.push({ x: source.x, y: gateY, elapsed: 0, duration: 0.9, kind: 'diffraction', label });
      this.onEvent({ type: 'sound', tone: 'diffraction' });
      this.noteCollision();
      return true;
    }
    return false;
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
      this.noteTrajectorySurface(particle, 'wall:left');
      collided = true;
    } else if (particle.x + particle.radius > right) {
      particle.x = right - particle.radius;
      particle.vx = -Math.abs(particle.vx);
      this.noteCollision();
      this.noteTrajectorySurface(particle, 'wall:right');
      collided = true;
    }
    if (particle.y - particle.radius < top) {
      particle.y = top + particle.radius;
      particle.vy = Math.abs(particle.vy);
      this.noteCollision();
      this.noteTrajectorySurface(particle, 'wall:top');
      collided = true;
    }
    if (collided) this.onEvent({ type: 'sound', tone: 'hit' });
  }

  pinnedWallNormal(particle) {
    if (particle.x - particle.radius <= 13) return { nx: 1, ny: 0 };
    if (particle.x + particle.radius >= this.width - 13) return { nx: -1, ny: 0 };
    if (particle.y - particle.radius <= 49) return { nx: 0, ny: 1 };
    return null;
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
    this.emitTutorialEvent('paddle', 'CONTROLES', 'Deslize para mover a plataforma.');
  }

  resolveNearbyBlocks(particle) {
    const { width, height, left, top, columns } = this.cell;
    const centerColumn = Math.round((particle.x - left - width / 2) / width);
    const centerRow = Math.round((particle.y - top - height / 2) / height);
    const nearbyBlocks = [];
    for (let row = centerRow - 1; row <= centerRow + 1; row += 1) {
      if (row < 0 || row >= this.grid.length) continue;
      for (let column = centerColumn - 1; column <= centerColumn + 1; column += 1) {
        if (column < 0 || column >= columns) continue;
        const block = this.grid[row][column];
        if (block) nearbyBlocks.push(block);
      }
    }
    nearbyBlocks.sort((a, b) => Number(b.special === 'prism') - Number(a.special === 'prism'));
    for (const block of nearbyBlocks) {
        const contact = block.special === 'prism'
          ? circleTriangleContact(particle.x, particle.y, particle.radius, block, particle.vx, particle.vy)
          : circleRectContact(particle.x, particle.y, particle.radius, block, particle.vx, particle.vy);
        if (!contact) continue;
        this.noteTrajectorySurface(particle, `${block.special === 'prism' ? 'prism' : 'block'}:${block.id}`);
        if (block.special === 'prism' && !particle.entangled && this.particles.length < this.maxParticles && this.canActivatePrism(particle, block)) {
          this.splitAtPrism(particle, block, contact);
          return;
        } else if (block.special === 'prism') {
          this.reflectTriangleParticle(particle, block, contact);
          this.noteCollision();
          return;
        } else if (block.indestructible && block.special !== 'prism') {
          const contacts = particle.barrierContacts ?? (particle.barrierContacts = new Set());
          const newContact = !contacts.has(block.id);
          contacts.add(block.id);
          let forceTunnel = false;
          if (newContact && block.tunnelable) {
            block.tunnelHitCount = (block.tunnelHitCount ?? 0) + 1;
            forceTunnel = block.tunnelHitCount >= 10;
            if (forceTunnel) {
              block.tunnelHitCount = 0;
              this.stats.tunnelAttempts += 1;
            }
          }
          const activeBallCount = newContact ? this.particles.length : 2;
          const outcome = resolveBarrierImpact(particle, block, contact, activeBallCount, () => {
            this.stats.tunnelAttempts += 1;
            if (this.debugRoll !== null) return this.debugRoll;
            return Math.floor(this.random() * 20) + 1;
          }, forceTunnel);
          if (outcome.kind === 'reflected' && block.tunnelable && this.isPinnedBetweenWallAndStone(particle, block)) {
            this.stats.tunnelAttempts += 1;
            const escape = resolveBarrierImpact(particle, block, contact, 2, () => 0, true);
            if (escape.kind === 'tunneled') {
              // Continue into the field instead of immediately returning to the same gap.
              if (contact.nx) particle.vx = -contact.nx * Math.abs(particle.vx);
              if (contact.ny) particle.vy = -contact.ny * Math.abs(particle.vy);
              block.tunnelHitCount = 0;
              contacts.delete(block.id);
              this.stats.tunnelSuccesses += 1;
              this.effects.push({ x: block.x, y: block.y, elapsed: 0, duration: 2 });
              this.onEvent({ type: 'quantum-tunneling', x: block.x, y: block.y, barrierId: block.barrierId });
            }
          }
          if (outcome.kind === 'tunneled') {
            // Any successful tunnel starts a fresh ten-impact count on this same stone.
            block.tunnelHitCount = 0;
            contacts.delete(block.id);
            this.stats.tunnelSuccesses += 1;
            const effect = { x: block.x, y: block.y, elapsed: 0, duration: 2 };
            this.effects.push(effect);
            this.onEvent({ type: 'quantum-tunneling', x: block.x, y: block.y, barrierId: block.barrierId });
          }
        } else {
          this.emitTutorialEvent('collision', 'BLOCOS', 'Cada impacto reduz a resistência.');
          const dot = particle.vx * contact.nx + particle.vy * contact.ny;
          if (dot < 0) {
            particle.vx -= 2 * dot * contact.nx;
            particle.vy -= 2 * dot * contact.ny;
          }
          const distance = (Math.abs(contact.nx) ? block.width / 2 : block.height / 2) + particle.radius + 1;
          particle.x = block.x + contact.nx * distance;
          particle.y = block.y + contact.ny * distance;
          this.applyImpactDamage(block, particle.damage ?? 1);
        }
        this.noteCollision();
        this.normalizeParticle(particle);
        return;
    }
  }

  isPinnedBetweenWallAndStone(particle, block) {
    const wall = this.pinnedWallNormal(particle);
    if (!wall) return false;
    const normalDistance = Math.abs((particle.x - block.x) * wall.nx + (particle.y - block.y) * wall.ny);
    const tangentDistance = Math.abs((particle.x - block.x) * wall.ny - (particle.y - block.y) * wall.nx);
    const stoneExtent = Math.abs(wall.nx) > 0 ? block.width / 2 : block.height / 2;
    const tangentExtent = Math.abs(wall.nx) > 0 ? block.height / 2 : block.width / 2;
    return normalDistance <= stoneExtent + particle.radius + 1 && tangentDistance <= tangentExtent + particle.radius;
  }

  splitAtPrism(particle, prism, contact) {
    const index = this.particles.indexOf(particle);
    if (index < 0) return;
    const pairId = this.nextPairId++;
    const speed = Math.hypot(particle.vx, particle.vy) || this.ballSpeed();
    const baseAngle = Math.atan2(particle.vy, particle.vx);
    this.markPrismContact(particle, prism);
    const separation = contact.overlap + 1;
    const source = { x: particle.x + contact.nx * separation, y: particle.y + contact.ny * separation, radius: particle.radius, damage: particle.damage ?? 1, diffractionUsed: particle.diffractionUsed ?? false, lifeRemaining: particle.lifeRemaining ?? null, prismContacts: new Map(particle.prismContacts ?? []) };
    this.releaseParticleAt(index);
    for (const offset of [-0.32, 0.32]) {
      const angle = baseAngle + offset;
      const half = this.acquireParticle();
      Object.assign(half, {
        id: this.nextParticleId++, x: source.x, y: source.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        radius: source.radius, attached: false, damage: source.damage * 0.5, pairId, entangled: true,
        entangledAge: 0,
        diffractionUsed: source.diffractionUsed, lifeRemaining: source.lifeRemaining, visitedPrisms: new Set(), prismContacts: new Map(source.prismContacts), barrierContacts: new Set(), trajectoryState: null,
      });
      this.particles.push(half);
    }
    this.effects.push({ x: source.x, y: source.y, elapsed: 0, duration: 0.75, kind: 'prism', label: 'Divisão quântica' });
    this.onEvent({ type: 'sound', tone: 'prism-split' });
    this.noteCollision();
  }

  reflectTriangleParticle(particle, prism, contact) {
    const dot = particle.vx * contact.nx + particle.vy * contact.ny;
    if (dot < 0) { particle.vx -= 2 * dot * contact.nx; particle.vy -= 2 * dot * contact.ny; }
    particle.x += contact.nx * (contact.overlap + 1);
    particle.y += contact.ny * (contact.overlap + 1);
    this.normalizeParticle(particle);
    this.onEvent({ type: 'sound', tone: 'hit' });
  }

  canActivatePrism(particle, prism) {
    const contacts = particle.prismContacts ?? (particle.prismContacts = new Map());
    return !contacts.has(prism.id);
  }

  markPrismContact(particle, prism) {
    const contacts = particle.prismContacts ?? (particle.prismContacts = new Map());
    contacts.set(prism.id, this.simulationTime);
  }

  refreshPrismContacts(particle) {
    if (!particle.prismContacts) return;
    for (const prismId of particle.prismContacts.keys()) {
      const prism = this.blocks.find((block) => block.id === prismId);
      if (!prism || !circleTriangleContact(particle.x, particle.y, particle.radius, prism, particle.vx, particle.vy)) particle.prismContacts.delete(prismId);
    }
  }

  refreshBarrierContacts(particle) {
    if (!particle.barrierContacts?.size) return;
    for (const barrierId of particle.barrierContacts) {
      const barrier = this.blocks.find((block) => block.id === barrierId);
      if (!barrier || !circleRectContact(particle.x, particle.y, particle.radius, barrier, particle.vx, particle.vy)) {
        particle.barrierContacts.delete(barrierId);
      }
    }
  }

  noteTrajectorySurface(particle, surface) {
    let state = particle.trajectoryState;
    if (!state || state.progress !== this.destroyedTargets || this.simulationTime - state.lastTime > 3) {
      state = particle.trajectoryState = { last: null, recent: [], patterns: new Map(), progress: this.destroyedTargets, lastTime: this.simulationTime };
    }
    state.lastTime = this.simulationTime;
    if (state.last === surface) return;
    state.last = surface;
    state.recent.push(surface);
    if (state.recent.length > 8) state.recent.shift();
    if (state.recent.length < 5 || new Set(state.recent.slice(-5)).size < 2) return;

    const key = state.recent.slice(-5).join('>');
    const prior = state.patterns.get(key);
    const record = prior && this.simulationTime - prior.lastTime <= 2.5 ? prior : { count: 0 };
    record.count += 1;
    record.lastTime = this.simulationTime;
    state.patterns.set(key, record);
    if (record.count >= 3) {
      const speed = Math.hypot(particle.vx, particle.vy) || this.ballSpeed();
      // Break persistent wall/barrier corridors decisively while preserving speed.
      const horizontalSign = Math.abs(particle.x - this.width / 2) < 1
        ? (particle.id % 2 ? 1 : -1)
        : Math.sign(this.width / 2 - particle.x);
      const verticalSign = particle.y < this.height * 0.3 ? 1 : -1;
      const verticalSpeed = speed * 0.55;
      const horizontalSpeed = Math.sqrt(Math.max(0, speed * speed - verticalSpeed * verticalSpeed));
      particle.vx = horizontalSign * horizontalSpeed;
      particle.vy = verticalSign * verticalSpeed;
      state.recent.length = 0;
      state.patterns.clear();
    }
  }

  emitTutorialEvent(key, label, text) {
    if (!this.levels[this.levelIndex]?.tutorial || this.tutorialEventsShown.has(key)) return;
    this.tutorialEventsShown.add(key);
    this.onEvent({ type: 'tutorial-event', key, label, text });
  }

  recombineEntangledPairs() {
    const pairs = new Map();
    for (const particle of this.particles) {
      if (!particle.entangled || particle.pairId == null) continue;
      const pair = pairs.get(particle.pairId) ?? [];
      pair.push(particle);
      pairs.set(particle.pairId, pair);
    }
    for (const pair of pairs.values()) {
      if (pair.length !== 2) continue;
      const [first, second] = pair;
      if (Math.min(first.entangledAge ?? 0, second.entangledAge ?? 0) < 0.15) continue;
      if (Math.hypot(first.x - second.x, first.y - second.y) > first.radius * 2 + second.radius * 2) continue;
      const survivor = first.id < second.id ? first : second;
      const removed = survivor === first ? second : first;
      survivor.x = (first.x + second.x) / 2;
      survivor.y = (first.y + second.y) / 2;
      survivor.vx = first.vx + second.vx;
      survivor.vy = first.vy + second.vy;
      if (Math.hypot(survivor.vx, survivor.vy) < 1) { survivor.vx = first.vx; survivor.vy = first.vy; }
      survivor.damage = Math.min(1, (first.damage ?? 0.5) + (second.damage ?? 0.5));
      survivor.pairId = null;
      survivor.entangled = false;
      survivor.entangledAge = 0;
      survivor.visitedPrisms = new Set([...(first.visitedPrisms ?? []), ...(second.visitedPrisms ?? [])]);
      this.normalizeParticle(survivor);
      const index = this.particles.indexOf(removed);
      if (index >= 0) { removed.pairId = null; removed.entangled = false; this.releaseParticleAt(index); }
      this.effects.push({ x: survivor.x, y: survivor.y, elapsed: 0, duration: 0.95, kind: 'interference', label: 'Interferência construtiva' });
      this.onEvent({ type: 'sound', tone: 'interference' });
      this.onEvent({ type: 'quantum-power', power: 'interference', x: survivor.x, y: survivor.y, label: 'Interferência construtiva' });
    }
  }

  destroyBlock(block, { allowBarrier = false } = {}) {
    if (block.indestructible && !allowBarrier) return;
    if (!this.blocks.includes(block)) return;
    if (block.row >= 0 && this.grid[block.row]) this.grid[block.row][block.column] = null;
    block.destroyed = true;
    const index = this.blocks.indexOf(block);
    if (index >= 0) this.blocks.splice(index, 1);
    const survivors = this.entanglementMembers(block);
    if (survivors.length === 1) {
      delete survivors[0].entanglementGroupId;
      delete survivors[0].entanglementGroupSize;
      delete survivors[0].entanglementSymbol;
    }
    const points = block.scoreValue ?? (block.indestructible ? 0 : 10 * block.maxHp);
    this.score += points;
    this.levelScore += points;
    if (!block.indestructible) this.destroyedTargets += 1;
    if (!block.indestructible) for (const particle of this.particles) particle.trajectoryState = null;
    if (block.cafeLabel || block.wordLabel) { this.effects.push({ x: block.x, y: block.y, elapsed: 0, duration: 1.05, kind: 'tutorial-letter', label: block.cafeLabel ?? block.wordLabel }); this.onEvent({ type: 'sound', tone: 'tutorial-letter' }); }
    for (const [milestone, fraction] of [[40, 0.4], [75, 0.75]]) {
      if (!this.lifeMilestones.has(milestone) && this.initialTargetCount > 0 && this.destroyedTargets / this.initialTargetCount >= fraction) {
        this.lifeMilestones.add(milestone);
        if (this.lives < MAX_LIVES && this.extraLivesGranted < GAMEPLAY_LIMITS.extraLivesGrantedPerAttempt) { this.lives += 1; this.extraLivesGranted += 1; this.effects.push({ x: block.x, y: block.y, elapsed: 0, duration: 1.2, kind: 'life', label: '+1 Vida' }); this.onEvent({ type: 'sound', tone: 'life' }); this.emitTutorialEvent('life', 'VIDA EXTRA', 'Você ganhou outra chance.'); }
      }
    }
    this.onEvent({ type: 'sound', tone: 'break' });
    if (block.special === 'radiation') this.emitRadiation(block.x, block.y);
    if (block.special === 'neutrino' && !this.cascade) this.fireLethalNeutrino(block.x, block.y, block);
    const levelRows = this.levels[this.levelIndex]?.layout?.length ?? 1;
    const heartEligible = block.row >= 0 && block.row < Math.max(1, Math.ceil(levelRows * GAMEPLAY_LIMITS.heartEligibleRowsFraction));
    if (block.powerupDrop) {
      if (block.powerupDrop !== 'extra-life' || heartEligible) this.spawnPowerup(block.x, block.y, block.powerupDrop, heartEligible);
    } else if (this.random() < 0.14) this.spawnPowerup(block.x, block.y, null, heartEligible);
    const remaining = this.blocks.filter((item) => !item.indestructible).length;
    if (remaining === 1) this.maybeStartLastBlockTimer();
    if (remaining === 0) {
      if (this.cascade) { this.cascade.cleared = true; this.neutrinos.length = 0; }
      else this.finishLevel();
    }
  }

  emitRadiation(x, y) {
    this.onEvent({ type: 'sound', tone: 'radiation' });
    this.onEvent({ type: 'quantum-power', power: 'radiation', x, y, label: 'BOMBA DE RADIAÇÃO!' });
    this.cinematic = null;
    this.effects.push({ x, y, elapsed: 0, duration: 0.85, kind: 'radiation', label: 'BOMBA DE RADIAÇÃO!' });
    for (let i = 0; i < 4; i += 1) {
      const angle = i * Math.PI / 2 + Math.PI / 4;
      this.photons.push({ x, y, vx: Math.cos(angle) * 390, vy: Math.sin(angle) * 390, radius: 5, life: 1.7 });
    }
  }

  fireLethalNeutrino(x, y, sourceBlock) {
    this.onEvent({ type: 'sound', tone: 'neutrino' });
    this.onEvent({ type: 'quantum-power', power: 'neutrino', x, y, label: 'NEUTRINO LETAL!' });
    this.onEvent({ type: 'cinematic', active: true });
    this.nextCascadeId = (this.nextCascadeId ?? 0) + 1;
    this.cascade = { id: `${sourceBlock?.id ?? 'neutrino'}-${this.nextCascadeId}`, elapsed: 0, generated: 0, targeted: new Set(), cleared: false };
    this.effects.push({ x, y, elapsed: 0, duration: 1.4, kind: 'neutrino', label: 'NEUTRINO LETAL!' });
    this.launchCascadeNeutrinos(x, y, 0, true);
  }

  updateSpecialProjectiles(dt, neutrinosOnly = false) {
    if (!neutrinosOnly) for (let i = this.photons.length - 1; i >= 0; i -= 1) {
      const photon = this.photons[i];
      photon.x += photon.vx * dt; photon.y += photon.vy * dt; photon.life -= dt;
      const hit = this.blocks.find((block) => circleRectContact(photon.x, photon.y, photon.radius, block, photon.vx, photon.vy));
      if (hit) {
        if (!hit.indestructible && !hit.special) this.applyImpactDamage(hit, hit.hp);
        this.photons.splice(i, 1);
      } else if (photon.life <= 0 || photon.x < 12 || photon.x > this.width - 12 || photon.y < 48 || photon.y > this.height - 20) {
        this.photons.splice(i, 1);
      }
    }
    for (let i = this.neutrinos.length - 1; i >= 0; i -= 1) {
      const neutrino = this.neutrinos[i];
      const target = neutrino.target;
      if (!this.blocks.includes(target) || target.destroyed) { this.neutrinos.splice(i, 1); continue; }
      const dx = target.x - neutrino.x, dy = target.y - neutrino.y;
      const distance = Math.hypot(dx, dy);
      const travel = Math.min(distance, 520 * dt);
      const length = distance || 1;
      neutrino.x += (dx / length) * travel; neutrino.y += (dy / length) * travel; neutrino.life -= dt;
      if (distance <= 520 * dt + Math.max(target.width, target.height) * 0.45) {
        const probability = 0.5 * (0.5 ** neutrino.generation);
        const success = this.random() < probability;
        this.resolveNeutrinoTarget(neutrino, success);
        this.neutrinos.splice(i, 1);
      } else if (neutrino.life <= 0) this.neutrinos.splice(i, 1);
    }
  }

  launchCascadeNeutrinos(x, y, generation, prioritizeAdjacent = false) {
    const cascade = this.cascade;
    if (!cascade || generation > NEUTRINO_CASCADE_LIMITS.maxGeneration || cascade.generated >= NEUTRINO_CASCADE_LIMITS.maxProjectiles) return;
    const candidates = this.blocks.filter((block) => !cascade.targeted.has(block.id));
    const adjacent = prioritizeAdjacent ? candidates.filter((block) => Math.abs(block.x - x) <= this.cell.width * 1.1 && Math.abs(block.y - y) <= this.cell.height * 1.1) : [];
    const pool = adjacent.length ? adjacent : candidates;
    const targets = pool.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
      .slice(0, generation === 0 ? 1 : NEUTRINO_CASCADE_LIMITS.branchesPerSuccess);
    for (const target of targets) {
      if (cascade.generated >= NEUTRINO_CASCADE_LIMITS.maxProjectiles) break;
      cascade.targeted.add(target.id);
      const distance = Math.hypot(target.x - x, target.y - y) || 1;
      this.neutrinos.push({ x, y, target, generation, vx: ((target.x - x) / distance) * 520, vy: ((target.y - y) / distance) * 520, life: 2.2 });
      cascade.generated += 1;
    }
    if (generation > 0 && targets.length) this.onEvent({ type: 'sound', tone: 'neutrino-branch' });
  }

  resolveNeutrinoTarget(neutrino, success) {
    const target = neutrino.target;
    if (!this.blocks.includes(target)) return;
    this.onEvent({ type: 'sound', tone: success ? 'neutrino-success' : 'neutrino-fail' });
    const initial = neutrino.generation === 0;
    const label = success ? 'Parabéns! Neutrino letal!' : 'Não foi dessa vez!';
    this.effects.push({ x: target.x, y: target.y, elapsed: 0, duration: 1.2, kind: success ? 'neutrino-success' : 'neutrino-fail', label: initial ? label : '' });
    this.onEvent({ type: 'quantum-result', result: success ? 'success' : 'failure', x: target.x, y: target.y, label: initial ? label : '' });
    if (!success) return;
    const x = target.x, y = target.y;
    this.destroyBlock(target, { allowBarrier: true });
    if (this.cascade && !this.cascade.cleared && neutrino.generation < NEUTRINO_CASCADE_LIMITS.maxGeneration) {
      this.launchCascadeNeutrinos(x, y, neutrino.generation + 1);
    }
  }

  endNeutrinoCascade() {
    if (!this.cascade) return;
    const cleared = this.cascade.cleared;
    this.cascade = null;
    this.neutrinos.length = 0;
    this.onEvent({ type: 'cinematic', active: false });
    this.onEvent({ type: 'sound', tone: 'neutrino-end' });
    if (cleared) this.finishLevel();
    else {
      this.recoveryRemaining = NEUTRINO_CASCADE_LIMITS.recoverySeconds;
      this.recoveryElapsed = 0;
      this.speedFactor = NEUTRINO_CASCADE_LIMITS.recoveryStartSpeed;
      for (const particle of this.particles) if (!particle.attached) this.normalizeParticle(particle);
    }
    this.emitSnapshot();
  }

  updateRecovery(dt) {
    this.recoveryRemaining = Math.max(0, this.recoveryRemaining - dt);
    this.recoveryElapsed = NEUTRINO_CASCADE_LIMITS.recoverySeconds - this.recoveryRemaining;
    const progress = Math.min(1, this.recoveryElapsed / NEUTRINO_CASCADE_LIMITS.recoverySeconds);
    this.speedFactor = NEUTRINO_CASCADE_LIMITS.recoveryStartSpeed + (1 - NEUTRINO_CASCADE_LIMITS.recoveryStartSpeed) * progress;
    for (const particle of this.particles) if (!particle.attached) this.normalizeParticle(particle);
    if (this.recoveryRemaining === 0) this.speedFactor = 1;
  }

  maybeStartLastBlockTimer() {
    const level = this.levels[this.levelIndex];
    if (!level.lastBlockChallenge || this.lastBlockRemaining !== null) return;
    this.lastBlockRemaining = 60;
    this.onEvent({ type: 'challenge', label: 'Último bloco! Você tem 60 segundos!' });
  }

  updateLastBlockTimer(dt) {
    if (this.lastBlockRemaining === null) return;
    if (this.blocks.filter((item) => !item.indestructible).length === 0) { this.lastBlockRemaining = null; this.finishLevel(); return; }
    this.lastBlockRemaining = Math.max(0, this.lastBlockRemaining - dt);
    if (this.lastBlockRemaining <= 0) {
      this.endReason = 'timeout';
      this.status = 'lost';
      this.onEvent({ type: 'sound', tone: 'lose' });
      this.onEnd({ outcome: 'lost', levelIndex: this.levelIndex, score: this.score, lives: this.lives, reason: 'timeout' });
      this.emitSnapshot();
    }
  }

  configureMovingStones() {
    const config = this.levels[this.levelIndex]?.movingStones;
    if (!config || !this.cell) return;
    const criticalY = this.paddle.y - this.paddle.height / 2 - 14;
    const steps = Math.max(1, Math.ceil((criticalY - (this.cell.top + this.cell.height / 2)) / this.cell.height));
    const descentSeconds = config.stepSeconds ?? config.timeToCriticalSeconds / steps;
    const interval = Math.max(1, Math.round(descentSeconds / this.clock.intervalSeconds));
    this.stoneCyclesPerMove = interval;
    this.stoneSpawnEveryCycles = config.spawnIntervalSeconds
      ? Math.max(1, Math.ceil(config.spawnIntervalSeconds / this.clock.intervalSeconds))
      : 0;
  }

  updateMovingStones(dt, clockCycles = 0) {
    if (this.cascade || this.recoveryRemaining > 0) return;
    const criticalY = this.paddle.y - this.paddle.height / 2 - 14;
    for (const stone of this.blocks.filter((block) => block.moving && block.animationElapsed < block.animationDuration)) {
      stone.animationElapsed = Math.min(stone.animationDuration, stone.animationElapsed + dt);
      const progress = stone.animationDuration ? stone.animationElapsed / stone.animationDuration : 1;
      stone.y = stone.animationFromY + (stone.targetY - stone.animationFromY) * progress;
    }
    const spawn = this.levels[this.levelIndex]?.movingStones;
    if (!spawn || clockCycles <= 0) return;
    const activeStones = this.blocks.filter((block) => block.moving);
    const maxActiveStones = Math.min(spawn?.maxActive ?? 12, this.cell.columns);
    for (let cycle = 0; cycle < clockCycles; cycle += 1) {
      if (this.stoneSpawnEveryCycles && activeStones.length < maxActiveStones) {
        this.stoneSpawnCycleCount += 1;
        if (this.stoneSpawnCycleCount >= this.stoneSpawnEveryCycles) {
          this.stoneSpawnCycleCount = 0;
        const occupiedColumns = new Set(activeStones.map((block) => block.column));
        const freeColumns = Array.from({ length: this.cell.columns }, (_, column) => column)
          .filter((column) => !occupiedColumns.has(column) && !this.grid[0]?.[column]);
        if (freeColumns.length && this.movingStoneTemplate) {
          const zones = [0, 1, 2].map((zone) => ({
            zone,
            occupied: activeStones.filter((stone) => Math.floor(stone.column / Math.ceil(this.cell.columns / 3)) === zone).length,
          }));
          const leastOccupied = Math.min(...zones.map((item) => item.occupied));
          const preferredZones = zones.filter((item) => item.occupied === leastOccupied).map((item) => item.zone);
          const balancedColumns = freeColumns.filter((column) => preferredZones.includes(Math.floor(column / Math.ceil(this.cell.columns / 3))));
          const choices = (balancedColumns.length ? balancedColumns : freeColumns)
            .sort((a, b) => ((a - this.spawnColumnCursor + this.cell.columns) % this.cell.columns) - ((b - this.spawnColumnCursor + this.cell.columns) % this.cell.columns));
          const column = choices[Math.floor(this.random() * choices.length)];
          this.spawnColumnCursor = (column + 1) % this.cell.columns;
          const stone = { ...this.movingStoneTemplate, tunnelHitCount: 0, id: `falling-stone-${this.nextParticleId++}`, row: -1, column, x: this.cell.left + (column + 0.5) * this.cell.width, y: this.cell.top - this.cell.height, targetY: this.cell.top + this.cell.height / 2, animationFromY: this.cell.top - this.cell.height, animationElapsed: 0, animationDuration: 0.24, moving: true };
          this.blocks.push(stone);
          activeStones.push(stone);
        }
      }
      }
      if (this.levels[this.levelIndex]?.descendingNumberedBlocks === true) {
        for (const stone of this.blocks.filter((block) => block.moving)) {
          stone.descentCycleProgress = (stone.descentCycleProgress ?? 0) + 1;
          if (stone.descentCycleProgress < (stone.descentCyclesRequired ?? 1)) continue;
          if (this.moveDescendingBlock(stone, criticalY)) stone.descentCycleProgress = 0;
          if (this.status !== 'playing') return;
        }
        continue;
      }
      this.stoneMovementCycleCount += 1;
      if (this.stoneMovementCycleCount < this.stoneCyclesPerMove) continue;
      this.stoneMovementCycleCount = 0;
    for (const stone of this.blocks.filter((block) => block.moving)) {
      const nextRow = stone.row + 1;
      if (nextRow >= this.grid.length) { this.loseToMovingStone(); return; }
      const obstruction = this.grid[nextRow][stone.column];
      if (obstruction && obstruction !== stone) continue;
      if (stone.row >= 0) this.grid[stone.row][stone.column] = null;
      const fromY = stone.y;
      stone.row = nextRow;
      this.grid[nextRow][stone.column] = stone;
      stone.animationFromY = fromY;
      stone.animationElapsed = 0;
      stone.targetY = this.cell.top + (nextRow + 0.5) * this.cell.height;
      if (stone.targetY >= criticalY) { this.loseToMovingStone(); return; }
      this.effects.push({ x: stone.x, y: stone.targetY, elapsed: 0, duration: 0.35, kind: 'stone-warning', label: '↓' });
    }
    for (let index = 0; index < this.slitGateRows.length; index += 1) {
      if (!this.slitGates[index].movesWithStones) continue;
      this.slitGateRows[index] += 1;
      if (this.cell.top + this.slitGateRows[index] * this.cell.height >= criticalY) { this.loseToMovingStone(); return; }
    }
    }
  }

  moveDescendingBlock(stone, criticalY) {
    let nextRow = stone.row + 1;
    let nextColumn = stone.column;
    const portals = this.hardPowerState.wormholes;
    let transported = false;
    if (portals.length === 2 && this.hardPowerState.wormholeCooldownCycles === 0 && this.isHardPowerUnlocked('wormholes')) {
      const portalIndex = portals.findIndex((portal) => portal.row === nextRow && portal.column === nextColumn);
      if (portalIndex >= 0) {
        const exit = portals[1 - portalIndex];
        const free = [];
        for (let row = 0; row < this.grid.length; row += 1) {
          for (let column = 0; column < this.cell.columns; column += 1) {
            if (!this.grid[row][column] && this.cell.top + (row + 0.5) * this.cell.height < criticalY) free.push({ row, column });
          }
        }
        free.sort((a, b) => (Math.abs(a.row - exit.row) + Math.abs(a.column - exit.column)) - (Math.abs(b.row - exit.row) + Math.abs(b.column - exit.column)));
        if (!free.length) return false;
        nextRow = free[0].row;
        nextColumn = free[0].column;
        transported = true;
      }
    }
    if (nextRow >= this.grid.length) { this.loseToMovingStone(); return false; }
    const obstruction = this.grid[nextRow][nextColumn];
    if (obstruction && obstruction !== stone) return false;
    if (stone.row >= 0) this.grid[stone.row][stone.column] = null;
    const fromY = stone.y;
    stone.row = nextRow;
    stone.column = nextColumn;
    stone.x = this.cell.left + (nextColumn + 0.5) * this.cell.width;
    this.grid[nextRow][nextColumn] = stone;
    stone.animationFromY = fromY;
    stone.animationElapsed = 0;
    stone.targetY = this.cell.top + (nextRow + 0.5) * this.cell.height;
    if (transported) {
      stone.y = stone.targetY;
      stone.animationFromY = stone.targetY;
      this.hardPowerState.wormholeCooldownCycles = 30;
    }
    if (stone.targetY >= criticalY) { this.loseToMovingStone(); return false; }
    this.effects.push({ x: stone.x, y: stone.targetY, elapsed: 0, duration: 0.35, kind: 'stone-warning', label: '↓' });
    return true;
  }

  loseToMovingStone() {
    this.endReason = 'stone-invasion';
    this.status = 'lost';
    this.onEvent({ type: 'sound', tone: 'lose' });
    this.onEnd({ outcome: 'lost', levelIndex: this.levelIndex, score: this.score, lives: this.lives, reason: 'stone-invasion', hardcoreWave: this.hardcoreWave || undefined, hardcoreElapsedSeconds: this.hardcoreWave ? this.hardcoreElapsedSeconds : undefined, hardcoreStats: this.hardcoreWave ? { ...this.stats } : undefined });
    this.emitSnapshot();
  }

  spawnPowerup(x, y, kind = null, heartEligible = false) {
    const isMultiplier = (id) => id === 'add-three' || id === 'triple';
    let type = kind;
    const heartAvailable = heartEligible
      && this.lives < MAX_LIVES
      && this.heartDropsSpawned < GAMEPLAY_LIMITS.extraLifeDropsPerAttempt
      && this.extraLivesGranted < GAMEPLAY_LIMITS.extraLivesGrantedPerAttempt;
    if (type === 'extra-life') {
      if (!heartAvailable) return null;
      this.heartDropsSpawned += 1;
    }
    if (type && isMultiplier(type)) {
      if (this.powerupCounts.reservedMultipliers > 0) this.powerupCounts.reservedMultipliers -= 1;
      else if (this.powerupCounts.multipliers + this.powerupCounts.reservedMultipliers >= GAMEPLAY_LIMITS.multiplierDropsPerAttempt) return null;
      this.powerupCounts.multipliers += 1;
    } else if (!type) {
      const multiplierBudgetUsed = this.powerupCounts.multipliers + this.powerupCounts.reservedMultipliers;
      const hardCampaign = (this.levels[this.levelIndex]?.campaignLevel ?? 0) >= 7;
      let choices = multiplierBudgetUsed >= GAMEPLAY_LIMITS.multiplierDropsPerAttempt || hardCampaign
        ? POWERUPS.filter((item) => !isMultiplier(item.id))
        : POWERUPS;
      if (!heartAvailable) choices = choices.filter((item) => item.id !== 'extra-life');
      type = choices[Math.floor(this.random() * choices.length)].id;
      if (type === 'extra-life') this.heartDropsSpawned += 1;
      if (isMultiplier(type)) this.powerupCounts.multipliers += 1;
    }
    const definition = POWERUPS.find((item) => item.id === type) ?? POWERUPS[0];
    const powerup = this.powerupPool.pop() ?? {};
    Object.assign(powerup, { x, y, vy: 115, ...definition, active: true });
    this.powerups.push(powerup);
    return powerup;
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
    if (powerup.id === 'extra-life' && this.lives < MAX_LIVES && this.extraLivesGranted < GAMEPLAY_LIMITS.extraLivesGrantedPerAttempt) { this.lives += 1; this.extraLivesGranted += 1; this.effects.push({ x: this.paddle.x, y: this.paddle.y, elapsed: 0, duration: 1.2, kind: 'life', label: '+1 Vida' }); this.onEvent({ type: 'sound', tone: 'life' }); }
    if (powerup.id === 'wide') {
      this.wideRemaining = 12;
      this.paddle.width = Math.min(this.width * 0.34, this.basePaddleWidth * 1.45);
    }
    this.onEvent({ type: 'powerup', powerupId: powerup.id, label: powerup.label, x: this.paddle.x, y: this.paddle.y });
    if (['add-three', 'triple'].includes(powerup.id)) this.emitTutorialEvent('multiplication', 'MULTIPLICAÇÃO!', 'Mais partículas, mais destruição.');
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
        damage: 1,
        pairId: null,
        entangled: false,
        entangledAge: 0,
        diffractionUsed: false,
        lifeRemaining: null,
        visitedPrisms: new Set(), barrierContacts: new Set(), trajectoryState: null,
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
      damage: 1,
      pairId: null,
      entangled: false,
      entangledAge: 0,
      diffractionUsed: source?.diffractionUsed ?? false,
      lifeRemaining: null,
      visitedPrisms: new Set(source?.visitedPrisms ?? []),
      barrierContacts: new Set(), trajectoryState: null,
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
      if (particle.entangled && particle.pairId != null) {
        const partner = this.particles.find((candidate) => candidate.pairId === particle.pairId);
        if (partner) { partner.pairId = null; partner.entangled = false; }
      }
      particle.pairId = null;
      particle.entangled = false;
      particle.entangledAge = 0;
      particle.attached = false;
      particle.prismContacts = null;
      particle.trajectoryState = null;
      particle.barrierContacts?.clear?.();
      particle.barrierContacts = null;
      particle.visitedPrisms?.clear?.();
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
    if (this.photons.length || this.neutrinos.length || this.cascade) return;
    if (this.lives > 0) this.lives -= 1;
    if (this.lives <= 0) {
      this.status = 'lost';
      this.endReason = 'last-life';
      this.onEvent({ type: 'sound', tone: 'lose' });
      this.onEnd({ outcome: 'lost', levelIndex: this.levelIndex, score: this.score, lives: this.lives, reason: 'last-life', hardcoreWave: this.hardcoreWave || undefined, hardcoreElapsedSeconds: this.hardcoreWave ? this.hardcoreElapsedSeconds : undefined, hardcoreStats: this.hardcoreWave ? { ...this.stats } : undefined });
    } else {
      this.status = 'ready';
      this.spawnParticle(true);
    }
    this.emitSnapshot();
  }

  finishLevel() {
    if (this.levels[this.levelIndex]?.hardcore) { this.generateHardcoreWave(); return; }
    this.status = 'cleared';
    const stars = this.lives >= 3 ? 3 : this.lives === 2 ? 2 : 1;
    this.onEnd({ outcome: 'cleared', levelIndex: this.levelIndex, score: this.score, levelScore: this.levelScore, stars });
    this.onEvent({ type: 'sound', tone: 'victory' });
    this.emitSnapshot();
  }

  generateHardcoreWave() {
    this.hardcoreWave += 1;
    const rows = Array.from({ length: 7 }, () => Array(12).fill('.'));
    const targetCount = Math.min(44, 20 + this.hardcoreWave * 2);
    for (let i = 0; i < targetCount; i += 1) {
      let row = 0, column = 0, tries = 0;
      do { row = Math.floor(this.random() * 5); column = Math.floor(this.random() * 12); tries += 1; }
      while (rows[row][column] !== '.' && tries < 100);
      if (rows[row][column] === '.') rows[row][column] = String(1 + Math.floor(this.random() * 5));
    }
    const descendingStones = Math.min(12, 2 + Math.floor(this.hardcoreWave / 2));
    for (let i = 0; i < descendingStones; i += 1) {
      let row = 0, column = 0, tries = 0;
      do { row = Math.floor(this.random() * 5); column = Math.floor(this.random() * 12); tries += 1; }
      while (rows[row][column] !== '.' && tries < 100);
      if (rows[row][column] === '.') rows[row][column] = 'M';
    }
    // Keep the multiplier drops at the same memorable edge cells on every Hardcore wave.
    rows[0][0] = '1';
    rows[0][11] = '1';
    const level = {
      id: `hardcore-wave-${this.hardcoreWave}`,
      name: `Hardcore · onda ${this.hardcoreWave}`,
      description: 'Sobreviva às pedras descendentes e preserve a maior pontuação.',
      layout: rows.map((row) => row.join('')),
      globalNumber: this.hardcoreWave,
      campaignLevel: 10,
      difficulty: 'Hardcore',
      hardcore: true,
      descendingNumberedBlocks: true,
      movingStones: { timeToCriticalSeconds: Math.max(48, 120 - this.hardcoreWave * 2), spawnIntervalSeconds: Math.max(6, 24 - this.hardcoreWave), maxActive: 12 },
      guaranteedPowerups: { '0,0': 'add-three', '0,11': 'triple' },
      powerDistribution: { multiplierDrops: 2 },
    };
    this.levels.push(level);
    this.layoutLevel(this.levels.length - 1);
    this.destroyedTargets = 0;
    this.initialTargetCount = this.blocks.filter((block) => !block.indestructible).length;
    this.lifeMilestones = new Set();
    this.status = 'playing';
    this.configureMovingStones();
    this.effects.push({ x: this.width / 2, y: 82, elapsed: 0, duration: 1.5, kind: 'boss', label: `HARDCORE · ONDA ${this.hardcoreWave}` });
    this.emitSnapshot();
  }

  ballSpeed() {
    const campaignLevel = this.levels[this.levelIndex]?.campaignLevel ?? 0;
    return this.height * 0.47 * (LEVEL_SPEEDS[campaignLevel] ?? 1) * this.speedFactor;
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
      lastBlockRemaining: this.lastBlockRemaining,
      cascade: this.cascade ? { active: true, generation: Math.max(0, ...this.neutrinos.map((item) => item.generation)), activeNeutrinos: this.neutrinos.length } : { active: false, generation: 0, activeNeutrinos: 0 },
      recoveryRemaining: this.recoveryRemaining,
      planningRemaining: this.planningRemaining ?? 0,
      planningKind: this.planningKind ?? null,
      launchAngle: this.launchAngle ?? 0,
      entanglementPreviewResistance: this.entanglementPreviewResistance ?? null,
      entanglementOptions: this.getAvailableEntanglementResistances(),
      entanglementSelectedCount: this.entanglementSelectedIds.size,
      hardPowerState: { ...this.hardPowerState, wormholes: this.hardPowerState.wormholes.map((portal) => ({ ...portal })) },
      hardcore: this.hardcoreWave > 0,
      hardcoreWave: this.hardcoreWave,
      hardcoreElapsedSeconds: this.hardcoreElapsedSeconds,
      clockCycles: this.clock.cycles,
      stats: { ...this.stats },
    });
  }
}
