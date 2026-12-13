import type {
  PianoNoteSpec,
  RawMusicEvent,
  SongDefinition,
} from '../types/game';
import { generatePianoTilesChart } from '../algorithms';

const PURE_MUSIC_SOURCE_URL = 'https://www.bilibili.com/video/BV19cQPBfE6R/';

function n(
  pitch: string,
  velocity = 0.78,
  duration = 1.65,
  delay = 0
): PianoNoteSpec {
  return delay > 0
    ? { pitch, velocity, duration, delay }
    : { pitch, velocity, duration };
}

function rolledChord(
  pitches: string[],
  velocity = 0.54,
  duration = 2.4,
  stepDelay = 0.028
): PianoNoteSpec[] {
  return pitches.map((pitch, idx) =>
    n(pitch, Math.max(0.34, velocity - idx * 0.02), duration, idx * stepDelay)
  );
}

interface BarEvent {
  /** Exact offset within the bar: 0 <= offset < beatsPerBar (0..7.5 for 4/4, 0..5.5 for 3/4) */
  offset: number;
  dur: number;
  pitch: string;
  harmony?: string;
  accomp?: PianoNoteSpec[];
  vel?: number;
  phraseEnd?: boolean;
  emphasis?: boolean;
}

interface BarSpec {
  section: string;
  events: readonly BarEvent[];
}

/**
 * Converts bar-aligned musical notation into strictly ordered `RawMusicEvent[]`.
 * Guarantees exact bar boundaries (8.0 beats/bar in 4/4, 6.0 beats/bar in 3/4),
 * exact section alignment, and zero cumulative beat drift.
 */
function buildBarredScore(
  beatsPerBar: 6 | 8,
  bars: readonly BarSpec[]
): RawMusicEvent[] {
  const events: RawMusicEvent[] = [];

  for (let barIdx = 0; barIdx < bars.length; barIdx++) {
    const bar = bars[barIdx];
    const barStart = barIdx * beatsPerBar;

    for (const item of bar.events) {
      const beat = Math.round((barStart + item.offset) * 4) / 4;
      const ev: RawMusicEvent = {
        beat,
        durationBeats: item.dur,
        melodyPitch: item.pitch,
        velocity: item.vel ?? 0.8,
        section: bar.section,
      };

      if (item.harmony) {
        ev.harmonyPitch = item.harmony;
      }
      if (item.accomp && item.accomp.length > 0) {
        ev.accompaniment = item.accomp;
      }
      if (item.phraseEnd) {
        ev.phraseEnd = true;
      }
      if (item.emphasis) {
        ev.emphasis = true;
      }

      events.push(ev);
    }
  }

  return events;
}

interface PureSongMeta {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  artist: string;
  bpm: number;
  baseBeatsPerSecond: number;
  difficulty: 'easy' | 'medium' | 'hard';
  difficultyLabel: string;
  previewRange: { startBeat: number; endBeat: number };
  themeColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  minHoldDuration?: number;
  maxHoldDuration?: number;
  loopTailBeats?: number;
}

function createPureMusicSong(
  meta: PureSongMeta,
  beatsPerBar: 6 | 8,
  bars: readonly BarSpec[]
): SongDefinition {
  const rawScore = buildBarredScore(beatsPerBar, bars);
  const generated = generatePianoTilesChart(rawScore, {
    bpm: meta.bpm,
    gridQuantum: 0.5,
    minHoldDuration: meta.minHoldDuration ?? 1.6,
    maxHoldDuration: meta.maxHoldDuration ?? 3.5,
    enableDoubles: true,
    loopTailBeats: meta.loopTailBeats ?? 0.5,
  });

  return {
    id: meta.id,
    playlistId: 'pure-music',
    tag: meta.tag,
    title: meta.title,
    subtitle: meta.subtitle,
    artist: meta.artist,
    bpm: meta.bpm,
    baseBeatsPerSecond: generated.tempoModel?.naturalGridBps ?? meta.baseBeatsPerSecond,
    tempoModel: generated.tempoModel,
    totalBeats: generated.totalBeats,
    difficulty: meta.difficulty,
    difficultyLabel: meta.difficultyLabel,
    previewRange: meta.previewRange,
    themeColors: meta.themeColors,
    tiles: generated.tiles,
    rhythmReport: generated.rhythmReport,
    sourceUrl: PURE_MUSIC_SOURCE_URL,
  };
}

// ============================================================================
// 1. Canon in D（D大调卡农）— Pachelbel · 帕赫贝尔
// 4/4 (8.0 beats/bar) | Key: D Major | BPM: 80
// Progression: D - A - Bm - F#m - G - D - G - A (4.0 beats/chord = 32.0/cycle)
// Sections: Theme A (0) | Variation 1 (32) | Variation 2 (64) | Outro (96) -> 128.0
// ============================================================================
const CANON_IN_D_BARS: BarSpec[] = [
  // Theme A (Bars 1-4, beats 0..32): Iconic descending F#5-E5-D5-C#5-B4-A4-B4-C#5
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 3.0,
        pitch: 'F#5',
        vel: 0.85,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.55, 2.8, 0.03),
      },
      { offset: 3.0, dur: 1.0, pitch: 'D5', vel: 0.74, accomp: [n('A3', 0.44, 1.7)] },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'E5',
        vel: 0.82,
        phraseEnd: true,
        accomp: rolledChord(['A1', 'E2', 'A2', 'C#3'], 0.53, 2.8, 0.03),
      },
      { offset: 7.0, dur: 1.0, pitch: 'C#5', vel: 0.74, accomp: [n('E3', 0.44, 1.7)] },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 3.0,
        pitch: 'D5',
        vel: 0.83,
        phraseEnd: true,
        accomp: rolledChord(['B1', 'F#2', 'B2', 'D3'], 0.54, 2.8, 0.03),
      },
      { offset: 3.0, dur: 1.0, pitch: 'B4', vel: 0.74, accomp: [n('F#3', 0.44, 1.7)] },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'C#5',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.52, 2.8, 0.03),
      },
      { offset: 7.0, dur: 1.0, pitch: 'A4', vel: 0.72, accomp: [n('C#4', 0.44, 1.7)] },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 3.0,
        pitch: 'B4',
        vel: 0.82,
        phraseEnd: true,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.54, 2.8, 0.03),
      },
      { offset: 3.0, dur: 1.0, pitch: 'G4', vel: 0.72, accomp: [n('D3', 0.44, 1.7)] },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'A4',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.53, 2.8, 0.03),
      },
      { offset: 7.0, dur: 1.0, pitch: 'F#4', vel: 0.72, accomp: [n('A3', 0.44, 1.7)] },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'B4',
        vel: 0.82,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.55, 2.6, 0.03),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.84, accomp: [n('B3', 0.46, 2.0)] },
      {
        offset: 4.0,
        dur: 2.0,
        pitch: 'C#5',
        vel: 0.84,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.55, 2.6, 0.03),
      },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'E5',
        vel: 0.86,
        phraseEnd: true,
        accomp: [n('C#4', 0.48, 2.2)],
      },
    ],
  },

  // Variation 1 (Bars 5-8, beats 32..64): Canonical flowing 8th-note variation
  // D5-F#5-A5-G5 | F#5-D5-F#5-E5 | D5-B4-D5-F#5 | A5-F#5-E5-C#5 ...
  {
    section: 'Variation 1',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        harmony: 'F#4',
        emphasis: true,
        vel: 0.86,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.56, 2.4, 0.026),
      },
      { offset: 1.0, dur: 1.0, pitch: 'F#5', vel: 0.82 },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.86, accomp: [n('D4', 0.48, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.82 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'F#5',
        vel: 0.84,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.56, 2.4, 0.026),
      },
      { offset: 5.0, dur: 1.0, pitch: 'D5', vel: 0.78 },
      { offset: 6.0, dur: 1.0, pitch: 'F#5', vel: 0.82, accomp: [n('E4', 0.48, 1.7)] },
      { offset: 7.0, dur: 1.0, pitch: 'E5', vel: 0.8 },
    ],
  },
  {
    section: 'Variation 1',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        harmony: 'B4',
        emphasis: true,
        vel: 0.85,
        accomp: rolledChord(['B2', 'F#3', 'B3', 'D4'], 0.56, 2.4, 0.026),
      },
      { offset: 1.0, dur: 1.0, pitch: 'B4', vel: 0.78 },
      { offset: 2.0, dur: 1.0, pitch: 'D5', vel: 0.82, accomp: [n('F#3', 0.48, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'F#5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'A5',
        vel: 0.86,
        accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.56, 2.4, 0.026),
      },
      { offset: 5.0, dur: 1.0, pitch: 'F#5', vel: 0.82 },
      { offset: 6.0, dur: 1.0, pitch: 'E5', vel: 0.8, accomp: [n('C#4', 0.48, 1.7)] },
      { offset: 7.0, dur: 1.0, pitch: 'C#5', vel: 0.78 },
    ],
  },
  {
    section: 'Variation 1',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'B4',
        harmony: 'G4',
        emphasis: true,
        vel: 0.84,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.56, 2.4, 0.026),
      },
      { offset: 1.0, dur: 1.0, pitch: 'D5', vel: 0.82 },
      { offset: 2.0, dur: 1.0, pitch: 'G5', vel: 0.86, accomp: [n('D4', 0.48, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'F#5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'E5',
        vel: 0.84,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.56, 2.4, 0.026),
      },
      { offset: 5.0, dur: 1.0, pitch: 'D5', vel: 0.8 },
      { offset: 6.0, dur: 1.0, pitch: 'F#5', vel: 0.84, accomp: [n('A3', 0.48, 1.7)] },
      { offset: 7.0, dur: 1.0, pitch: 'A5', vel: 0.86 },
    ],
  },
  {
    section: 'Variation 1',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'G5',
        harmony: 'B4',
        emphasis: true,
        vel: 0.86,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.56, 2.4, 0.026),
      },
      { offset: 1.0, dur: 1.0, pitch: 'B5', vel: 0.88 },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.86, accomp: [n('D4', 0.48, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'F#5',
        vel: 0.84,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.58, 2.5, 0.026),
      },
      { offset: 5.0, dur: 1.0, pitch: 'E5', vel: 0.82 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'A5',
        vel: 0.88,
        phraseEnd: true,
        accomp: [n('E4', 0.5, 2.2)],
      },
    ],
  },

  // Variation 2 (Bars 9-12, beats 64..96): Sparkling 16th-note Pachelbel cascade
  {
    section: 'Variation 2',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'F#5',
        harmony: 'D5',
        emphasis: true,
        vel: 0.9,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.6, 2.4, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'E5', vel: 0.84 },
      { offset: 1.5, dur: 0.5, pitch: 'F#5', vel: 0.86 },
      { offset: 2.0, dur: 0.5, pitch: 'A5', vel: 0.88, accomp: [n('D4', 0.5, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 3.0, dur: 1.0, pitch: 'F#5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'E5',
        harmony: 'C#5',
        emphasis: true,
        vel: 0.88,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.6, 2.4, 0.022),
      },
      { offset: 5.0, dur: 0.5, pitch: 'C#5', vel: 0.82 },
      { offset: 5.5, dur: 0.5, pitch: 'E5', vel: 0.84 },
      { offset: 6.0, dur: 0.5, pitch: 'A5', vel: 0.88, accomp: [n('E4', 0.5, 1.6)] },
      { offset: 6.5, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 7.0, dur: 1.0, pitch: 'F#5', vel: 0.84 },
    ],
  },
  {
    section: 'Variation 2',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        harmony: 'B4',
        emphasis: true,
        vel: 0.88,
        accomp: rolledChord(['B2', 'F#3', 'B3', 'D4'], 0.6, 2.4, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'B4', vel: 0.82 },
      { offset: 1.5, dur: 0.5, pitch: 'D5', vel: 0.84 },
      { offset: 2.0, dur: 0.5, pitch: 'F#5', vel: 0.88, accomp: [n('F#4', 0.5, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'E5', vel: 0.84 },
      { offset: 3.0, dur: 1.0, pitch: 'D5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'C#5',
        vel: 0.88,
        accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.6, 2.4, 0.022),
      },
      { offset: 5.0, dur: 0.5, pitch: 'A4', vel: 0.8 },
      { offset: 5.5, dur: 0.5, pitch: 'C#5', vel: 0.84 },
      { offset: 6.0, dur: 0.5, pitch: 'F#5', vel: 0.88, accomp: [n('C#4', 0.5, 1.6)] },
      { offset: 6.5, dur: 0.5, pitch: 'E5', vel: 0.86 },
      { offset: 7.0, dur: 1.0, pitch: 'A5', vel: 0.88 },
    ],
  },
  {
    section: 'Variation 2',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'B5',
        harmony: 'G5',
        emphasis: true,
        vel: 0.92,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.62, 2.4, 0.02),
      },
      { offset: 1.0, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 1.5, dur: 0.5, pitch: 'B5', vel: 0.88 },
      { offset: 2.0, dur: 0.5, pitch: 'D6', vel: 0.92, accomp: [n('G4', 0.52, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'C#6', vel: 0.88 },
      { offset: 3.0, dur: 1.0, pitch: 'B5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'A5',
        harmony: 'F#5',
        emphasis: true,
        vel: 0.9,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.62, 2.4, 0.02),
      },
      { offset: 5.0, dur: 0.5, pitch: 'F#5', vel: 0.84 },
      { offset: 5.5, dur: 0.5, pitch: 'A5', vel: 0.86 },
      { offset: 6.0, dur: 0.5, pitch: 'D6', vel: 0.92, accomp: [n('F#4', 0.52, 1.6)] },
      { offset: 6.5, dur: 0.5, pitch: 'C#6', vel: 0.88 },
      { offset: 7.0, dur: 1.0, pitch: 'A5', vel: 0.86 },
    ],
  },
  {
    section: 'Variation 2',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'G5',
        vel: 0.88,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.62, 2.4, 0.02),
      },
      { offset: 0.5, dur: 0.5, pitch: 'B5', vel: 0.88 },
      { offset: 1.0, dur: 0.5, pitch: 'D6', vel: 0.92 },
      { offset: 1.5, dur: 0.5, pitch: 'B5', vel: 0.88 },
      { offset: 2.0, dur: 0.5, pitch: 'A5', vel: 0.88, accomp: [n('G4', 0.52, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 3.0, dur: 0.5, pitch: 'F#5', vel: 0.84 },
      { offset: 3.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'A5',
        vel: 0.88,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.62, 2.5, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 5.0, dur: 0.5, pitch: 'F#5', vel: 0.84 },
      { offset: 5.5, dur: 0.5, pitch: 'E5', vel: 0.82 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'C#6',
        vel: 0.9,
        phraseEnd: true,
        accomp: rolledChord(['A2', 'E3', 'C#4', 'E4'], 0.6, 2.6, 0.024),
      },
    ],
  },

  // Outro (Bars 13-16, beats 96..128): Warm triumphant reprise & D-major cadence
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'F#5',
        harmony: 'D5',
        emphasis: true,
        vel: 0.86,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.5, 0.028),
      },
      { offset: 1.0, dur: 1.0, pitch: 'A5', vel: 0.82 },
      { offset: 2.0, dur: 1.0, pitch: 'D6', vel: 0.86, accomp: [n('D4', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.8 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'E5',
        vel: 0.82,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.52, 2.5, 0.028),
      },
      { offset: 5.0, dur: 1.0, pitch: 'A5', vel: 0.8 },
      { offset: 6.0, dur: 1.0, pitch: 'C#6', vel: 0.84, accomp: [n('E4', 0.46, 1.8)] },
      { offset: 7.0, dur: 1.0, pitch: 'A5', vel: 0.78 },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        harmony: 'B4',
        emphasis: true,
        vel: 0.84,
        accomp: rolledChord(['B2', 'F#3', 'B3', 'D4'], 0.52, 2.5, 0.028),
      },
      { offset: 1.0, dur: 1.0, pitch: 'F#5', vel: 0.8 },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.84, accomp: [n('F#4', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'F#5', vel: 0.78 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'C#5',
        vel: 0.8,
        accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.52, 2.5, 0.028),
      },
      { offset: 5.0, dur: 1.0, pitch: 'F#5', vel: 0.78 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'A5',
        vel: 0.82,
        phraseEnd: true,
        accomp: [n('C#4', 0.46, 2.2)],
      },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'B4',
        harmony: 'G4',
        emphasis: true,
        vel: 0.82,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.52, 2.5, 0.028),
      },
      { offset: 1.0, dur: 1.0, pitch: 'D5', vel: 0.8 },
      { offset: 2.0, dur: 1.0, pitch: 'G5', vel: 0.84, accomp: [n('D4', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'B5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'A5',
        vel: 0.82,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.52, 2.5, 0.028),
      },
      { offset: 5.0, dur: 1.0, pitch: 'F#5', vel: 0.78 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.8,
        phraseEnd: true,
        accomp: [n('A3', 0.46, 2.2)],
      },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'G5',
        vel: 0.82,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.4, 0.028),
      },
      { offset: 1.0, dur: 1.0, pitch: 'B5', vel: 0.82 },
      {
        offset: 2.0,
        dur: 1.0,
        pitch: 'A5',
        vel: 0.82,
        accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.54, 2.4, 0.028),
      },
      { offset: 3.0, dur: 1.0, pitch: 'C#6', vel: 0.84 },
      {
        offset: 4.0,
        dur: 3.5,
        pitch: 'D6',
        vel: 0.88,
        phraseEnd: true,
        emphasis: true,
        accomp: [
          ...rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.56, 3.6, 0.032),
          n('D4', 0.66, 3.5, 0.16),
          n('F#4', 0.72, 3.5, 0.195),
          n('A4', 0.76, 3.6, 0.23),
        ],
      },
    ],
  },
];

