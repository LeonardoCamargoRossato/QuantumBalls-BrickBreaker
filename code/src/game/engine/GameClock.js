/** Shared gameplay cycle. It advances only when the engine advances simulation time. */
export const GAME_CLOCK_INTERVAL_SECONDS = 3;

export class GameClock {
  constructor(intervalSeconds = GAME_CLOCK_INTERVAL_SECONDS) {
    if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) throw new RangeError('Clock interval must be a positive number.');
    this.intervalSeconds = intervalSeconds;
    this.elapsedSeconds = 0;
    this.cycles = 0;
  }

  reset() {
    this.elapsedSeconds = 0;
    this.cycles = 0;
  }

  configure(intervalSeconds = GAME_CLOCK_INTERVAL_SECONDS) {
    if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) throw new RangeError('Clock interval must be a positive number.');
    this.intervalSeconds = intervalSeconds;
    this.reset();
  }

  /** Advance from deterministic simulation delta; returns the number of cycles emitted. */
  advance(deltaSeconds) {
    if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return 0;
    this.elapsedSeconds += deltaSeconds;
    const epsilon = Number.EPSILON * Math.max(1, this.elapsedSeconds, this.intervalSeconds) * 64;
    const emitted = Math.floor((this.elapsedSeconds + epsilon) / this.intervalSeconds);
    if (emitted === 0) return 0;
    this.elapsedSeconds = Math.max(0, this.elapsedSeconds - emitted * this.intervalSeconds);
    this.cycles += emitted;
    return emitted;
  }
}
