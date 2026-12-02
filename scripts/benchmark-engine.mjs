import { performance } from 'node:perf_hooks';
import levels from '../code/src/game/levels/levels.json' with { type: 'json' };
import { QuantumBreakoutEngine } from '../code/src/game/engine/QuantumBreakoutEngine.js';

const engine = new QuantumBreakoutEngine(levels, { random: () => 0.91 });
engine.resize(1180, 820);
engine.startLevel(0);
engine.addParticles(511);
engine.status = 'playing';
for (let i = 0; i < engine.particles.length; i += 1) {
  const particle = engine.particles[i];
  particle.x = 25 + (i % 40) * 28;
  particle.y = engine.paddle.y - 40;
  particle.vx = i % 2 === 0 ? 90 : -90;
  particle.vy = 0;
}

const samples = [];
for (let sample = 0; sample < 30; sample += 1) {
  const start = performance.now();
  for (let frame = 0; frame < 20; frame += 1) engine.update(16.67);
  samples.push(performance.now() - start);
}
samples.sort((a, b) => a - b);
const percentile = (p) => samples[Math.ceil(samples.length * p) - 1];
const result = {
  benchmark: '512 active particles, 30 samples × 20 frames, movement and wall reflections, local Node runtime',
  particleCount: engine.particles.length,
  meanFrameMs: Number((samples.reduce((sum, value) => sum + value, 0) / samples.length / 20).toFixed(3)),
  p95FrameMs: Number((percentile(0.95) / 20).toFixed(3)),
  targetFrameMsAt60Fps: 16.667,
};
console.log(JSON.stringify(result, null, 2));
if (engine.particles.length !== 512) process.exitCode = 1;