// ============================================================================
// 2. Kiss The Rain（雨的印记）— Yiruma · 李闰珉
// 4/4 (8.0 beats/bar) | Key: G Major | BPM: 74
// Progression: G - D/F# - Em7 - Bm7 - C - G/B - Am7 - D (4.0 beats/chord)
// Sections: Theme A (0) | Theme A' (32) | Chorus (48) | Outro (80) -> 96.0
// ============================================================================
const KISS_THE_RAIN_BARS: BarSpec[] = [
  // Theme A (Bars 1-4, beats 0..32): Iconic gentle raindrop motif
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'D5',
        vel: 0.78,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.03),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.8 },
      { offset: 1.0, dur: 1.0, pitch: 'A5', vel: 0.82, accomp: [n('G3', 0.45, 1.8)] },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.86, accomp: [n('D4', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.8 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'G5',
        vel: 0.82,
        accomp: rolledChord(['F#2', 'D3', 'A3'], 0.52, 2.5, 0.03),
      },
      { offset: 5.0, dur: 1.0, pitch: 'F#5', vel: 0.76 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['D3', 'A3', 'D4'], 0.48, 2.3, 0.026),
      },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'B4',
        vel: 0.74,
        accomp: rolledChord(['E2', 'B2', 'G3'], 0.52, 2.5, 0.03),
      },
      { offset: 0.5, dur: 0.5, pitch: 'C5', vel: 0.76 },
      { offset: 1.0, dur: 1.0, pitch: 'D5', vel: 0.8, accomp: [n('E3', 0.45, 1.8)] },
      { offset: 2.0, dur: 1.0, pitch: 'E5', vel: 0.84, accomp: [n('B3', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'D5', vel: 0.78 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'C5',
        vel: 0.78,
        accomp: rolledChord(['B2', 'F#3', 'A3'], 0.52, 2.5, 0.03),
      },
      { offset: 5.0, dur: 1.0, pitch: 'B4', vel: 0.76 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['B2', 'F#3', 'B3'], 0.48, 2.3, 0.026),
      },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'E5',
        vel: 0.82,
        accomp: rolledChord(['C2', 'G2', 'E3'], 0.54, 2.5, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'G5', vel: 0.84, accomp: [n('C4', 0.46, 1.8)] },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.86 },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.8 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'F#5',
        vel: 0.82,
        accomp: rolledChord(['B2', 'G3', 'D4'], 0.54, 2.5, 0.03),
      },
      { offset: 5.0, dur: 1.0, pitch: 'G5', vel: 0.82 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['G3', 'B3', 'D4'], 0.48, 2.3, 0.026),
      },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'C5',
        vel: 0.78,
        accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.5, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'D5', vel: 0.8 },
      { offset: 2.0, dur: 1.0, pitch: 'E5', vel: 0.84, accomp: [n('G3', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'F#5',
        vel: 0.82,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.5, 0.03),
      },
      { offset: 5.0, dur: 1.0, pitch: 'E5', vel: 0.78 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.82,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.6, 0.03),
      },
    ],
  },

  // Theme A' (Bars 5-6, beats 32..48): Sparkling raindrop variation
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'D5',
        vel: 0.8,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.4, 0.028),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.82 },
      { offset: 1.0, dur: 1.0, pitch: 'A5', vel: 0.86, accomp: [n('D4', 0.48, 1.7)] },
      {
        offset: 2.0,
        dur: 1.0,
        pitch: 'B5',
        harmony: 'D5',
        emphasis: true,
        vel: 0.88,
        accomp: [n('G3', 0.5, 1.8)],
      },
      { offset: 3.0, dur: 0.5, pitch: 'A5', vel: 0.82 },
      { offset: 3.5, dur: 0.5, pitch: 'G5', vel: 0.8 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'F#5',
        vel: 0.84,
        accomp: rolledChord(['F#2', 'D3', 'A3'], 0.56, 2.5, 0.028),
      },
      { offset: 5.0, dur: 1.0, pitch: 'G5', vel: 0.84 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'A5',
        vel: 0.86,
        phraseEnd: true,
        accomp: rolledChord(['D3', 'A3', 'F#4'], 0.5, 2.3, 0.026),
      },
    ],
  },
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'B5',
        harmony: 'G5',
        emphasis: true,
        vel: 0.88,
        accomp: rolledChord(['E2', 'B2', 'G3'], 0.58, 2.4, 0.026),
      },
      { offset: 1.0, dur: 0.5, pitch: 'A5', vel: 0.82 },
      { offset: 1.5, dur: 0.5, pitch: 'G5', vel: 0.8 },
      { offset: 2.0, dur: 1.0, pitch: 'E5', vel: 0.82, accomp: [n('B3', 0.48, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'D5', vel: 0.8 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'F#5',
        vel: 0.82,
        accomp: rolledChord(['B2', 'F#3', 'D4'], 0.56, 2.5, 0.028),
      },
      { offset: 5.0, dur: 1.0, pitch: 'E5', vel: 0.78 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.82,
        phraseEnd: true,
        accomp: rolledChord(['B2', 'F#3', 'A3'], 0.48, 2.3, 0.026),
      },
    ],
  },

  // Chorus (Bars 7-10, beats 48..80): Emotional soaring rain
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'E5',
        harmony: 'C5',
        emphasis: true,
        vel: 0.88,
        accomp: rolledChord(['C2', 'G2', 'E3', 'C4'], 0.6, 2.5, 0.024),
      },
      { offset: 1.0, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 1.5, dur: 0.5, pitch: 'C6', vel: 0.88 },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.88, accomp: [n('G3', 0.5, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'G5',
        vel: 0.86,
        accomp: rolledChord(['B2', 'G3', 'D4'], 0.6, 2.4, 0.024),
      },
      { offset: 4.5, dur: 0.5, pitch: 'B5', vel: 0.86 },
      { offset: 5.0, dur: 1.0, pitch: 'D6', vel: 0.92, accomp: [n('G4', 0.52, 1.8)] },
      { offset: 6.0, dur: 1.0, pitch: 'B5', vel: 0.86 },
      { offset: 7.0, dur: 1.0, pitch: 'G5', vel: 0.82 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'A5',
        vel: 0.86,
        accomp: rolledChord(['A2', 'E3', 'C4'], 0.6, 2.4, 0.024),
      },
      { offset: 0.5, dur: 0.5, pitch: 'B5', vel: 0.86 },
      { offset: 1.0, dur: 1.0, pitch: 'C6', vel: 0.9, accomp: [n('E4', 0.52, 1.8)] },
      { offset: 2.0, dur: 0.5, pitch: 'B5', vel: 0.86 },
      { offset: 2.5, dur: 0.5, pitch: 'A5', vel: 0.84 },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.84,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.6, 2.5, 0.024),
      },
      { offset: 4.5, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 5.0, dur: 1.0, pitch: 'A5', vel: 0.88, accomp: [n('D4', 0.52, 1.8)] },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D6',
        vel: 0.92,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.58, 2.6, 0.026),
      },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'E6',
        harmony: 'C6',
        emphasis: true,
        vel: 0.92,
        accomp: rolledChord(['C2', 'G2', 'E3', 'C4'], 0.62, 2.5, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'D6', vel: 0.88 },
      { offset: 1.5, dur: 0.5, pitch: 'C6', vel: 0.86 },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.86, accomp: [n('G3', 0.5, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'B5',
        vel: 0.86,
        accomp: rolledChord(['B2', 'G3', 'D4'], 0.58, 2.4, 0.026),
      },
      { offset: 4.5, dur: 0.5, pitch: 'A5', vel: 0.82 },
      { offset: 5.0, dur: 1.0, pitch: 'G5', vel: 0.84 },
      { offset: 6.0, dur: 1.0, pitch: 'D5', vel: 0.8, accomp: [n('B3', 0.48, 1.7)] },
      { offset: 7.0, dur: 1.0, pitch: 'G5', vel: 0.82 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'E5',
        vel: 0.8,
        accomp: rolledChord(['A2', 'E3', 'C4'], 0.56, 2.4, 0.028),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.82 },
      { offset: 1.0, dur: 1.0, pitch: 'A5', vel: 0.84 },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.86, accomp: [n('E4', 0.48, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.82 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'G5',
        vel: 0.82,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.56, 2.5, 0.028),
      },
      { offset: 5.0, dur: 1.0, pitch: 'F#5', vel: 0.8 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'A5',
        vel: 0.84,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.6, 0.03),
      },
    ],
  },

  // Outro (Bars 11-12, beats 80..96): Delicate raindrop cadence
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        vel: 0.78,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'G5', vel: 0.8 },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.82, accomp: [n('D4', 0.44, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'B5', vel: 0.82 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'A5',
        vel: 0.78,
        accomp: rolledChord(['F#2', 'D3', 'A3'], 0.5, 2.5, 0.03),
      },
      { offset: 5.0, dur: 1.0, pitch: 'G5', vel: 0.76 },
      { offset: 6.0, dur: 1.0, pitch: 'F#5', vel: 0.74 },
      { offset: 7.0, dur: 1.0, pitch: 'D5', vel: 0.74 },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'E5',
        vel: 0.78,
        accomp: rolledChord(['C2', 'G2', 'E3'], 0.5, 2.4, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'G5', vel: 0.78 },
      {
        offset: 2.0,
        dur: 1.0,
        pitch: 'F#5',
        vel: 0.78,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.5, 2.4, 0.03),
      },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.8 },
      {
        offset: 4.0,
        dur: 3.5,
        pitch: 'G5',
        vel: 0.86,
        phraseEnd: true,
        emphasis: true,
        accomp: [
          ...rolledChord(['G2', 'D3', 'G3', 'B3', 'D4'], 0.54, 3.6, 0.032),
          n('G4', 0.64, 3.5, 0.16),
          n('B4', 0.7, 3.5, 0.195),
          n('D5', 0.74, 3.6, 0.23),
        ],
      },
    ],
  },
];

