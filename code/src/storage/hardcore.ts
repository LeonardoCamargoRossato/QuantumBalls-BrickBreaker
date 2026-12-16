export interface HardcoreRecord {
  score: number;
  waves: number;
  elapsedSeconds: number;
  collisions: number;
  tunnelAttempts: number;
  tunnelSuccesses: number;
  date: string;
  screenshot?: string;
}

const STORAGE_KEY = 'quantum-balls-hardcore-records-v1';

export function loadHardcoreRecords(): HardcoreRecord[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && Number.isFinite(item.score) && Number.isFinite(item.waves) && Number.isFinite(item.elapsedSeconds) && typeof item.date === 'string')
      .map((item) => ({ ...item, collisions: Number.isFinite(item.collisions) ? item.collisions : 0, tunnelAttempts: Number.isFinite(item.tunnelAttempts) ? item.tunnelAttempts : 0, tunnelSuccesses: Number.isFinite(item.tunnelSuccesses) ? item.tunnelSuccesses : 0 } as HardcoreRecord))
      .sort((a, b) => b.score - a.score || b.elapsedSeconds - a.elapsedSeconds).slice(0, 10);
  } catch {
    return [];
  }
}

export function saveHardcoreRecord(record: HardcoreRecord): HardcoreRecord[] {
  const records = [...loadHardcoreRecords(), record]
    .sort((a, b) => b.score - a.score || b.elapsedSeconds - a.elapsedSeconds)
    .slice(0, 10);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(records)); } catch { /* Session results remain visible when local storage is unavailable. */ }
  return records;
}
