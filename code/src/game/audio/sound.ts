import type { GameSettings } from '../../storage/progress';

export type SoundName = 'launch' | 'hit' | 'break' | 'tunnel' | 'powerup' | 'victory' | 'lose' | 'radiation' | 'neutrino' | 'neutrino-impact' | 'neutrino-success' | 'neutrino-fail' | 'neutrino-branch' | 'neutrino-end' | 'diffraction' | 'prism-split' | 'interference' | 'tutorial-letter' | 'life';

const TONES: Record<SoundName, [number, number]> = {
  launch: [430, 690],
  hit: [190, 250],
  break: [520, 850],
  tunnel: [720, 1180],
  powerup: [600, 980],
  victory: [660, 1040],
  lose: [250, 110],
  radiation: [260, 1040],
  neutrino: [980, 360],
  'neutrino-impact': [440, 720],
  'neutrino-success': [580, 1180],
  'neutrino-fail': [410, 230],
  'neutrino-branch': [780, 1240],
  'neutrino-end': [620, 420],
  diffraction: [510, 920],
  'prism-split': [420, 880],
  interference: [640, 1120],
  'tutorial-letter': [720, 1180],
  life: [620, 960],
};

// Original baroque-style chiptune phrase, composed for this game (MIDI notes).
const MUSIC_NOTES = [
  74, 67, 69, 71, 72, 74, 67, 67,
  76, 64, 66, 67, 69, 71, 72, 74,
  74, 62, 64, 66, 67, 69, 71, 72,
  71, 62, 64, 66, 67, 69, 71, 67,
];
const MUSIC_NOTE_MS = 230;

export class SoundController {
  private context: AudioContext | null = null;
  private settings: GameSettings;
  private masterMuted: boolean;
  private musicTimer: ReturnType<typeof setTimeout> | null = null;
  private musicIndex = 0;
  private cinematicDuck = false;
  private lastPlayedAt = new Map<SoundName, number>();

  constructor(settings: GameSettings) {
    this.settings = settings;
    this.masterMuted = settings.muted;
  }

  configure(settings: GameSettings): void {
    this.settings = settings;
    this.masterMuted = settings.muted;
    this.syncMusic();
  }

  setCinematicMode(active: boolean): void {
    this.cinematicDuck = active;
  }

  unlock(): void {
    if (typeof window === 'undefined' || !('AudioContext' in window)) return;
    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume().then(() => this.syncMusic()).catch(() => {});
    this.syncMusic();
  }

  toggleMasterMute(): void {
    this.masterMuted = !this.masterMuted;
    this.syncMusic();
  }

  play(name: SoundName): void {
    if (this.masterMuted || !this.settings.soundOn || this.settings.soundVolume <= 0 || !this.ready()) return;
    const now = this.context!.currentTime;
    const previous = this.lastPlayedAt.get(name) ?? -Infinity;
    const cooldown = name === 'hit' ? 0.07 : 0.035;
    if (now - previous < cooldown) return;
    this.lastPlayedAt.set(name, now);

    const [from, to] = TONES[name];
    const oscillator = this.context!.createOscillator();
    const gain = this.context!.createGain();
    const duration = ['tunnel', 'radiation', 'neutrino', 'neutrino-success'].includes(name) ? 0.42 : name === 'victory' ? 0.55 : 0.16;
    oscillator.type = name === 'tunnel' ? 'sine' : 'square';
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(to, now + Math.min(0.11, duration * 0.6));
    gain.gain.setValueAtTime(Math.max(0.001, this.settings.soundVolume * 0.12), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain).connect(this.context!.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
  }

  dispose(): void {
    if (this.musicTimer) clearTimeout(this.musicTimer);
    this.musicTimer = null;
    if (this.context) void this.context.close();
    this.context = null;
  }

  private ready(): boolean {
    return Boolean(this.context && this.context.state === 'running');
  }

  private syncMusic(): void {
    if (!this.context || this.masterMuted || !this.settings.musicOn || this.settings.musicVolume <= 0 || this.context.state !== 'running') {
      if (this.musicTimer) clearTimeout(this.musicTimer);
      this.musicTimer = null;
      return;
    }
    if (this.musicTimer) return;
    this.scheduleMusicNote();
  }

  private scheduleMusicNote(): void {
    if (!this.ready() || this.masterMuted || !this.settings.musicOn || this.settings.musicVolume <= 0) {
      this.musicTimer = null;
      return;
    }
    const now = this.context!.currentTime;
    const midi = MUSIC_NOTES[this.musicIndex % MUSIC_NOTES.length];
    this.musicIndex += 1;
    const oscillator = this.context!.createOscillator();
    const gain = this.context!.createGain();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(440 * 2 ** ((midi - 69) / 12), now);
    gain.gain.setValueAtTime(this.settings.musicVolume * 0.035, now);
    gain.gain.setValueAtTime(this.settings.musicVolume * 0.035 * (this.cinematicDuck ? 0.35 : 1), now + MUSIC_NOTE_MS / 1000 * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.001, now + MUSIC_NOTE_MS / 1000 * 0.82);
    oscillator.connect(gain).connect(this.context!.destination);
    oscillator.start(now);
    oscillator.stop(now + MUSIC_NOTE_MS / 1000 * 0.84);
    this.musicTimer = setTimeout(() => {
      this.musicTimer = null;
      this.scheduleMusicNote();
    }, MUSIC_NOTE_MS);
  }
}