// ============================================================================
// 3. Mariage d'Amour（梦中的婚礼）— Richard Clayderman · 克莱德曼
// 4/4 (8.0 beats/bar) | Key: G Minor | BPM: 88
// Progression: Gm - Cm - F - Bb - Eb - Cm - D7 - Gm
// Sections: Intro (0) | Theme A (16) | Chorus (48) | Climax (80) | Outro (96) -> 112.0
// ============================================================================
const MARIAGE_DAMOUR_BARS: BarSpec[] = [
  // Intro (Bars 1-2, beats 0..16): Romantic G-minor arpeggio motif
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'G4',
        vel: 0.8,
        accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.54, 2.5, 0.028),
      },
      { offset: 1.0, dur: 0.5, pitch: 'A4', vel: 0.76 },
      { offset: 1.5, dur: 0.5, pitch: 'Bb4', vel: 0.78 },
      { offset: 2.0, dur: 1.0, pitch: 'D5', vel: 0.84, accomp: [n('G3', 0.46, 1.8)] },
      { offset: 3.0, dur: 0.5, pitch: 'C5', vel: 0.78 },
      { offset: 3.5, dur: 0.5, pitch: 'Bb4', vel: 0.76 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'A4',
        vel: 0.8,
        accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.54, 2.5, 0.028),
      },
      { offset: 5.0, dur: 0.5, pitch: 'G4', vel: 0.76 },
      { offset: 5.5, dur: 0.5, pitch: 'A4', vel: 0.78 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'C5',
        vel: 0.82,
        phraseEnd: true,
        accomp: rolledChord(['C3', 'G3', 'Eb4'], 0.48, 2.3, 0.026),
      },
    ],
  },
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'F4',
        vel: 0.78,
        accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.5, 0.028),
      },
      { offset: 1.0, dur: 0.5, pitch: 'G4', vel: 0.76 },
      { offset: 1.5, dur: 0.5, pitch: 'A4', vel: 0.78 },
      { offset: 2.0, dur: 1.0, pitch: 'C5', vel: 0.82, accomp: [n('F3', 0.46, 1.8)] },
      { offset: 3.0, dur: 0.5, pitch: 'Bb4', vel: 0.78 },
      { offset: 3.5, dur: 0.5, pitch: 'A4', vel: 0.76 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'G4',
        vel: 0.8,
        accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.4, 0.028),
      },
      { offset: 5.0, dur: 1.0, pitch: 'F#4', vel: 0.8, accomp: [n('D3', 0.46, 1.8)] },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'A4',
        vel: 0.84,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.6, 0.028),
      },
    ],
  },

  // Theme A (Bars 3-6, beats 16..48): Iconic sweeping Clayderman melody
  // Full 8-chord cycle: Gm - Cm - F - Bb - Eb - Cm - D7 - Gm
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'D5',
        vel: 0.84,
        accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.58, 2.4, 0.024),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 1.0, dur: 0.5, pitch: 'A5', vel: 0.88 },
      { offset: 1.5, dur: 0.5, pitch: 'Bb5', vel: 0.9 },
      { offset: 2.0, dur: 0.5, pitch: 'A5', vel: 0.86, accomp: [n('D4', 0.5, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 3.0, dur: 0.5, pitch: 'F#5', vel: 0.84 },
      { offset: 3.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'A5',
        vel: 0.86,
        accomp: rolledChord(['C2', 'G2', 'Eb3', 'C4'], 0.58, 2.4, 0.024),
      },
      { offset: 4.5, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 5.0, dur: 0.5, pitch: 'F5', vel: 0.82 },
      { offset: 5.5, dur: 0.5, pitch: 'Eb5', vel: 0.84 },
      { offset: 6.0, dur: 1.0, pitch: 'D5', vel: 0.82, accomp: [n('G3', 0.5, 1.7)] },
      { offset: 7.0, dur: 1.0, pitch: 'C5', vel: 0.82 },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'C5',
        vel: 0.82,
        accomp: rolledChord(['F2', 'C3', 'A3'], 0.58, 2.4, 0.024),
      },
      { offset: 0.5, dur: 0.5, pitch: 'F5', vel: 0.84 },
      { offset: 1.0, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 1.5, dur: 0.5, pitch: 'A5', vel: 0.88 },
      { offset: 2.0, dur: 0.5, pitch: 'G5', vel: 0.86, accomp: [n('C4', 0.5, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'F5', vel: 0.84 },
      { offset: 3.0, dur: 0.5, pitch: 'E5', vel: 0.82 },
      { offset: 3.5, dur: 0.5, pitch: 'F5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'G5',
        vel: 0.86,
        accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.58, 2.5, 0.024),
      },
      { offset: 4.5, dur: 0.5, pitch: 'F5', vel: 0.84 },
      { offset: 5.0, dur: 1.0, pitch: 'Eb5', vel: 0.82 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.86,
        phraseEnd: true,
        accomp: rolledChord(['Bb2', 'F3', 'Bb3'], 0.5, 2.4, 0.026),
      },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'Bb4',
        vel: 0.82,
        accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.58, 2.4, 0.024),
      },
      { offset: 0.5, dur: 0.5, pitch: 'Eb5', vel: 0.84 },
      { offset: 1.0, dur: 0.5, pitch: 'F5', vel: 0.86 },
      { offset: 1.5, dur: 0.5, pitch: 'G5', vel: 0.88 },
      { offset: 2.0, dur: 0.5, pitch: 'F5', vel: 0.86, accomp: [n('Bb3', 0.5, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'Eb5', vel: 0.84 },
      { offset: 3.0, dur: 0.5, pitch: 'D5', vel: 0.82 },
      { offset: 3.5, dur: 0.5, pitch: 'Eb5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'D5',
        vel: 0.84,
        accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.58, 2.4, 0.024),
      },
      { offset: 4.5, dur: 0.5, pitch: 'C5', vel: 0.82 },
      { offset: 5.0, dur: 0.5, pitch: 'Bb4', vel: 0.8 },
      { offset: 5.5, dur: 0.5, pitch: 'C5', vel: 0.84 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'Eb5',
        vel: 0.86,
        phraseEnd: true,
        accomp: [n('G3', 0.5, 2.2)],
      },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        harmony: 'F#4',
        emphasis: true,
        vel: 0.88,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.6, 2.5, 0.024),
      },
      { offset: 1.0, dur: 1.0, pitch: 'F#5', vel: 0.88, accomp: [n('C4', 0.5, 1.7)] },
      {
        offset: 2.0,
        dur: 2.0,
        pitch: 'A5',
        vel: 0.9,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.58, 2.5, 0.024),
      },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'Bb5',
        vel: 0.88,
        accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.58, 2.5, 0.024),
      },
      { offset: 5.0, dur: 1.0, pitch: 'A5', vel: 0.84 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'G5',
        vel: 0.86,
        phraseEnd: true,
        accomp: [n('D4', 0.5, 2.2)],
      },
    ],
  },

  // Chorus (Bars 7-10, beats 48..80): Passionate soaring theme
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        harmony: 'G4',
        emphasis: true,
        vel: 0.9,
        accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.62, 2.4, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'G5', vel: 0.88 },
      { offset: 1.5, dur: 0.5, pitch: 'A5', vel: 0.88 },
      { offset: 2.0, dur: 1.0, pitch: 'Bb5', vel: 0.92, accomp: [n('D4', 0.52, 1.7)] },
      { offset: 3.0, dur: 0.5, pitch: 'A5', vel: 0.86 },
      { offset: 3.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.88,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.62, 2.3, 0.02),
      },
      { offset: 4.5, dur: 0.5, pitch: 'G5', vel: 0.88 },
      { offset: 5.0, dur: 1.0, pitch: 'A5', vel: 0.9, accomp: [n('D4', 0.52, 1.7)] },
      { offset: 6.0, dur: 1.0, pitch: 'Bb5', vel: 0.92 },
      { offset: 7.0, dur: 1.0, pitch: 'D6', vel: 0.94 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'C6',
        harmony: 'Eb5',
        emphasis: true,
        vel: 0.92,
        accomp: rolledChord(['C2', 'G2', 'Eb3', 'C4'], 0.62, 2.4, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'Bb5', vel: 0.88 },
      { offset: 1.5, dur: 0.5, pitch: 'A5', vel: 0.86 },
      { offset: 2.0, dur: 0.5, pitch: 'G5', vel: 0.86, accomp: [n('Eb4', 0.52, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'F5', vel: 0.84 },
      { offset: 3.0, dur: 1.0, pitch: 'Eb5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'A5',
        vel: 0.88,
        accomp: rolledChord(['F2', 'C3', 'A3'], 0.62, 2.4, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 5.0, dur: 0.5, pitch: 'F5', vel: 0.84 },
      { offset: 5.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'A5',
        vel: 0.9,
        phraseEnd: true,
        accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.54, 2.4, 0.024),
      },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'Bb5',
        harmony: 'D5',
        emphasis: true,
        vel: 0.92,
        accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.62, 2.4, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'A5', vel: 0.86 },
      { offset: 1.5, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 2.0, dur: 0.5, pitch: 'F5', vel: 0.84, accomp: [n('D4', 0.5, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'D5', vel: 0.82 },
      { offset: 3.0, dur: 1.0, pitch: 'F5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'G5',
        vel: 0.88,
        accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.62, 2.4, 0.02),
      },
      { offset: 4.5, dur: 0.5, pitch: 'Bb5', vel: 0.88 },
      { offset: 5.0, dur: 0.5, pitch: 'D6', vel: 0.92, accomp: [n('G4', 0.52, 1.6)] },
      { offset: 5.5, dur: 0.5, pitch: 'C6', vel: 0.9 },
      { offset: 6.0, dur: 0.5, pitch: 'Bb5', vel: 0.88 },
      { offset: 6.5, dur: 0.5, pitch: 'A5', vel: 0.86 },
      { offset: 7.0, dur: 1.0, pitch: 'G5', vel: 0.86 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'C6',
        harmony: 'Eb5',
        emphasis: true,
        vel: 0.92,
        accomp: rolledChord(['C2', 'G2', 'Eb3', 'C4'], 0.62, 2.4, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'Bb5', vel: 0.88 },
      { offset: 1.5, dur: 0.5, pitch: 'A5', vel: 0.86 },
      { offset: 2.0, dur: 1.0, pitch: 'G5', vel: 0.86, accomp: [n('Eb4', 0.52, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'Eb5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'D5',
        vel: 0.86,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.62, 2.4, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'F#5', vel: 0.88 },
      { offset: 5.0, dur: 0.5, pitch: 'A5', vel: 0.9, accomp: [n('C4', 0.52, 1.6)] },
      { offset: 5.5, dur: 0.5, pitch: 'D6', vel: 0.92 },
      { offset: 6.0, dur: 0.5, pitch: 'C6', vel: 0.9 },
      { offset: 6.5, dur: 0.5, pitch: 'Bb5', vel: 0.88 },
      { offset: 7.0, dur: 1.0, pitch: 'A5', vel: 0.86 },
    ],
  },

  // Climax (Bars 11-12, beats 80..96): Sparkling cascading waterfall
  {
    section: 'Climax',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D6',
        harmony: 'G5',
        emphasis: true,
        vel: 0.94,
        accomp: rolledChord(['G2', 'D3', 'Bb3', 'G4'], 0.64, 2.4, 0.02),
      },
      { offset: 1.0, dur: 0.5, pitch: 'C6', vel: 0.9 },
      { offset: 1.5, dur: 0.5, pitch: 'Bb5', vel: 0.88 },
      { offset: 2.0, dur: 0.5, pitch: 'A5', vel: 0.88, accomp: [n('D4', 0.52, 1.5)] },
      { offset: 2.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 3.0, dur: 1.0, pitch: 'F#5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'Eb6',
        harmony: 'G5',
        emphasis: true,
        vel: 0.94,
        accomp: rolledChord(['C2', 'G2', 'Eb3', 'C4'], 0.64, 2.4, 0.02),
      },
      { offset: 5.0, dur: 0.5, pitch: 'D6', vel: 0.9 },
      { offset: 5.5, dur: 0.5, pitch: 'C6', vel: 0.88 },
      { offset: 6.0, dur: 0.5, pitch: 'Bb5', vel: 0.86, accomp: [n('G4', 0.52, 1.5)] },
      { offset: 6.5, dur: 0.5, pitch: 'A5', vel: 0.84 },
      { offset: 7.0, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 7.5, dur: 0.5, pitch: 'Eb5', vel: 0.82 },
    ],
  },
  {
    section: 'Climax',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'D5',
        vel: 0.86,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.64, 2.4, 0.02),
      },
      { offset: 0.5, dur: 0.5, pitch: 'F#5', vel: 0.86 },
      { offset: 1.0, dur: 0.5, pitch: 'A5', vel: 0.88 },
      { offset: 1.5, dur: 0.5, pitch: 'D6', vel: 0.92 },
      { offset: 2.0, dur: 0.5, pitch: 'C6', vel: 0.88, accomp: [n('C4', 0.52, 1.6)] },
      { offset: 2.5, dur: 0.5, pitch: 'Bb5', vel: 0.86 },
      { offset: 3.0, dur: 0.5, pitch: 'A5', vel: 0.84 },
      { offset: 3.5, dur: 0.5, pitch: 'F#5', vel: 0.82 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'A5',
        vel: 0.88,
        accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.62, 2.5, 0.022),
      },
      { offset: 5.0, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 5.5, dur: 0.5, pitch: 'F#5', vel: 0.82 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.86,
        phraseEnd: true,
        accomp: [n('A3', 0.5, 2.2)],
      },
    ],
  },

  // Outro (Bars 13-14, beats 96..112): Tender G-minor resolution
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'G5',
        vel: 0.82,
        accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.54, 2.5, 0.028),
      },
      { offset: 1.0, dur: 1.0, pitch: 'Bb5', vel: 0.82 },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.8, accomp: [n('D4', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.78 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'Eb5',
        vel: 0.8,
        accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.52, 2.5, 0.028),
      },
      { offset: 5.0, dur: 1.0, pitch: 'G5', vel: 0.8 },
      { offset: 6.0, dur: 1.0, pitch: 'F5', vel: 0.78, accomp: [n('C4', 0.46, 1.8)] },
      { offset: 7.0, dur: 1.0, pitch: 'Eb5', vel: 0.76 },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        vel: 0.78,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.52, 2.4, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'F#5', vel: 0.78 },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.8, accomp: [n('C4', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'F#5', vel: 0.76 },
      {
        offset: 4.0,
        dur: 3.5,
        pitch: 'G5',
        vel: 0.88,
        phraseEnd: true,
        emphasis: true,
        accomp: [
          ...rolledChord(['G2', 'D3', 'G3', 'Bb3', 'D4'], 0.56, 3.6, 0.032),
          n('G4', 0.66, 3.5, 0.16),
          n('Bb4', 0.72, 3.5, 0.195),
          n('D5', 0.76, 3.6, 0.23),
        ],
      },
    ],
  },
];

