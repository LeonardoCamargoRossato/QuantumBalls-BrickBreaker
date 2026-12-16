export interface GameSettings {
  soundOn: boolean;
  soundVolume: number;
  musicOn: boolean;
  musicVolume: number;
  muted: boolean;
  quality: 'high' | 'low';
  reducedMotion: boolean;
}

export interface PlayerProgress {
  unlockedPhase: number;
  lastPhase: number;
  bestScores: Record<string, number>;
  stars: Record<string, number>;
  tutorialSeen: boolean;
  tutorialVersion: number;
  settings: GameSettings;
}

const STORAGE_KEY = 'quantum-balls-progress-v1';
export const CURRENT_TUTORIAL_VERSION = 2;
const DEFAULT_PROGRESS: PlayerProgress = {
  unlockedPhase: 0,
  lastPhase: 0,
  bestScores: {},
  stars: {},
  tutorialSeen: false,
  tutorialVersion: 0,
  settings: { soundOn: true, soundVolume: 0.45, musicOn: true, musicVolume: 0.22, muted: false, quality: 'high', reducedMotion: false },
};

export function loadProgress(): PlayerProgress {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<PlayerProgress> | null;
    if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_PROGRESS);
    const rawSettings = parsed.settings && typeof parsed.settings === 'object' ? parsed.settings as Partial<GameSettings> & { volume?: number } : {};
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      tutorialSeen: typeof parsed.tutorialSeen === 'boolean' ? parsed.tutorialSeen
        : clampInteger(parsed.lastPhase, 0, 99) > 0 || clampInteger(parsed.unlockedPhase, 0, 99) > 0
          || Object.keys(normalizeRecord(parsed.bestScores, 1_000_000_000)).length > 0,
      tutorialVersion: clampInteger(parsed.tutorialVersion, 0, CURRENT_TUTORIAL_VERSION),
      unlockedPhase: Math.max(clampInteger(parsed.unlockedPhase, 0, 99), typeof parsed.stars?.['phase-60'] === 'number' && parsed.stars?.['phase-60'] > 0 ? 60 : 0, typeof parsed.stars?.['phase-70'] === 'number' && parsed.stars?.['phase-70'] > 0 ? 70 : 0),
      lastPhase: clampInteger(parsed.lastPhase, 0, 99),
      bestScores: normalizeRecord(parsed.bestScores, 1_000_000_000),
      stars: normalizeRecord(parsed.stars, 3),
      settings: {
        soundOn: typeof rawSettings.soundOn === 'boolean' ? rawSettings.soundOn : DEFAULT_PROGRESS.settings.soundOn,
        soundVolume: clampNumber(rawSettings.soundVolume ?? rawSettings.volume, 0, 1, DEFAULT_PROGRESS.settings.soundVolume),
        musicOn: typeof rawSettings.musicOn === 'boolean' ? rawSettings.musicOn : DEFAULT_PROGRESS.settings.musicOn,
        musicVolume: clampNumber(rawSettings.musicVolume, 0, 1, DEFAULT_PROGRESS.settings.musicVolume),
        muted: typeof rawSettings.muted === 'boolean' ? rawSettings.muted : DEFAULT_PROGRESS.settings.muted,
        quality: rawSettings.quality === 'low' ? 'low' : 'high',
        reducedMotion: typeof rawSettings.reducedMotion === 'boolean' ? rawSettings.reducedMotion : DEFAULT_PROGRESS.settings.reducedMotion,
      },
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Storage can be unavailable in private browsing; the active session remains playable.
  }
}

function clampInteger(value: unknown, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.floor(value))) : min;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

function normalizeRecord(value: unknown, max: number): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value)
    .filter(([key, item]) => /^phase-(0[1-9]|[1-9][0-9]|100)$/.test(key) && typeof item === 'number' && Number.isFinite(item))
    .map(([key, item]) => [key, clampInteger(item, 0, max)]));
}
