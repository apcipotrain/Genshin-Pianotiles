import type { AudioMode, KeyBindings, SongRecord, SpeedTestRecord } from '../types/game';
import { DEFAULT_SKIN_ID, getSkinTheme, type SkinId } from '../theme/skins';

const STORAGE_KEY = 'piano_tiles_2_records_v1';
const SPEED_TEST_STORAGE_KEY = 'piano_tiles_2_speed_test_v1';
const KEY_BINDINGS_STORAGE_KEY = 'piano_tiles_2_key_bindings_v1';
const SKIN_STORAGE_KEY = 'piano_tiles_2_skin_v1';
const AUDIO_MODE_STORAGE_KEY = 'piano_tiles_2_audio_mode_v1';

export const DEFAULT_KEY_BINDINGS: KeyBindings = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];

const DEFAULT_RECORD: SongRecord = {
  bestScore: 0,
  stars: 0,
  crowns: 0,
  bestCombo: 0,
  bestTilesPerSecond: 0,
  playCount: 0,
  lastPlayedAt: 0,
};

const DEFAULT_SPEED_TEST_RECORD: SpeedTestRecord = {
  bestTilesPerSecond: 0,
  bestScore: 0,
  bestCombo: 0,
  playCount: 0,
  lastPlayedAt: 0,
};

export function loadAllRecords(): Record<string, SongRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<SongRecord>>;
    const result: Record<string, SongRecord> = {};
    for (const [id, rec] of Object.entries(parsed)) {
      result[id] = {
        ...DEFAULT_RECORD,
        ...rec,
      };
    }
    return result;
  } catch {
    return {};
  }
}

export function getSongRecord(songId: string): SongRecord {
  const all = loadAllRecords();
  return all[songId] ?? { ...DEFAULT_RECORD };
}

export function saveSongResult(
  songId: string,
  score: number,
  stars: number,
  crowns: number,
  maxCombo: number,
  peakTilesPerSecond = 0
): { record: SongRecord; isNewBest: boolean } {
  const all = loadAllRecords();
  const prev = all[songId] ?? { ...DEFAULT_RECORD };
  const isNewBest = score > prev.bestScore;

  const updated: SongRecord = {
    bestScore: Math.max(prev.bestScore, score),
    stars: Math.max(prev.stars, stars),
    crowns: Math.max(prev.crowns, crowns),
    bestCombo: Math.max(prev.bestCombo, maxCombo),
    bestTilesPerSecond: Math.max(prev.bestTilesPerSecond, peakTilesPerSecond),
    playCount: prev.playCount + 1,
    lastPlayedAt: Date.now(),
  };

  all[songId] = updated;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }

  return { record: updated, isNewBest };
}

export function loadSpeedTestRecord(): SpeedTestRecord {
  try {
    const raw = localStorage.getItem(SPEED_TEST_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SPEED_TEST_RECORD };
    const parsed = JSON.parse(raw) as Partial<SpeedTestRecord>;
    return {
      ...DEFAULT_SPEED_TEST_RECORD,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_SPEED_TEST_RECORD };
  }
}

export function saveSpeedTestResult(
  peakTilesPerSecond: number,
  score: number,
  maxCombo: number
): { record: SpeedTestRecord; isNewBest: boolean } {
  const prev = loadSpeedTestRecord();
  const isNewBest = peakTilesPerSecond > prev.bestTilesPerSecond || score > prev.bestScore;

  const updated: SpeedTestRecord = {
    bestTilesPerSecond: Math.max(prev.bestTilesPerSecond, peakTilesPerSecond),
    bestScore: Math.max(prev.bestScore, score),
    bestCombo: Math.max(prev.bestCombo, maxCombo),
    playCount: prev.playCount + 1,
    lastPlayedAt: Date.now(),
  };

  try {
    localStorage.setItem(SPEED_TEST_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }

  return { record: updated, isNewBest };
}

export function loadKeyBindings(): KeyBindings {
  try {
    const raw = localStorage.getItem(KEY_BINDINGS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_KEY_BINDINGS] as KeyBindings;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === 4 && parsed.every((k) => typeof k === 'string')) {
      return [parsed[0], parsed[1], parsed[2], parsed[3]];
    }
    return [...DEFAULT_KEY_BINDINGS] as KeyBindings;
  } catch {
    return [...DEFAULT_KEY_BINDINGS] as KeyBindings;
  }
}

export function saveKeyBindings(bindings: KeyBindings): void {
  try {
    localStorage.setItem(KEY_BINDINGS_STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    // Ignore
  }
}

export function formatKeyCodeLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'SPACE';
  if (code === 'Semicolon') return ';';
  if (code === 'Comma') return ',';
  if (code === 'Period') return '.';
  return code.toUpperCase().slice(0, 5);
}

export function getSpeedRankLabel(tilesPerSecond: number): string {
  if (tilesPerSecond >= 7.5) return '光速魔手';
  if (tilesPerSecond >= 6.2) return '残影大师';
  if (tilesPerSecond >= 5.0) return '疾风琴手';
  if (tilesPerSecond >= 3.8) return '流畅指尖';
  return '轻盈起步';
}

export function loadSkinId(): SkinId {
  try {
    const raw = localStorage.getItem(SKIN_STORAGE_KEY);
    if (!raw) return DEFAULT_SKIN_ID;
    return getSkinTheme(raw).id;
  } catch {
    return DEFAULT_SKIN_ID;
  }
}

export function saveSkinId(skinId: SkinId): void {
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, skinId);
  } catch {
    // Ignore
  }
}

export function loadAudioMode(): AudioMode {
  try {
    const raw = localStorage.getItem(AUDIO_MODE_STORAGE_KEY);
    if (raw === 'piano' || raw === 'original') {
      return raw;
    }
    return 'original';
  } catch {
    return 'original';
  }
}

export function saveAudioMode(mode: AudioMode): void {
  try {
    localStorage.setItem(AUDIO_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore
  }
}