// ============================================================================
// 4. Summer（菊次郎的夏天）— 久石让 · Joe Hisaishi
// 4/4 (8.0 beats/bar) | Key: D Major | BPM: 108
// Bright bouncy ostinato: G - A - Bm - F#m
// Sections: Intro (0) | Theme A (16) | Theme A' (32) | Bridge (48) | Finale (64) | Outro (80) -> 96.0
// ============================================================================
const SUMMER_HISAISHI_BARS: BarSpec[] = [
  // Intro (Bars 1-2, beats 0..16): Instantly recognizable cheerful Summer hook
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.84,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.1, 0.022),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 1.0, dur: 1.0, pitch: 'A5', vel: 0.88, accomp: [n('D4', 0.5, 1.6)] },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.9, accomp: [n('G3', 0.5, 1.6)] },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'G5',
        vel: 0.84,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.1, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'F#5', vel: 0.82 },
      { offset: 5.0, dur: 1.0, pitch: 'E5', vel: 0.84, accomp: [n('A3', 0.48, 1.6)] },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.86,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.024),
      },
    ],
  },
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'E5',
        vel: 0.82,
        accomp: rolledChord(['B2', 'F#3', 'D4'], 0.56, 2.1, 0.022),
      },
      { offset: 0.5, dur: 0.5, pitch: 'F#5', vel: 0.84 },
      { offset: 1.0, dur: 1.0, pitch: 'G5', vel: 0.86, accomp: [n('B3', 0.48, 1.6)] },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.88, accomp: [n('F#3', 0.48, 1.6)] },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.82,
        accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.56, 2.1, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'E5', vel: 0.8 },
      { offset: 5.0, dur: 1.0, pitch: 'D5', vel: 0.82 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'E5',
        vel: 0.84,
        phraseEnd: true,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.56, 2.4, 0.024),
      },
    ],
  },

  // Theme A (Bars 3-4, beats 16..32): Cheerful bouncing sunlit melody
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'A4',
        vel: 0.8,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.1, 0.022),
      },
      { offset: 0.5, dur: 0.5, pitch: 'D5', vel: 0.82 },
      { offset: 1.0, dur: 0.5, pitch: 'E5', vel: 0.84 },
      { offset: 1.5, dur: 0.5, pitch: 'F#5', vel: 0.88 },
      { offset: 2.0, dur: 1.0, pitch: 'E5', vel: 0.84, accomp: [n('G3', 0.5, 1.6)] },
      { offset: 3.0, dur: 1.0, pitch: 'D5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'D5',
        vel: 0.82,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.1, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'E5', vel: 0.84 },
      { offset: 5.0, dur: 0.5, pitch: 'F#5', vel: 0.86 },
      { offset: 5.5, dur: 0.5, pitch: 'A5', vel: 0.9 },
      { offset: 6.0, dur: 1.0, pitch: 'G5', vel: 0.86, accomp: [n('E4', 0.5, 1.6)] },
      { offset: 7.0, dur: 1.0, pitch: 'F#5', vel: 0.86 },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.86,
        accomp: rolledChord(['B2', 'F#3', 'D4'], 0.58, 2.1, 0.022),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 1.0, dur: 1.0, pitch: 'A5', vel: 0.9, accomp: [n('F#3', 0.5, 1.6)] },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.92, accomp: [n('D4', 0.5, 1.6)] },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'G5',
        vel: 0.86,
        accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.58, 2.2, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'F#5', vel: 0.84 },
      { offset: 5.0, dur: 1.0, pitch: 'E5', vel: 0.84 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'F#5',
        vel: 0.88,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.56, 2.5, 0.024),
      },
    ],
  },

  // Theme A' (Bars 5-6, beats 32..48): Bright rising answer with chord accents
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D5',
        harmony: 'B4',
        emphasis: true,
        vel: 0.88,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.6, 2.2, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 1.5, dur: 0.5, pitch: 'A5', vel: 0.88 },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.92, accomp: [n('G4', 0.52, 1.6)] },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'G5',
        vel: 0.86,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.6, 2.2, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'F#5', vel: 0.84 },
      { offset: 5.0, dur: 1.0, pitch: 'E5', vel: 0.86 },
      { offset: 6.0, dur: 1.0, pitch: 'A5', vel: 0.9, accomp: [n('E4', 0.52, 1.6)] },
      { offset: 7.0, dur: 1.0, pitch: 'E5', vel: 0.84 },
    ],
  },
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.86,
        accomp: rolledChord(['B2', 'F#3', 'D4'], 0.6, 2.2, 0.022),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.88 },
      { offset: 1.0, dur: 1.0, pitch: 'A5', vel: 0.9, accomp: [n('F#4', 0.52, 1.6)] },
      {
        offset: 2.0,
        dur: 1.0,
        pitch: 'D6',
        harmony: 'F#5',
        emphasis: true,
        vel: 0.94,
        accomp: [n('B3', 0.52, 1.7)],
      },
      { offset: 3.0, dur: 1.0, pitch: 'B5', vel: 0.88 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'A5',
        vel: 0.88,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.3, 0.024),
      },
      { offset: 5.0, dur: 1.0, pitch: 'F#5', vel: 0.84 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'E5',
        vel: 0.86,
        phraseEnd: true,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.58, 2.5, 0.024),
      },
    ],
  },

  // Bridge (Bars 7-8, beats 48..64): Playful syncopated summer breeze
  {
    section: 'Bridge',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'B5',
        harmony: 'D5',
        emphasis: true,
        vel: 0.9,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.6, 2.2, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'A5', vel: 0.86 },
      { offset: 1.5, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 2.0, dur: 1.0, pitch: 'F#5', vel: 0.86, accomp: [n('G3', 0.5, 1.6)] },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'A5',
        vel: 0.88,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.6, 2.2, 0.022),
      },
      { offset: 5.0, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 5.5, dur: 0.5, pitch: 'F#5', vel: 0.82 },
      { offset: 6.0, dur: 1.0, pitch: 'E5', vel: 0.84, accomp: [n('A3', 0.5, 1.6)] },
      { offset: 7.0, dur: 1.0, pitch: 'A5', vel: 0.88 },
    ],
  },
  {
    section: 'Bridge',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'D6',
        harmony: 'F#5',
        emphasis: true,
        vel: 0.92,
        accomp: rolledChord(['B2', 'F#3', 'D4'], 0.62, 2.2, 0.022),
      },
      { offset: 1.0, dur: 0.5, pitch: 'C#6', vel: 0.88 },
      { offset: 1.5, dur: 0.5, pitch: 'B5', vel: 0.86 },
      { offset: 2.0, dur: 0.5, pitch: 'A5', vel: 0.86, accomp: [n('F#4', 0.52, 1.5)] },
      { offset: 2.5, dur: 0.5, pitch: 'B5', vel: 0.88 },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.86,
        accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.6, 2.2, 0.022),
      },
      { offset: 4.5, dur: 0.5, pitch: 'E5', vel: 0.82 },
      { offset: 5.0, dur: 1.0, pitch: 'D5', vel: 0.84 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'E5',
        vel: 0.86,
        phraseEnd: true,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.5, 0.024),
      },
    ],
  },

  // Finale (Bars 9-10, beats 64..80): Bright uplifting climax
  {
    section: 'Finale',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.88,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.62, 2.2, 0.02),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.88 },
      { offset: 1.0, dur: 0.5, pitch: 'A5', vel: 0.9 },
      { offset: 1.5, dur: 0.5, pitch: 'B5', vel: 0.92 },
      { offset: 2.0, dur: 1.0, pitch: 'D6', vel: 0.94, accomp: [n('G4', 0.54, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'B5', vel: 0.88 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'C#6',
        vel: 0.92,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.62, 2.2, 0.02),
      },
      { offset: 4.5, dur: 0.5, pitch: 'B5', vel: 0.88 },
      { offset: 5.0, dur: 0.5, pitch: 'A5', vel: 0.88 },
      { offset: 5.5, dur: 0.5, pitch: 'G5', vel: 0.86 },
      { offset: 6.0, dur: 1.0, pitch: 'F#5', vel: 0.88, accomp: [n('E4', 0.52, 1.6)] },
      { offset: 7.0, dur: 1.0, pitch: 'E5', vel: 0.84 },
    ],
  },
  {
    section: 'Finale',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'D5',
        vel: 0.86,
        accomp: rolledChord(['B2', 'F#3', 'D4'], 0.6, 2.2, 0.022),
      },
      { offset: 0.5, dur: 0.5, pitch: 'F#5', vel: 0.86 },
      { offset: 1.0, dur: 0.5, pitch: 'A5', vel: 0.88 },
      { offset: 1.5, dur: 0.5, pitch: 'B5', vel: 0.9 },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.88, accomp: [n('F#4', 0.5, 1.7)] },
      { offset: 3.0, dur: 1.0, pitch: 'F#5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'G5',
        vel: 0.86,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.2, 0.024),
      },
      { offset: 5.0, dur: 0.5, pitch: 'F#5', vel: 0.82 },
      { offset: 5.5, dur: 0.5, pitch: 'E5', vel: 0.82 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'A5',
        vel: 0.88,
        phraseEnd: true,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.4, 0.024),
      },
    ],
  },

  // Outro (Bars 11-12, beats 80..96): Sunny hook callback & triumphant D cadence
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'F#5',
        vel: 0.84,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.2, 0.024),
      },
      { offset: 0.5, dur: 0.5, pitch: 'G5', vel: 0.84 },
      { offset: 1.0, dur: 1.0, pitch: 'A5', vel: 0.88, accomp: [n('D4', 0.48, 1.6)] },
      { offset: 2.0, dur: 1.0, pitch: 'B5', vel: 0.88 },
      { offset: 3.0, dur: 1.0, pitch: 'A5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 0.5,
        pitch: 'G5',
        vel: 0.82,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.2, 0.024),
      },
      { offset: 4.5, dur: 0.5, pitch: 'F#5', vel: 0.8 },
      { offset: 5.0, dur: 1.0, pitch: 'E5', vel: 0.82 },
      { offset: 6.0, dur: 1.0, pitch: 'F#5', vel: 0.84, accomp: [n('A3', 0.48, 1.6)] },
      { offset: 7.0, dur: 1.0, pitch: 'E5', vel: 0.8 },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'G5',
        vel: 0.84,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.2, 0.026),
      },
      { offset: 1.0, dur: 1.0, pitch: 'B5', vel: 0.84 },
      {
        offset: 2.0,
        dur: 1.0,
        pitch: 'A5',
        vel: 0.86,
        accomp: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.2, 0.026),
      },
      { offset: 3.0, dur: 1.0, pitch: 'C#6', vel: 0.88 },
      {
        offset: 4.0,
        dur: 3.5,
        pitch: 'D6',
        vel: 0.9,
        phraseEnd: true,
        emphasis: true,
        accomp: [
          ...rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.58, 3.6, 0.028),
          n('D4', 0.68, 3.5, 0.14),
          n('F#4', 0.74, 3.5, 0.175),
          n('A4', 0.78, 3.6, 0.21),
        ],
      },
    ],
  },
];

// ============================================================================
// 5. Carrying You（天空之城）— 久石让 · Joe Hisaishi
// 4/4 (8.0 beats/bar) | Key: A Minor | BPM: 80
// Progression: Am - G - F - C - Dm - Am - E7 - Am
// Sections: Intro (0) | Theme A (16) | Theme A' (48) | Chorus (80) | Outro (112) -> 128.0
// ============================================================================
const CARRYING_YOU_BARS: BarSpec[] = [
  // Intro (Bars 1-2, beats 0..16): Haunting Laputa piano chime leading into A4-B4 pickup
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'E5',
        vel: 0.78,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.5, 2.6, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'C5', vel: 0.76 },
      { offset: 2.0, dur: 1.0, pitch: 'B4', vel: 0.76, accomp: [n('E3', 0.44, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'A4', vel: 0.74 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'D5',
        vel: 0.78,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.5, 2.6, 0.03),
      },
      { offset: 5.0, dur: 1.0, pitch: 'B4', vel: 0.76 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'G4',
        vel: 0.76,
        phraseEnd: true,
        accomp: [n('D3', 0.44, 2.2)],
      },
    ],
  },
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'C5',
        vel: 0.78,
        accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.5, 2.6, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'A4', vel: 0.76 },
      {
        offset: 2.0,
        dur: 2.0,
        pitch: 'F4',
        vel: 0.76,
        phraseEnd: true,
        accomp: [n('C3', 0.44, 2.2)],
      },
      {
        offset: 4.0,
        dur: 2.0,
        pitch: 'B4',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.52, 2.6, 0.03),
      },
      { offset: 6.0, dur: 1.0, pitch: 'G#4', vel: 0.74 },
      { offset: 7.0, dur: 0.5, pitch: 'A4', vel: 0.76 },
      { offset: 7.5, dur: 0.5, pitch: 'B4', vel: 0.78 },
    ],
  },

  // Theme A (Bars 3-6, beats 16..48): Iconic Laputa melody C5-B4-C5-E5-B4 | E4-A4-G4-A4-C5-G4
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 1.5,
        pitch: 'C5',
        vel: 0.84,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.54, 2.6, 0.03),
      },
      { offset: 1.5, dur: 0.5, pitch: 'B4', vel: 0.78 },
      { offset: 2.0, dur: 1.0, pitch: 'C5', vel: 0.82, accomp: [n('E3', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'E5', vel: 0.86, accomp: [n('A3', 0.46, 1.8)] },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'B4',
        vel: 0.82,
        phraseEnd: true,
        accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.52, 2.8, 0.03),
      },
      { offset: 7.0, dur: 1.0, pitch: 'E4', vel: 0.74 },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 1.5,
        pitch: 'A4',
        vel: 0.82,
        accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.54, 2.6, 0.03),
      },
      { offset: 1.5, dur: 0.5, pitch: 'G4', vel: 0.76 },
      { offset: 2.0, dur: 1.0, pitch: 'A4', vel: 0.8, accomp: [n('C3', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'C5', vel: 0.84, accomp: [n('F3', 0.46, 1.8)] },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'G4',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.52, 2.8, 0.03),
      },
      { offset: 7.0, dur: 1.0, pitch: 'E4', vel: 0.74 },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 1.5,
        pitch: 'F4',
        vel: 0.8,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.54, 2.6, 0.03),
      },
      { offset: 1.5, dur: 0.5, pitch: 'E4', vel: 0.74 },
      { offset: 2.0, dur: 1.0, pitch: 'F4', vel: 0.8, accomp: [n('A2', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'C5', vel: 0.84, accomp: [n('D3', 0.46, 1.8)] },
      {
        offset: 4.0,
        dur: 2.0,
        pitch: 'E4',
        vel: 0.78,
        phraseEnd: true,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.52, 2.6, 0.03),
      },
      { offset: 6.0, dur: 1.0, pitch: 'C5', vel: 0.82, accomp: [n('A3', 0.46, 1.7)] },
      { offset: 7.0, dur: 1.0, pitch: 'C5', vel: 0.82 },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 1.5,
        pitch: 'B4',
        vel: 0.82,
        accomp: rolledChord(['B1', 'F#2', 'D3', 'A3'], 0.54, 2.6, 0.03),
      },
      { offset: 1.5, dur: 0.5, pitch: 'F#4', vel: 0.76 },
      { offset: 2.0, dur: 1.0, pitch: 'F#4', vel: 0.78, accomp: [n('D3', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'B4', vel: 0.82 },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'B4',
        vel: 0.84,
        phraseEnd: true,
        accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.54, 2.8, 0.03),
      },
      { offset: 7.0, dur: 0.5, pitch: 'A4', vel: 0.76 },
      { offset: 7.5, dur: 0.5, pitch: 'B4', vel: 0.78 },
    ],
  },

  // Theme A' (Bars 7-10, beats 48..80): Expressive repeat resolving warmly to Am
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 1.5,
        pitch: 'C5',
        vel: 0.86,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.6, 0.028),
      },
      { offset: 1.5, dur: 0.5, pitch: 'B4', vel: 0.8 },
      { offset: 2.0, dur: 1.0, pitch: 'C5', vel: 0.84, accomp: [n('E3', 0.46, 1.8)] },
      {
        offset: 3.0,
        dur: 1.0,
        pitch: 'E5',
        harmony: 'A4',
        emphasis: true,
        vel: 0.88,
        accomp: [n('A3', 0.48, 1.8)],
      },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'B4',
        vel: 0.84,
        phraseEnd: true,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.54, 2.8, 0.028),
      },
      { offset: 7.0, dur: 1.0, pitch: 'E4', vel: 0.74 },
    ],
  },
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 1.5,
        pitch: 'A4',
        vel: 0.84,
        accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.56, 2.6, 0.028),
      },
      { offset: 1.5, dur: 0.5, pitch: 'G4', vel: 0.76 },
      { offset: 2.0, dur: 1.0, pitch: 'A4', vel: 0.82, accomp: [n('C3', 0.46, 1.8)] },
      {
        offset: 3.0,
        dur: 1.0,
        pitch: 'C5',
        harmony: 'F4',
        emphasis: true,
        vel: 0.86,
        accomp: [n('F3', 0.48, 1.8)],
      },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'G4',
        vel: 0.82,
        phraseEnd: true,
        accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.54, 2.8, 0.028),
      },
      { offset: 7.0, dur: 1.0, pitch: 'E4', vel: 0.74 },
    ],
  },
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'F4',
        vel: 0.82,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.56, 2.4, 0.028),
      },
      { offset: 1.0, dur: 1.0, pitch: 'C5', vel: 0.84 },
      { offset: 2.0, dur: 1.0, pitch: 'B4', vel: 0.82, accomp: [n('D3', 0.46, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'C5', vel: 0.86 },
      {
        offset: 4.0,
        dur: 1.5,
        pitch: 'D5',
        vel: 0.88,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.5, 0.028),
      },
      { offset: 5.5, dur: 0.5, pitch: 'E5', vel: 0.86 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'C5',
        vel: 0.86,
        phraseEnd: true,
        accomp: [n('E3', 0.48, 2.2)],
      },
    ],
  },
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 0.5,
        pitch: 'C5',
        vel: 0.84,
        accomp: rolledChord(['D2', 'A2', 'F3'], 0.56, 2.4, 0.028),
      },
      { offset: 0.5, dur: 0.5, pitch: 'B4', vel: 0.82 },
      { offset: 1.0, dur: 1.0, pitch: 'A4', vel: 0.82 },
      {
        offset: 2.0,
        dur: 1.0,
        pitch: 'B4',
        vel: 0.84,
        accomp: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.4, 0.028),
      },
      { offset: 3.0, dur: 1.0, pitch: 'G#4', vel: 0.8 },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'A4',
        vel: 0.86,
        phraseEnd: true,
        accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.8, 0.028),
      },
      { offset: 7.0, dur: 0.5, pitch: 'C5', vel: 0.8 },
      { offset: 7.5, dur: 0.5, pitch: 'D5', vel: 0.82 },
    ],
  },

  // Chorus (Bars 11-14, beats 80..112): Soaring sky melody
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.5,
        pitch: 'E5',
        vel: 0.88,
        accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.58, 2.6, 0.026),
      },
      { offset: 1.5, dur: 0.5, pitch: 'D5', vel: 0.82 },
      { offset: 2.0, dur: 1.0, pitch: 'E5', vel: 0.88, accomp: [n('G3', 0.5, 1.8)] },
      {
        offset: 3.0,
        dur: 1.0,
        pitch: 'G5',
        harmony: 'C5',
        emphasis: true,
        vel: 0.92,
        accomp: [n('C4', 0.5, 1.8)],
      },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'D5',
        vel: 0.86,
        phraseEnd: true,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.56, 2.8, 0.026),
      },
      { offset: 7.0, dur: 1.0, pitch: 'G4', vel: 0.78 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.5,
        pitch: 'C5',
        vel: 0.86,
        accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.58, 2.6, 0.026),
      },
      { offset: 1.5, dur: 0.5, pitch: 'B4', vel: 0.8 },
      { offset: 2.0, dur: 1.0, pitch: 'C5', vel: 0.86, accomp: [n('A3', 0.5, 1.8)] },
      {
        offset: 3.0,
        dur: 1.0,
        pitch: 'E5',
        harmony: 'A4',
        emphasis: true,
        vel: 0.9,
        accomp: [n('C4', 0.5, 1.8)],
      },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'E5',
        vel: 0.88,
        phraseEnd: true,
        accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.8, 0.026),
      },
      { offset: 7.0, dur: 0.5, pitch: 'A4', vel: 0.78 },
      { offset: 7.5, dur: 0.5, pitch: 'B4', vel: 0.8 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'C5',
        vel: 0.88,
        accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.58, 2.5, 0.026),
      },
      { offset: 1.0, dur: 0.5, pitch: 'B4', vel: 0.82 },
      { offset: 1.5, dur: 0.5, pitch: 'C5', vel: 0.84 },
      { offset: 2.0, dur: 1.0, pitch: 'D5', vel: 0.88, accomp: [n('A3', 0.5, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'C5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 3.0,
        pitch: 'G4',
        vel: 0.84,
        phraseEnd: true,
        accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.56, 2.8, 0.028),
      },
      { offset: 7.0, dur: 1.0, pitch: 'G4', vel: 0.78 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'F5',
        harmony: 'A4',
        emphasis: true,
        vel: 0.9,
        accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.6, 2.5, 0.024),
      },
      { offset: 1.0, dur: 1.0, pitch: 'E5', vel: 0.86 },
      { offset: 2.0, dur: 1.0, pitch: 'D5', vel: 0.84, accomp: [n('C4', 0.48, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'C5', vel: 0.84 },
      {
        offset: 4.0,
        dur: 2.0,
        pitch: 'E5',
        vel: 0.88,
        phraseEnd: true,
        accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.56, 2.6, 0.028),
      },
      { offset: 6.0, dur: 1.0, pitch: 'D5', vel: 0.82, accomp: [n('B3', 0.46, 1.7)] },
      { offset: 7.0, dur: 1.0, pitch: 'C5', vel: 0.8 },
    ],
  },

  // Outro (Bars 15-16, beats 112..128): Serene ethereal resolution
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'E5',
        vel: 0.8,
        accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.5, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'C5', vel: 0.78 },
      { offset: 2.0, dur: 1.0, pitch: 'B4', vel: 0.76, accomp: [n('E3', 0.44, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'A4', vel: 0.76 },
      {
        offset: 4.0,
        dur: 1.0,
        pitch: 'C5',
        vel: 0.78,
        accomp: rolledChord(['F2', 'C3', 'A3'], 0.5, 2.5, 0.03),
      },
      { offset: 5.0, dur: 1.0, pitch: 'A4', vel: 0.76 },
      {
        offset: 6.0,
        dur: 2.0,
        pitch: 'F4',
        vel: 0.74,
        phraseEnd: true,
        accomp: [n('C3', 0.44, 2.2)],
      },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'A4',
        vel: 0.76,
        accomp: rolledChord(['D2', 'A2', 'F3'], 0.5, 2.4, 0.03),
      },
      { offset: 1.0, dur: 1.0, pitch: 'F4', vel: 0.74 },
      {
        offset: 2.0,
        dur: 1.0,
        pitch: 'G#4',
        vel: 0.76,
        accomp: rolledChord(['E2', 'B2', 'G#3'], 0.5, 2.4, 0.03),
      },
      { offset: 3.0, dur: 1.0, pitch: 'B4', vel: 0.78 },
      {
        offset: 4.0,
        dur: 3.5,
        pitch: 'A4',
        vel: 0.84,
        phraseEnd: true,
        emphasis: true,
        accomp: [
          ...rolledChord(['A2', 'E3', 'A3', 'C4', 'E4'], 0.54, 3.6, 0.034),
          n('A4', 0.64, 3.5, 0.17),
          n('C5', 0.68, 3.5, 0.205),
          n('E5', 0.72, 3.6, 0.24),
        ],
      },
    ],
  },
];

// ============================================================================
// 6. Always With Me（永远同在）— 木村弓 · 千与千寻
// 3/4 Waltz (6.0 beats/bar) | BPM: 92 | Music-box C5-D5-E5-C5-G5-E5-D5-G5-D5-C5-A4
// Sections: Intro (0) | Verse 1 (12) | Chorus (60) | Outro (108) -> 132.0
// ============================================================================
const ALWAYS_WITH_ME_BARS: BarSpec[] = [
  // Intro (Bars 1-2, beats 0..12): Gentle music-box 3/4 waltz + C5-D5-E5-C5 pickup
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'G5',
        vel: 0.78,
        accomp: rolledChord(['C3', 'G3', 'E4'], 0.5, 2.8, 0.03),
      },
      { offset: 2.0, dur: 2.0, pitch: 'E5', vel: 0.76, accomp: [n('G3', 0.44, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'C5', vel: 0.74 },
    ],
  },
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.78,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.8, 0.03),
      },
      { offset: 2.0, dur: 1.0, pitch: 'C5', vel: 0.76 },
      { offset: 3.0, dur: 1.0, pitch: 'D5', vel: 0.78 },
      { offset: 4.0, dur: 1.0, pitch: 'E5', vel: 0.8 },
      { offset: 5.0, dur: 1.0, pitch: 'C5', vel: 0.78 },
    ],
  },

  // Verse 1 (Bars 3-10, beats 12..60): Iconic Spirited Away waltz (C-G-Am-Em-F-C-Dm-G)
  {
    section: 'Verse 1',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'G5',
        vel: 0.86,
        accomp: rolledChord(['C3', 'G3', 'E4'], 0.54, 2.8, 0.028),
      },
      { offset: 2.0, dur: 2.0, pitch: 'E5', vel: 0.82, accomp: [n('G3', 0.45, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'D5', vel: 0.8 },
    ],
  },
  {
    section: 'Verse 1',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'G5',
        vel: 0.86,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.8, 0.028),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.82, accomp: [n('G3', 0.45, 1.9)] },
      { offset: 4.0, dur: 1.0, pitch: 'C5', vel: 0.78 },
      { offset: 5.0, dur: 1.0, pitch: 'A4', vel: 0.76 },
    ],
  },
  {
    section: 'Verse 1',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'E5',
        vel: 0.84,
        accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.8, 0.028),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.82, accomp: [n('E3', 0.45, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'C5', vel: 0.8, phraseEnd: true },
    ],
  },
  {
    section: 'Verse 1',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'B4',
        vel: 0.8,
        accomp: rolledChord(['E2', 'B2', 'G3'], 0.52, 2.8, 0.028),
      },
      { offset: 2.0, dur: 1.0, pitch: 'A4', vel: 0.76, accomp: [n('B2', 0.44, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'B4', vel: 0.78 },
      { offset: 4.0, dur: 2.0, pitch: 'C5', vel: 0.8 },
    ],
  },
  {
    section: 'Verse 1',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'C5',
        vel: 0.84,
        accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.8, 0.028),
      },
      { offset: 2.0, dur: 1.0, pitch: 'B4', vel: 0.8, accomp: [n('C3', 0.45, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'A4', vel: 0.78 },
      { offset: 4.0, dur: 2.0, pitch: 'G4', vel: 0.78 },
    ],
  },
  {
    section: 'Verse 1',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'A4',
        vel: 0.8,
        accomp: rolledChord(['C3', 'G3', 'E4'], 0.54, 2.8, 0.028),
      },
      { offset: 2.0, dur: 1.0, pitch: 'B4', vel: 0.8, accomp: [n('G3', 0.45, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'C5', vel: 0.82 },
      { offset: 4.0, dur: 2.0, pitch: 'D5', vel: 0.84 },
    ],
  },
  {
    section: 'Verse 1',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'E5',
        harmony: 'C5',
        emphasis: true,
        vel: 0.86,
        accomp: rolledChord(['D2', 'A2', 'F3'], 0.54, 2.8, 0.028),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.82, accomp: [n('A2', 0.45, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'C5', vel: 0.82 },
    ],
  },
  {
    section: 'Verse 1',
    events: [
      {
        offset: 0.0,
        dur: 3.0,
        pitch: 'D5',
        vel: 0.84,
        phraseEnd: true,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.54, 3.0, 0.028),
      },
      { offset: 3.0, dur: 1.0, pitch: 'G4', vel: 0.76 },
      { offset: 4.0, dur: 1.0, pitch: 'E5', vel: 0.82 },
      { offset: 5.0, dur: 1.0, pitch: 'F5', vel: 0.84 },
    ],
  },

  // Chorus (Bars 11-18, beats 60..108): Joyful soaring waltz lift
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'G5',
        harmony: 'E5',
        emphasis: true,
        vel: 0.9,
        accomp: rolledChord(['C3', 'G3', 'E4'], 0.58, 2.8, 0.026),
      },
      { offset: 2.0, dur: 2.0, pitch: 'G5', vel: 0.86, accomp: [n('G3', 0.48, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'G5', vel: 0.86 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'G5',
        vel: 0.88,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.8, 0.026),
      },
      { offset: 2.0, dur: 1.0, pitch: 'A5', vel: 0.88, accomp: [n('D3', 0.48, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'G5', vel: 0.86 },
      { offset: 4.0, dur: 1.0, pitch: 'F5', vel: 0.84 },
      { offset: 5.0, dur: 1.0, pitch: 'E5', vel: 0.82 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'D5',
        harmony: 'A4',
        emphasis: true,
        vel: 0.86,
        accomp: rolledChord(['A2', 'E3', 'C4'], 0.56, 2.8, 0.026),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.84, accomp: [n('E3', 0.48, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'D5', vel: 0.84 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.86,
        accomp: rolledChord(['E2', 'B2', 'G3'], 0.56, 2.8, 0.026),
      },
      { offset: 2.0, dur: 1.0, pitch: 'E5', vel: 0.86, accomp: [n('B2', 0.48, 1.8)] },
      { offset: 3.0, dur: 1.0, pitch: 'D5', vel: 0.84 },
      { offset: 4.0, dur: 1.0, pitch: 'C5', vel: 0.82 },
      { offset: 5.0, dur: 1.0, pitch: 'B4', vel: 0.8 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'C5',
        harmony: 'A4',
        emphasis: true,
        vel: 0.88,
        accomp: rolledChord(['F2', 'C3', 'A3'], 0.58, 2.8, 0.026),
      },
      { offset: 2.0, dur: 2.0, pitch: 'A4', vel: 0.82, accomp: [n('C3', 0.46, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'A4', vel: 0.82, phraseEnd: true },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'B4',
        vel: 0.84,
        accomp: rolledChord(['C3', 'G3', 'E4'], 0.58, 2.8, 0.026),
      },
      { offset: 2.0, dur: 2.0, pitch: 'C5', vel: 0.86, accomp: [n('G3', 0.48, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'D5', vel: 0.88 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'E5',
        harmony: 'C5',
        emphasis: true,
        vel: 0.9,
        accomp: rolledChord(['D2', 'A2', 'F3'], 0.58, 2.8, 0.026),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.86, accomp: [n('A2', 0.48, 1.9)] },
      { offset: 4.0, dur: 1.0, pitch: 'C5', vel: 0.84 },
      { offset: 5.0, dur: 1.0, pitch: 'D5', vel: 0.86 },
    ],
  },
  {
    section: 'Chorus',
    events: [
      {
        offset: 0.0,
        dur: 3.0,
        pitch: 'D5',
        vel: 0.86,
        phraseEnd: true,
        accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.58, 3.0, 0.026),
      },
      { offset: 3.0, dur: 1.0, pitch: 'G4', vel: 0.78 },
      { offset: 4.0, dur: 1.0, pitch: 'C5', vel: 0.82 },
      { offset: 5.0, dur: 1.0, pitch: 'D5', vel: 0.84 },
    ],
  },

  // Outro (Bars 19-22, beats 108..132): Warm music-box finale
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'E5',
        harmony: 'C5',
        emphasis: true,
        vel: 0.86,
        accomp: rolledChord(['C3', 'G3', 'E4'], 0.54, 2.8, 0.028),
      },
      { offset: 2.0, dur: 2.0, pitch: 'G5', vel: 0.86, accomp: [n('G3', 0.46, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'E5', vel: 0.82 },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.82,
        accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.8, 0.028),
      },
      { offset: 2.0, dur: 2.0, pitch: 'C5', vel: 0.8, accomp: [n('C3', 0.46, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'A4', vel: 0.78, phraseEnd: true },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'B4',
        vel: 0.8,
        accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.8, 0.03),
      },
      { offset: 2.0, dur: 2.0, pitch: 'C5', vel: 0.82, accomp: [n('D3', 0.46, 1.9)] },
      { offset: 4.0, dur: 2.0, pitch: 'D5', vel: 0.84 },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'C5',
        vel: 0.82,
        accomp: [
          ...rolledChord(['C3', 'G3', 'C4', 'E4', 'G4'], 0.54, 3.8, 0.032),
          n('C5', 0.64, 3.6, 0.16),
          n('E5', 0.68, 3.6, 0.195),
          n('G5', 0.72, 3.8, 0.23),
        ],
      },
      { offset: 1.0, dur: 1.0, pitch: 'E5', vel: 0.84 },
      {
        offset: 2.0,
        dur: 3.5,
        pitch: 'C6',
        vel: 0.88,
        phraseEnd: true,
        emphasis: true,
        accomp: [n('G4', 0.54, 3.5)],
      },
    ],
  },
];

// ============================================================================
// 7. Gymnopédie No. 1（裸体歌舞第一号）— Erik Satie · 萨蒂
// 3/4 Waltz (6.0 beats/bar) | Key: D Major | BPM: 70
// Alternating Gmaj7 (6 beats) / Dmaj7 (6 beats) + Satie's F#5-A5-G5-F#5-C#5-B4-C#5-D5-A4
// Sections: Intro (0) | Theme A (12) | Theme A' (36) | Theme B (60) | Outro (84) -> 108.0
// ============================================================================
const GYMNOPEDIE_1_BARS: BarSpec[] = [
  // Intro (Bars 1-2, beats 0..12): Signature dreamy alternating Gmaj7 / Dmaj7 waltz
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'B4',
        vel: 0.7,
        accomp: rolledChord(['G2', 'B3', 'D4', 'F#4'], 0.48, 3.2, 0.042),
      },
      { offset: 2.0, dur: 2.0, pitch: 'F#5', vel: 0.74, accomp: [n('D4', 0.42, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'D5', vel: 0.72 },
    ],
  },
  {
    section: 'Intro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'A4',
        vel: 0.7,
        accomp: rolledChord(['D2', 'A3', 'C#4', 'F#4'], 0.48, 3.2, 0.042),
      },
      { offset: 2.0, dur: 2.0, pitch: 'F#5', vel: 0.74, accomp: [n('C#4', 0.42, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'C#5', vel: 0.72, phraseEnd: true },
    ],
  },

  // Theme A (Bars 3-6, beats 12..36): Iconic floating Satie melody
  // F#5 - A5 - G5 | F#5 - C#5 - B4 | C#5 - D5 - A4 | F#4---
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'F#5',
        vel: 0.78,
        accomp: rolledChord(['G2', 'B3', 'D4', 'F#4'], 0.5, 3.2, 0.04),
      },
      { offset: 2.0, dur: 2.0, pitch: 'A5', vel: 0.82, accomp: [n('D4', 0.44, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'G5', vel: 0.78 },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'F#5',
        vel: 0.78,
        accomp: rolledChord(['D2', 'A3', 'C#4', 'F#4'], 0.5, 3.2, 0.04),
      },
      { offset: 2.0, dur: 2.0, pitch: 'C#5', vel: 0.76, accomp: [n('A3', 0.44, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'B4', vel: 0.74, phraseEnd: true },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'C#5',
        vel: 0.76,
        accomp: rolledChord(['G2', 'B3', 'D4', 'F#4'], 0.5, 3.2, 0.04),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.78, accomp: [n('B3', 0.44, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'A4', vel: 0.74 },
    ],
  },
  {
    section: 'Theme A',
    events: [
      {
        offset: 0.0,
        dur: 3.0,
        pitch: 'F#4',
        vel: 0.78,
        phraseEnd: true,
        accomp: rolledChord(['D2', 'A3', 'C#4', 'F#4'], 0.5, 3.4, 0.04),
      },
      { offset: 3.0, dur: 1.0, pitch: 'A4', vel: 0.72 },
      { offset: 4.0, dur: 2.0, pitch: 'D5', vel: 0.74 },
    ],
  },

  // Theme A' (Bars 7-10, beats 36..60): Second statement rising to C#5 -> F#5
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'F#5',
        harmony: 'B4',
        emphasis: true,
        vel: 0.82,
        accomp: rolledChord(['G2', 'B3', 'D4', 'F#4'], 0.52, 3.2, 0.038),
      },
      { offset: 2.0, dur: 2.0, pitch: 'A5', vel: 0.84, accomp: [n('D4', 0.46, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'G5', vel: 0.8 },
    ],
  },
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'F#5',
        vel: 0.8,
        accomp: rolledChord(['D2', 'A3', 'C#4', 'F#4'], 0.52, 3.2, 0.038),
      },
      { offset: 2.0, dur: 2.0, pitch: 'C#5', vel: 0.78, accomp: [n('A3', 0.46, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'B4', vel: 0.76 },
    ],
  },
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'C#5',
        vel: 0.78,
        accomp: rolledChord(['G2', 'B3', 'D4', 'F#4'], 0.52, 3.2, 0.038),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.8, accomp: [n('B3', 0.46, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'A4', vel: 0.76 },
    ],
  },
  {
    section: "Theme A'",
    events: [
      {
        offset: 0.0,
        dur: 3.0,
        pitch: 'C#5',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['F#2', 'C#3', 'A3', 'C#4'], 0.5, 3.4, 0.04),
      },
      { offset: 3.0, dur: 1.0, pitch: 'E5', vel: 0.78 },
      {
        offset: 4.0,
        dur: 2.0,
        pitch: 'F#5',
        vel: 0.82,
        phraseEnd: true,
        accomp: [n('B3', 0.46, 2.4)],
      },
    ],
  },

  // Theme B (Bars 11-14, beats 60..84): Poetic modal ascending sigh
  {
    section: 'Theme B',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'E4',
        vel: 0.74,
        accomp: rolledChord(['E2', 'B3', 'E4', 'G4'], 0.5, 3.2, 0.04),
      },
      { offset: 2.0, dur: 2.0, pitch: 'G4', vel: 0.76, accomp: [n('B3', 0.44, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'B4', vel: 0.78 },
    ],
  },
  {
    section: 'Theme B',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'D5',
        vel: 0.8,
        accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.5, 3.2, 0.04),
      },
      { offset: 2.0, dur: 2.0, pitch: 'C#5', vel: 0.78, accomp: [n('G3', 0.44, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'B4', vel: 0.76, phraseEnd: true },
    ],
  },
  {
    section: 'Theme B',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'D5',
        harmony: 'F#4',
        emphasis: true,
        vel: 0.82,
        accomp: rolledChord(['D2', 'A3', 'D4', 'F#4'], 0.52, 3.2, 0.038),
      },
      { offset: 2.0, dur: 2.0, pitch: 'E5', vel: 0.82, accomp: [n('A3', 0.46, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'F#5', vel: 0.84 },
    ],
  },
  {
    section: 'Theme B',
    events: [
      {
        offset: 0.0,
        dur: 3.0,
        pitch: 'D5',
        vel: 0.8,
        phraseEnd: true,
        accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.5, 3.4, 0.04),
      },
      { offset: 3.0, dur: 1.0, pitch: 'C#5', vel: 0.76 },
      { offset: 4.0, dur: 2.0, pitch: 'B4', vel: 0.76 },
    ],
  },

  // Outro (Bars 15-18, beats 84..108): Serene return & peaceful Dmaj7 resolution
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'F#5',
        harmony: 'B4',
        emphasis: true,
        vel: 0.78,
        accomp: rolledChord(['G2', 'B3', 'D4', 'F#4'], 0.48, 3.2, 0.042),
      },
      { offset: 2.0, dur: 2.0, pitch: 'A5', vel: 0.8, accomp: [n('D4', 0.44, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'G5', vel: 0.76 },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'F#5',
        vel: 0.76,
        accomp: rolledChord(['D2', 'A3', 'C#4', 'F#4'], 0.48, 3.2, 0.042),
      },
      { offset: 2.0, dur: 2.0, pitch: 'C#5', vel: 0.74, accomp: [n('A3', 0.44, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'B4', vel: 0.72, phraseEnd: true },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 2.0,
        pitch: 'C#5',
        vel: 0.74,
        accomp: rolledChord(['G2', 'B3', 'D4', 'F#4'], 0.48, 3.2, 0.042),
      },
      { offset: 2.0, dur: 2.0, pitch: 'D5', vel: 0.76, accomp: [n('B3', 0.44, 2.4)] },
      { offset: 4.0, dur: 2.0, pitch: 'A4', vel: 0.72 },
    ],
  },
  {
    section: 'Outro',
    events: [
      {
        offset: 0.0,
        dur: 1.0,
        pitch: 'A4',
        vel: 0.76,
        accomp: [
          ...rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.5, 3.8, 0.036),
          n('C#4', 0.58, 3.6, 0.18),
          n('F#4', 0.64, 3.6, 0.215),
          n('A4', 0.68, 3.8, 0.25),
        ],
      },
      { offset: 1.0, dur: 1.0, pitch: 'C#5', vel: 0.78 },
      {
        offset: 2.0,
        dur: 3.5,
        pitch: 'F#5',
        vel: 0.82,
        phraseEnd: true,
        emphasis: true,
        accomp: [n('D4', 0.5, 3.6)],
      },
    ],
  },
];

// ============================================================================
// Exported Pure Music Extra Songs (7 Iconic Piano Classics)
// ============================================================================
export const canonInD: SongDefinition = createPureMusicSong(
  {
    id: 'canon-in-d',
    tag: '古典名曲',
    title: 'Canon in D',
    subtitle: 'D大调卡农',
    artist: 'Pachelbel · 帕赫贝尔',
    bpm: 80,
    baseBeatsPerSecond: 2.67,
    difficulty: 'medium',
    difficultyLabel: '经典古典',
    previewRange: { startBeat: 0, endBeat: 16 },
    themeColors: {
      primary: '#D97706',
      secondary: '#B45309',
      accent: '#FBBF24',
    },
  },
  8,
  CANON_IN_D_BARS
);

export const kissTheRain: SongDefinition = createPureMusicSong(
  {
    id: 'kiss-the-rain',
    tag: '治愈钢琴',
    title: 'Kiss The Rain',
    subtitle: '雨的印记',
    artist: 'Yiruma · 李闰珉',
    bpm: 74,
    baseBeatsPerSecond: 2.47,
    difficulty: 'medium',
    difficultyLabel: '温柔雨韵',
    previewRange: { startBeat: 0, endBeat: 16 },
    themeColors: {
      primary: '#0EA5E9',
      secondary: '#0284C7',
      accent: '#7DD3FC',
    },
  },
  8,
  KISS_THE_RAIN_BARS
);

export const mariageDamour: SongDefinition = createPureMusicSong(
  {
    id: 'mariage-damour',
    tag: '浪漫经典',
    title: "Mariage d'Amour",
    subtitle: '梦中的婚礼',
    artist: 'Richard Clayderman · 克莱德曼',
    bpm: 88,
    baseBeatsPerSecond: 2.93,
    difficulty: 'hard',
    difficultyLabel: '浪漫华丽',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#EC4899',
      secondary: '#BE185D',
      accent: '#F9A8D4',
    },
  },
  8,
  MARIAGE_DAMOUR_BARS
);

export const summerHisaishi: SongDefinition = createPureMusicSong(
  {
    id: 'summer-hisaishi',
    tag: '电影原声',
    title: 'Summer',
    subtitle: '菊次郎的夏天',
    artist: '久石让 · Joe Hisaishi',
    bpm: 108,
    baseBeatsPerSecond: 3.1,
    difficulty: 'medium',
    difficultyLabel: '明快夏日',
    previewRange: { startBeat: 0, endBeat: 16 },
    themeColors: {
      primary: '#10B981',
      secondary: '#059669',
      accent: '#6EE7B7',
    },
  },
  8,
  SUMMER_HISAISHI_BARS
);

export const carryingYou: SongDefinition = createPureMusicSong(
  {
    id: 'carrying-you',
    tag: '动漫经典',
    title: 'Carrying You',
    subtitle: '天空之城',
    artist: '久石让 · Joe Hisaishi',
    bpm: 80,
    baseBeatsPerSecond: 2.67,
    difficulty: 'easy',
    difficultyLabel: '空灵治愈',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#6366F1',
      secondary: '#4338CA',
      accent: '#A5B4FC',
    },
  },
  8,
  CARRYING_YOU_BARS
);

export const alwaysWithMe: SongDefinition = createPureMusicSong(
  {
    id: 'always-with-me',
    tag: '治愈轻音',
    title: 'Always With Me',
    subtitle: '永远同在',
    artist: '木村弓 · 千与千寻',
    bpm: 92,
    baseBeatsPerSecond: 2.55,
    difficulty: 'easy',
    difficultyLabel: '温暖童话',
    previewRange: { startBeat: 6, endBeat: 24 },
    themeColors: {
      primary: '#F59E0B',
      secondary: '#D97706',
      accent: '#FDE68A',
    },
    minHoldDuration: 2.2,
  },
  6,
  ALWAYS_WITH_ME_BARS
);

export const gymnopedie1: SongDefinition = createPureMusicSong(
  {
    id: 'gymnopedie-1',
    tag: '极简助眠',
    title: 'Gymnopédie No. 1',
    subtitle: '裸体歌舞第一号',
    artist: 'Erik Satie · 萨蒂',
    bpm: 70,
    baseBeatsPerSecond: 2.2,
    difficulty: 'easy',
    difficultyLabel: '静谧舒缓',
    previewRange: { startBeat: 12, endBeat: 36 },
    themeColors: {
      primary: '#8B5CF6',
      secondary: '#6D28D9',
      accent: '#DDD6FE',
    },
    minHoldDuration: 2.2,
  },
  6,
  GYMNOPEDIE_1_BARS
);

export const PURE_MUSIC_EXTRA_SONGS: SongDefinition[] = [
  canonInD,
  kissTheRain,
  mariageDamour,
  summerHisaishi,
  carryingYou,
  alwaysWithMe,
  gymnopedie1,
];
