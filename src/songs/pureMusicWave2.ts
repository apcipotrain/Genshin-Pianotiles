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
  duration = 2.3,
  stepDelay = 0.028
): PianoNoteSpec[] {
  return pitches.map((pitch, idx) =>
    n(pitch, Math.max(0.34, velocity - idx * 0.02), duration, idx * stepDelay)
  );
}

interface ScoreStep {
  pitch: string;
  dur: number;
  /** Optional explicit advance in beats (defaults to `dur`) */
  step?: number;
  harmony?: string;
  accomp?: PianoNoteSpec[];
  vel?: number;
  phraseEnd?: boolean;
  emphasis?: boolean;
  section?: string;
}

/**
 * Converts a sequential bar-aligned list of musical notes/chords into strictly ordered
 * `RawMusicEvent[]` with exact 0.5-beat quantization and zero accidental drift.
 */
function buildRawScore(steps: readonly ScoreStep[]): RawMusicEvent[] {
  const events: RawMusicEvent[] = [];
  let beat = 0;

  for (const item of steps) {
    const roundedBeat = Math.round(beat * 4) / 4;
    const ev: RawMusicEvent = {
      beat: roundedBeat,
      durationBeats: item.dur,
      melodyPitch: item.pitch,
      velocity: item.vel ?? 0.8,
      section: item.section,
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
    beat += item.step ?? item.dur;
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
  steps: readonly ScoreStep[]
): SongDefinition {
  const rawScore = buildRawScore(steps);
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
    baseBeatsPerSecond:
      generated.tempoModel?.naturalGridBps ?? meta.baseBeatsPerSecond,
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
// 1. Clair de Lune（月光）— Debussy · 德彪西
// Key: Db Major | Meter: 6.0 beats/bar (20 bars = 120.0 beats)
// Sections: 0 (Theme A) | 24 (Theme A2) | 48 (Tempo Rubato) | 72 (Un Poco Mosso) | 96 (Coda)
// ============================================================================
const CLAIR_DE_LUNE_STEPS: ScoreStep[] = [
  // ---- Theme A (Bars 1-4, beats 0.0 .. 24.0) ----
  // Bar 1 (0..6): Iconic F5 - Db5 - Eb5 - Db5 - C5
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.8,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3', 'Ab3'], 0.48, 2.9, 0.036),
    section: 'Theme A',
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.75, section: 'Theme A' },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.77,
    accomp: rolledChord(['C3', 'Ab3', 'Eb4'], 0.44, 2.3, 0.028),
    section: 'Theme A',
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.75, section: 'Theme A' },
  { pitch: 'C5', dur: 1.0, vel: 0.75, section: 'Theme A' },

  // Bar 2 (6..12): Bb4 - C5 - Bb4 - Ab4
  {
    pitch: 'Bb4',
    dur: 1.0,
    vel: 0.74,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3', 'Db4'], 0.44, 2.3, 0.028),
    section: 'Theme A',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.75, section: 'Theme A' },
  { pitch: 'Bb4', dur: 1.0, vel: 0.73, section: 'Theme A' },
  {
    pitch: 'Ab4',
    dur: 3.0,
    vel: 0.77,
    phraseEnd: true,
    accomp: rolledChord(['Gb2', 'Db3', 'Gb3', 'Bb3'], 0.46, 2.8, 0.032),
    section: 'Theme A',
  },

  // Bar 3 (12..18): Gentle descending sigh Bb4 - Ab4 - Gb4 - F4 - Gb4 - F4
  {
    pitch: 'Bb4',
    dur: 1.0,
    vel: 0.75,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.44, 2.2, 0.028),
    section: 'Theme A',
  },
  { pitch: 'Ab4', dur: 1.0, vel: 0.73, section: 'Theme A' },
  { pitch: 'Gb4', dur: 1.0, vel: 0.72, section: 'Theme A' },
  {
    pitch: 'F4',
    dur: 1.0,
    vel: 0.72,
    accomp: rolledChord(['F2', 'Db3', 'Ab3'], 0.44, 2.2, 0.028),
    section: 'Theme A',
  },
  { pitch: 'Gb4', dur: 1.0, vel: 0.73, section: 'Theme A' },
  { pitch: 'F4', dur: 1.0, vel: 0.71, section: 'Theme A' },

  // Bar 4 (18..24): Eb4 - F4 - Ab4 dominant hover
  {
    pitch: 'Eb4',
    dur: 2.0,
    vel: 0.74,
    accomp: rolledChord(['Eb2', 'Bb2', 'Gb3', 'Bb3'], 0.45, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'F4', dur: 1.0, vel: 0.73, section: 'Theme A' },
  {
    pitch: 'Ab4',
    dur: 3.0,
    vel: 0.76,
    phraseEnd: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Gb3', 'C4'], 0.46, 2.9, 0.034),
    section: 'Theme A',
  },

  // ---- Theme A2 (Bars 5-8, beats 24.0 .. 48.0): Rising Moonbeam ----
  // Bar 5 (24..30)
  {
    pitch: 'Db5',
    dur: 2.0,
    vel: 0.79,
    accomp: rolledChord(['Db2', 'Ab2', 'F3', 'Ab3'], 0.48, 2.7, 0.032),
    section: 'Theme A2',
  },
  { pitch: 'Bb4', dur: 1.0, vel: 0.75, section: 'Theme A2' },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.77,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3'], 0.45, 2.2, 0.028),
    section: 'Theme A2',
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.78, section: 'Theme A2' },
  { pitch: 'Eb5', dur: 1.0, vel: 0.8, section: 'Theme A2' },

  // Bar 6 (30..36)
  {
    pitch: 'F5',
    dur: 3.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['F2', 'C3', 'Ab3', 'Db4'], 0.48, 2.8, 0.032),
    section: 'Theme A2',
  },
  {
    pitch: 'Gb5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['Eb2', 'Bb2', 'Gb3', 'Bb3'], 0.46, 2.3, 0.028),
    section: 'Theme A2',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.79, section: 'Theme A2' },
  { pitch: 'Eb5', dur: 1.0, vel: 0.78, section: 'Theme A2' },

  // Bar 7 (36..42)
  {
    pitch: 'Db5',
    dur: 2.0,
    vel: 0.78,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3', 'Db4'], 0.46, 2.5, 0.03),
    section: 'Theme A2',
  },
  { pitch: 'Eb5', dur: 1.0, vel: 0.78, section: 'Theme A2' },
  {
    pitch: 'Db5',
    dur: 1.0,
    vel: 0.77,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.45, 2.2, 0.028),
    section: 'Theme A2',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.76, section: 'Theme A2' },
  { pitch: 'Bb4', dur: 1.0, vel: 0.75, section: 'Theme A2' },

  // Bar 8 (42..48)
  {
    pitch: 'C5',
    dur: 3.0,
    vel: 0.78,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.48, 2.8, 0.032),
    section: 'Theme A2',
  },
  {
    pitch: 'Ab4',
    dur: 3.0,
    vel: 0.76,
    phraseEnd: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Gb3', 'C4'], 0.46, 2.8, 0.032),
    section: 'Theme A2',
  },

  // ---- Tempo Rubato (Bars 9-12, beats 48.0 .. 72.0): Luminous Chordal Arches ----
  // Bar 9 (48..54)
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.84,
    harmony: 'Db5',
    emphasis: true,
    accomp: rolledChord(['Db2', 'Ab2', 'F3', 'Ab3'], 0.52, 2.5, 0.03),
    section: 'Tempo Rubato',
  },
  { pitch: 'Ab5', dur: 1.0, vel: 0.83, section: 'Tempo Rubato' },
  { pitch: 'Gb5', dur: 1.0, vel: 0.81, section: 'Tempo Rubato' },
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.82,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.48, 2.5, 0.028),
    section: 'Tempo Rubato',
  },
  { pitch: 'Eb5', dur: 1.0, vel: 0.79, section: 'Tempo Rubato' },

  // Bar 10 (54..60)
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.82,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3', 'Db4'], 0.5, 2.6, 0.03),
    section: 'Tempo Rubato',
  },
  { pitch: 'Eb5', dur: 1.0, vel: 0.79, section: 'Tempo Rubato' },
  {
    pitch: 'Db5',
    dur: 3.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['Gb2', 'Db3', 'Gb3', 'Bb3'], 0.48, 2.8, 0.03),
    section: 'Tempo Rubato',
  },

  // Bar 11 (60..66)
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['Eb2', 'Bb2', 'Gb3'], 0.46, 2.2, 0.026),
    section: 'Tempo Rubato',
  },
  { pitch: 'Gb5', dur: 1.0, vel: 0.82, section: 'Tempo Rubato' },
  { pitch: 'F5', dur: 1.0, vel: 0.8, section: 'Tempo Rubato' },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.83,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3'], 0.5, 2.4, 0.028),
    section: 'Tempo Rubato',
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.78, section: 'Tempo Rubato' },
  { pitch: 'C5', dur: 1.0, vel: 0.77, section: 'Tempo Rubato' },

  // Bar 12 (66..72)
  {
    pitch: 'Bb4',
    dur: 2.0,
    vel: 0.77,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.46, 2.4, 0.028),
    section: 'Tempo Rubato',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.76, section: 'Tempo Rubato' },
  {
    pitch: 'Ab4',
    dur: 3.0,
    vel: 0.78,
    phraseEnd: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Gb3', 'C4'], 0.48, 2.8, 0.032),
    section: 'Tempo Rubato',
  },

  // ---- Un Poco Mosso (Bars 13-16, beats 72.0 .. 96.0): Rippling Silver Arpeggios ----
  // Bar 13 (72..78)
  {
    pitch: 'F5',
    dur: 0.5,
    vel: 0.81,
    accomp: rolledChord(['Db2', 'Ab2', 'F3'], 0.5, 2.4, 0.024),
    section: 'Un Poco Mosso',
  },
  { pitch: 'Ab5', dur: 0.5, vel: 0.83, section: 'Un Poco Mosso' },
  { pitch: 'Db6', dur: 1.0, vel: 0.87, section: 'Un Poco Mosso' },
  { pitch: 'Bb5', dur: 0.5, vel: 0.83, section: 'Un Poco Mosso' },
  { pitch: 'Ab5', dur: 0.5, vel: 0.81, section: 'Un Poco Mosso' },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['Bb2', 'F3', 'Db4'], 0.48, 2.3, 0.024),
    section: 'Un Poco Mosso',
  },
  { pitch: 'Eb5', dur: 0.5, vel: 0.8, section: 'Un Poco Mosso' },
  { pitch: 'Db5', dur: 0.5, vel: 0.79, section: 'Un Poco Mosso' },
  { pitch: 'F5', dur: 1.0, vel: 0.82, section: 'Un Poco Mosso' },

  // Bar 14 (78..84)
  {
    pitch: 'Gb5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.5, 2.4, 0.026),
    section: 'Un Poco Mosso',
  },
  { pitch: 'Bb5', dur: 1.0, vel: 0.85, section: 'Un Poco Mosso' },
  { pitch: 'Ab5', dur: 1.0, vel: 0.84, section: 'Un Poco Mosso' },
  {
    pitch: 'Db6',
    dur: 1.0,
    vel: 0.89,
    harmony: 'F5',
    emphasis: true,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3'], 0.54, 2.6, 0.028),
    section: 'Un Poco Mosso',
  },
  { pitch: 'C6', dur: 1.0, vel: 0.86, section: 'Un Poco Mosso' },
  { pitch: 'Bb5', dur: 1.0, vel: 0.85, section: 'Un Poco Mosso' },

  // Bar 15 (84..90)
  {
    pitch: 'Bb5',
    dur: 1.0,
    vel: 0.87,
    harmony: 'Db5',
    emphasis: true,
    accomp: rolledChord(['Gb2', 'Db3', 'Gb3', 'Bb3'], 0.52, 2.5, 0.028),
    section: 'Un Poco Mosso',
  },
  { pitch: 'Ab5', dur: 1.0, vel: 0.84, section: 'Un Poco Mosso' },
  { pitch: 'Gb5', dur: 1.0, vel: 0.82, section: 'Un Poco Mosso' },
  {
    pitch: 'F5',
    dur: 0.5,
    vel: 0.81,
    accomp: rolledChord(['F2', 'C3', 'Ab3', 'Db4'], 0.5, 2.4, 0.026),
    section: 'Un Poco Mosso',
  },
  { pitch: 'Eb5', dur: 0.5, vel: 0.79, section: 'Un Poco Mosso' },
  { pitch: 'Db5', dur: 1.0, vel: 0.8, section: 'Un Poco Mosso' },
  { pitch: 'F5', dur: 1.0, vel: 0.82, section: 'Un Poco Mosso' },

  // Bar 16 (90..96)
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.86,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.52, 2.5, 0.028),
    section: 'Un Poco Mosso',
  },
  { pitch: 'Gb5', dur: 1.0, vel: 0.82, section: 'Un Poco Mosso' },
  { pitch: 'F5', dur: 1.0, vel: 0.8, section: 'Un Poco Mosso' },
  {
    pitch: 'Eb5',
    dur: 3.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Gb3', 'C4'], 0.48, 2.8, 0.032),
    section: 'Un Poco Mosso',
  },

  // ---- Coda (Bars 17-20, beats 96.0 .. 120.0): Calmato Moonlit Resolution ----
  // Bar 17 (96..102)
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.79,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3'], 0.48, 2.8, 0.034),
    section: 'Coda',
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.75, section: 'Coda' },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.75,
    accomp: rolledChord(['C3', 'Ab3', 'Eb4'], 0.44, 2.2, 0.028),
    section: 'Coda',
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.74, section: 'Coda' },
  { pitch: 'C5', dur: 1.0, vel: 0.73, section: 'Coda' },

  // Bar 18 (102..108)
  {
    pitch: 'Bb4',
    dur: 2.0,
    vel: 0.73,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3'], 0.44, 2.4, 0.03),
    section: 'Coda',
  },
  { pitch: 'Ab4', dur: 1.0, vel: 0.72, section: 'Coda' },
  {
    pitch: 'Gb4',
    dur: 2.0,
    vel: 0.72,
    accomp: rolledChord(['Gb2', 'Db3', 'Gb3', 'Bb3'], 0.44, 2.5, 0.03),
    section: 'Coda',
  },
  { pitch: 'Ab4', dur: 1.0, vel: 0.72, section: 'Coda' },

  // Bar 19 (108..114)
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.74,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3'], 0.45, 2.3, 0.03),
    section: 'Coda',
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.75, section: 'Coda' },
  { pitch: 'Eb5', dur: 1.0, vel: 0.76, section: 'Coda' },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.78,
    harmony: 'Db5',
    emphasis: true,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3'], 0.48, 2.6, 0.032),
    section: 'Coda',
  },
  { pitch: 'Ab5', dur: 1.0, vel: 0.75, section: 'Coda' },
  { pitch: 'F5', dur: 1.0, vel: 0.74, section: 'Coda' },

  // Bar 20 (114..120): Final moonlight shimmer -> Db5 hold (117.0..119.5 + 0.5 tail = 120.0)
  {
    pitch: 'Eb5',
    dur: 2.0,
    vel: 0.74,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.44, 2.5, 0.032),
    section: 'Coda',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.73, section: 'Coda' },
  {
    pitch: 'Db5',
    dur: 2.5,
    vel: 0.78,
    phraseEnd: true,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3', 'Ab3', 'Eb4'], 0.48, 3.6, 0.042),
    section: 'Coda',
  },
];

// ============================================================================
// 2. Moonlight Sonata（月光奏鸣曲）— Beethoven · 贝多芬
// Key: C# Minor | Meter: 8.0 beats/bar (12 bars = 96.0 beats)
// Sections: 0 (Intro) | 16 (Theme A) | 32 (Theme B) | 48 (Development) | 64 (Recapitulation) | 80 (Coda)
// ============================================================================
const MOONLIGHT_SONATA_1_STEPS: ScoreStep[] = [
  // ---- Intro (Bars 1-2, beats 0.0 .. 16.0): Hypnotic C#m arpeggio pulse ----
  // Bar 1 (0..8): C#m (0..4) -> C#m/B (4..8)
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.7,
    accomp: [n('C#2', 0.54, 3.0), n('C#3', 0.5, 2.9, 0.015)],
    section: 'Intro',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.71, section: 'Intro' },
  { pitch: 'E5', dur: 0.5, vel: 0.73, section: 'Intro' },
  { pitch: 'C#5', dur: 0.5, vel: 0.7, section: 'Intro' },
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.7,
    accomp: [n('C#3', 0.46, 2.0)],
    section: 'Intro',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.71, section: 'Intro' },
  { pitch: 'E5', dur: 0.5, vel: 0.73, section: 'Intro' },
  { pitch: 'C#5', dur: 0.5, vel: 0.7, section: 'Intro' },

  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.7,
    accomp: [n('B1', 0.52, 3.0), n('B2', 0.48, 2.9, 0.015)],
    section: 'Intro',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.71, section: 'Intro' },
  { pitch: 'E5', dur: 0.5, vel: 0.73, section: 'Intro' },
  { pitch: 'C#5', dur: 0.5, vel: 0.7, section: 'Intro' },
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.7,
    accomp: [n('B2', 0.46, 2.0)],
    section: 'Intro',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.71, section: 'Intro' },
  { pitch: 'E5', dur: 0.5, vel: 0.73, section: 'Intro' },
  { pitch: 'C#5', dur: 0.5, vel: 0.7, section: 'Intro' },

  // Bar 2 (8..16): A (8..10) -> D/F# (10..12) -> G#7 (12..16)
  {
    pitch: 'A4',
    dur: 0.5,
    vel: 0.71,
    accomp: [n('A1', 0.52, 2.5), n('A2', 0.48, 2.4, 0.015)],
    section: 'Intro',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.72, section: 'Intro' },
  { pitch: 'E5', dur: 0.5, vel: 0.74, section: 'Intro' },
  { pitch: 'C#5', dur: 0.5, vel: 0.71, section: 'Intro' },
  {
    pitch: 'A4',
    dur: 0.5,
    vel: 0.72,
    accomp: [n('F#1', 0.52, 2.5), n('F#2', 0.48, 2.4, 0.015)],
    section: 'Intro',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.73, section: 'Intro' },
  { pitch: 'F#5', dur: 0.5, vel: 0.75, section: 'Intro' },
  { pitch: 'D5', dur: 0.5, vel: 0.72, section: 'Intro' },
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.71,
    accomp: [n('G#1', 0.52, 2.6), n('G#2', 0.48, 2.5, 0.015)],
    section: 'Intro',
  },
  { pitch: 'C5', dur: 0.5, vel: 0.72, section: 'Intro' },
  { pitch: 'F#5', dur: 0.5, vel: 0.74, section: 'Intro' },
  { pitch: 'C5', dur: 0.5, vel: 0.72, section: 'Intro' },
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.71,
    accomp: [n('G#2', 0.48, 2.2)],
    section: 'Intro',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.73, section: 'Intro' },
  { pitch: 'D#5', dur: 1.0, vel: 0.75, phraseEnd: true, section: 'Intro' },

  // ---- Theme A (Bars 3-4, beats 16.0 .. 32.0): Iconic G#5-G#5-G#5-A5-F#5-G#5 ----
  // Bar 3 (16..24)
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.85,
    accomp: rolledChord(['C#2', 'C#3', 'G#3', 'C#4', 'E4'], 0.52, 2.8, 0.028),
    section: 'Theme A',
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.81,
    accomp: [n('C#3', 0.46, 1.8)],
    section: 'Theme A',
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.82, section: 'Theme A' },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['B1', 'B2', 'G#3', 'D#4'], 0.5, 2.7, 0.028),
    section: 'Theme A',
  },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.84,
    accomp: [n('E3', 0.46, 1.8)],
    section: 'Theme A',
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.82, section: 'Theme A' },

  // Bar 4 (24..32)
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.86,
    accomp: rolledChord(['A1', 'A2', 'E3', 'C#4'], 0.52, 2.7, 0.028),
    section: 'Theme A',
  },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.83,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'A3'], 0.5, 2.5, 0.026),
    section: 'Theme A',
  },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.84,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'C4'], 0.5, 2.5, 0.026),
    section: 'Theme A',
  },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.52, 2.7, 0.028),
    section: 'Theme A',
  },

  // ---- Theme B (Bars 5-6, beats 32.0 .. 48.0): E Major Luminous Answer ----
  // Bar 5 (32..40)
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.83,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.5, 2.6, 0.026),
    section: 'Theme B',
  },
  {
    pitch: 'B5',
    dur: 2.0,
    vel: 0.87,
    accomp: rolledChord(['E2', 'E3', 'B3', 'E4'], 0.52, 2.7, 0.028),
    section: 'Theme B',
  },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['B1', 'B2', 'F#3', 'D#4'], 0.5, 2.3, 0.026),
    section: 'Theme B',
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.81, section: 'Theme B' },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['B1', 'F#2', 'B2', 'D#3'], 0.5, 2.6, 0.026),
    section: 'Theme B',
  },

  // Bar 6 (40..48)
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.82,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.5, 2.6, 0.028),
    section: 'Theme B',
  },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.83,
    accomp: rolledChord(['A1', 'A2', 'E3', 'C#4'], 0.5, 2.5, 0.026),
    section: 'Theme B',
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.85,
    harmony: 'B4',
    emphasis: true,
    accomp: rolledChord(['B1', 'F#2', 'B2', 'D#3'], 0.52, 2.4, 0.026),
    section: 'Theme B',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.83, section: 'Theme B' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['B1', 'B2', 'D#3', 'A3'], 0.5, 2.2, 0.026),
    section: 'Theme B',
  },
  { pitch: 'D#5', dur: 1.0, vel: 0.79, section: 'Theme B' },

  // ---- Development (Bars 7-8, beats 48.0 .. 64.0): Stormy Swells & Dark G# Pedal ----
  // Bar 7 (48..56)
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.84,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G3'], 0.52, 2.6, 0.026),
    section: 'Development',
  },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.83,
    accomp: [n('E3', 0.48, 1.8)],
    section: 'Development',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.85, section: 'Development' },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.88,
    harmony: 'G5',
    emphasis: true,
    accomp: rolledChord(['B1', 'B2', 'F#3', 'D4'], 0.54, 2.5, 0.028),
    section: 'Development',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.83, section: 'Development' },
  { pitch: 'G5', dur: 0.5, vel: 0.81, section: 'Development' },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'A#3'], 0.52, 2.7, 0.028),
    section: 'Development',
  },

  // Bar 8 (56..64)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.87,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'A3'], 0.54, 2.4, 0.026),
    section: 'Development',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.86, section: 'Development' },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.9,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['G#1', 'G#2', 'E3', 'G#3'], 0.56, 2.6, 0.028),
    section: 'Development',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.84, section: 'Development' },
  { pitch: 'A5', dur: 0.5, vel: 0.82, section: 'Development' },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'C4'], 0.54, 2.4, 0.026),
    section: 'Development',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.8, section: 'Development' },
  { pitch: 'E5', dur: 0.5, vel: 0.79, section: 'Development' },
  {
    pitch: 'D#5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'F#3', 'C4'], 0.52, 2.8, 0.03),
    section: 'Development',
  },

  // ---- Recapitulation (Bars 9-10, beats 64.0 .. 80.0): Return of the G#5 Lament ----
  // Bar 9 (64..72)
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.73,
    accomp: [n('C#2', 0.52, 2.5), n('C#3', 0.48, 2.4, 0.018)],
    section: 'Recapitulation',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.74, section: 'Recapitulation' },
  { pitch: 'E5', dur: 0.5, vel: 0.76, section: 'Recapitulation' },
  { pitch: 'C#5', dur: 0.5, vel: 0.73, section: 'Recapitulation' },
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.73,
    accomp: [n('G#2', 0.46, 2.0)],
    section: 'Recapitulation',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.74, section: 'Recapitulation' },
  { pitch: 'E5', dur: 0.5, vel: 0.76, section: 'Recapitulation' },
  { pitch: 'C#5', dur: 0.5, vel: 0.74, section: 'Recapitulation' },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.86,
    accomp: rolledChord(['C#2', 'C#3', 'G#3', 'E4'], 0.52, 2.8, 0.028),
    section: 'Recapitulation',
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.82,
    accomp: [n('B2', 0.46, 1.8)],
    section: 'Recapitulation',
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.83, section: 'Recapitulation' },

  // Bar 10 (72..80)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.87,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'C#4'], 0.54, 2.5, 0.028),
    section: 'Recapitulation',
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.82, section: 'Recapitulation' },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.82,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'A3'], 0.52, 2.5, 0.028),
    section: 'Recapitulation',
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.84,
    harmony: 'B4',
    emphasis: true,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'C4'], 0.52, 2.5, 0.028),
    section: 'Recapitulation',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.8, section: 'Recapitulation' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.81,
    phraseEnd: true,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.5, 2.7, 0.03),
    section: 'Recapitulation',
  },

  // ---- Coda (Bars 11-12, beats 80.0 .. 96.0): Hushed C# Minor Twilight ----
  // Bar 11 (80..88)
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.8,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.5, 2.6, 0.03),
    section: 'Coda',
  },
  { pitch: 'D#5', dur: 1.0, vel: 0.77, section: 'Coda' },
  { pitch: 'C#5', dur: 1.0, vel: 0.78, section: 'Coda' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.78,
    accomp: rolledChord(['B1', 'B2', 'G#3'], 0.48, 2.5, 0.028),
    section: 'Coda',
  },
  {
    pitch: 'D#5',
    dur: 2.0,
    vel: 0.77,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'C4'], 0.48, 2.5, 0.028),
    section: 'Coda',
  },

  // Bar 12 (88..96): Final arpeggio sigh -> C#5 hold (92.0..95.5 + 0.5 tail = 96.0)
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.72,
    accomp: [n('C#2', 0.48, 2.4), n('C#3', 0.46, 2.3, 0.02)],
    section: 'Coda',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.74, section: 'Coda' },
  { pitch: 'E5', dur: 0.5, vel: 0.75, section: 'Coda' },
  { pitch: 'C#5', dur: 0.5, vel: 0.73, section: 'Coda' },
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.72,
    accomp: [n('G#1', 0.46, 2.1), n('G#2', 0.44, 2.0, 0.02)],
    section: 'Coda',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.73, section: 'Coda' },
  { pitch: 'D#5', dur: 1.0, vel: 0.74, section: 'Coda' },
  {
    pitch: 'C#5',
    dur: 3.5,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3', 'G#3'], 0.52, 3.6, 0.038),
    section: 'Coda',
  },
];

// ============================================================================
// 3. Nocturne Op.9 No.2（降E大调夜曲）— Chopin · 肖邦
// Key: Eb Major | Meter: 6.0 beats/bar (16 bars = 96.0 beats)
// Sections: 0 (Theme A) | 24 (Theme A2) | 48 (Theme B) | 72 (Reprise)
// ============================================================================
const NOCTURNE_OP9_2_STEPS: ScoreStep[] = [
  // ---- Theme A (Bars 1-4, beats 0.0 .. 24.0): World-famous Bel-Canto Opening ----
  // Bar 1 (0..6): Warm Eb arpeggio pickup Bb4 -> iconic G5-F5-G5
  {
    pitch: 'Eb4',
    dur: 1.0,
    vel: 0.74,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.48, 2.4, 0.028),
    section: 'Theme A',
  },
  { pitch: 'G4', dur: 1.0, vel: 0.75, section: 'Theme A' },
  { pitch: 'Bb4', dur: 1.0, vel: 0.78, section: 'Theme A' },
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.86,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'Bb3'], 0.52, 2.8, 0.028),
    section: 'Theme A',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.79, section: 'Theme A' },
  { pitch: 'G5', dur: 0.5, vel: 0.81, section: 'Theme A' },

  // Bar 2 (6..12): F5 - Eb5 - Bb4 - G5 - C5
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['D2', 'Bb2', 'F3', 'Ab3'], 0.48, 2.3, 0.026),
    section: 'Theme A',
  },
  { pitch: 'Eb5', dur: 1.0, vel: 0.82, section: 'Theme A' },
  { pitch: 'Bb4', dur: 1.0, vel: 0.77, section: 'Theme A' },
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.84,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.5, 2.6, 0.028),
    section: 'Theme A',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.78, section: 'Theme A' },

  // Bar 3 (12..18): Soaring C6 - Bb5 - Ab5 - G5 - F5
  {
    pitch: 'C6',
    dur: 2.0,
    vel: 0.88,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.54, 2.8, 0.028),
    section: 'Theme A',
  },
  { pitch: 'Bb5', dur: 1.0, vel: 0.83, section: 'Theme A' },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.5, 2.3, 0.026),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.81, section: 'Theme A' },
  { pitch: 'F5', dur: 1.0, vel: 0.8, section: 'Theme A' },

  // Bar 4 (18..24): G5 - F5 - Eb5 cadence + Bb4 pickup into Theme A2
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.84,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.52, 2.7, 0.028),
    section: 'Theme A',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.79, section: 'Theme A' },
  {
    pitch: 'Eb5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.5, 2.6, 0.028),
    section: 'Theme A',
  },
  { pitch: 'Bb4', dur: 1.0, vel: 0.76, section: 'Theme A' },

  // ---- Theme A2 (Bars 5-8, beats 24.0 .. 48.0): Tender Chopin Turn & Cadence ----
  // Bar 5 (24..30)
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.85,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'Bb3'], 0.52, 2.7, 0.028),
    section: 'Theme A2',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.8, section: 'Theme A2' },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.48, 2.3, 0.026),
    section: 'Theme A2',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.81, section: 'Theme A2' },
  { pitch: 'Ab5', dur: 1.0, vel: 0.84, section: 'Theme A2' },

  // Bar 6 (30..36)
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.83,
    accomp: rolledChord(['G2', 'Eb3', 'Bb3'], 0.5, 2.5, 0.026),
    section: 'Theme A2',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.79, section: 'Theme A2' },
  { pitch: 'Eb5', dur: 0.5, vel: 0.78, section: 'Theme A2' },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.79,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.5, 2.3, 0.026),
    section: 'Theme A2',
  },
  {
    pitch: 'Eb5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    section: 'Theme A2',
  },

  // Bar 7 (36..42)
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.86,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.52, 2.4, 0.026),
    section: 'Theme A2',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.81, section: 'Theme A2' },
  { pitch: 'F5', dur: 0.5, vel: 0.79, section: 'Theme A2' },
  { pitch: 'Eb5', dur: 1.0, vel: 0.8, section: 'Theme A2' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.8,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.5, 2.5, 0.026),
    section: 'Theme A2',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.81, section: 'Theme A2' },

  // Bar 8 (42..48)
  {
    pitch: 'Eb5',
    dur: 3.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.52, 2.8, 0.028),
    section: 'Theme A2',
  },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['G2', 'Bb2', 'Eb3'], 0.48, 2.2, 0.026),
    section: 'Theme A2',
  },
  { pitch: 'Ab5', dur: 1.0, vel: 0.84, section: 'Theme A2' },
  { pitch: 'A5', dur: 1.0, vel: 0.85, section: 'Theme A2' },

  // ---- Theme B (Bars 9-12, beats 48.0 .. 72.0): Romantic Yearning & Climax ----
  // Bar 9 (48..54)
  {
    pitch: 'Bb5',
    dur: 1.0,
    vel: 0.88,
    harmony: 'D5',
    emphasis: true,
    accomp: rolledChord(['Bb1', 'F2', 'Bb2', 'D3'], 0.54, 2.5, 0.028),
    section: 'Theme B',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.82, section: 'Theme B' },
  { pitch: 'Bb5', dur: 0.5, vel: 0.83, section: 'Theme B' },
  { pitch: 'C6', dur: 1.0, vel: 0.86, section: 'Theme B' },
  {
    pitch: 'Bb5',
    dur: 2.0,
    vel: 0.85,
    accomp: rolledChord(['F2', 'C3', 'Eb3', 'A3'], 0.52, 2.6, 0.026),
    section: 'Theme B',
  },
  { pitch: 'Ab5', dur: 1.0, vel: 0.83, section: 'Theme B' },

  // Bar 10 (54..60)
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.85,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.52, 2.6, 0.028),
    section: 'Theme B',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.8, section: 'Theme B' },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Theme B' },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['F2', 'C3', 'Eb3', 'Ab3'], 0.5, 2.3, 0.026),
    section: 'Theme B',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.82, section: 'Theme B' },
  { pitch: 'F5', dur: 1.0, vel: 0.8, section: 'Theme B' },

  // Bar 11 (60..66): Soaring D6 Bel-Canto Climax
  {
    pitch: 'Bb5',
    dur: 1.0,
    vel: 0.88,
    harmony: 'Eb5',
    emphasis: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'Bb3'], 0.55, 2.5, 0.026),
    section: 'Theme B',
  },
  { pitch: 'C6', dur: 1.0, vel: 0.88, section: 'Theme B' },
  { pitch: 'Bb5', dur: 1.0, vel: 0.86, section: 'Theme B' },
  {
    pitch: 'D6',
    dur: 1.0,
    vel: 0.91,
    harmony: 'F5',
    emphasis: true,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3', 'D4'], 0.56, 2.6, 0.028),
    section: 'Theme B',
  },
  { pitch: 'C6', dur: 0.5, vel: 0.85, section: 'Theme B' },
  { pitch: 'Bb5', dur: 0.5, vel: 0.84, section: 'Theme B' },
  { pitch: 'Ab5', dur: 1.0, vel: 0.84, section: 'Theme B' },

  // Bar 12 (66..72)
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.84,
    accomp: rolledChord(['G2', 'Eb3', 'Bb3'], 0.52, 2.6, 0.026),
    section: 'Theme B',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.82, section: 'Theme B' },
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.52, 2.7, 0.03),
    section: 'Theme B',
  },
  { pitch: 'Bb4', dur: 1.0, vel: 0.77, section: 'Theme B' },

  // ---- Reprise & Coda (Bars 13-16, beats 72.0 .. 96.0) ----
  // Bar 13 (72..78)
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.86,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'Bb3'], 0.52, 2.7, 0.028),
    section: 'Reprise',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.8, section: 'Reprise' },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Reprise' },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.83,
    accomp: rolledChord(['D2', 'Bb2', 'F3', 'Ab3'], 0.5, 2.3, 0.026),
    section: 'Reprise',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.82, section: 'Reprise' },
  { pitch: 'F5', dur: 1.0, vel: 0.8, section: 'Reprise' },

  // Bar 14 (78..84)
  {
    pitch: 'Eb5',
    dur: 2.0,
    vel: 0.83,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.5, 2.6, 0.026),
    section: 'Reprise',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.84, section: 'Reprise' },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.89,
    harmony: 'Eb5',
    emphasis: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.54, 2.5, 0.028),
    section: 'Reprise',
  },
  { pitch: 'Bb5', dur: 1.0, vel: 0.85, section: 'Reprise' },
  { pitch: 'Ab5', dur: 1.0, vel: 0.83, section: 'Reprise' },

  // Bar 15 (84..90)
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.85,
    harmony: 'Bb4',
    emphasis: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3'], 0.52, 2.4, 0.028),
    section: 'Reprise',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.8, section: 'Reprise' },
  { pitch: 'Eb5', dur: 1.0, vel: 0.8, section: 'Reprise' },
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.81,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.5, 2.5, 0.028),
    section: 'Reprise',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.78, section: 'Reprise' },

  // Bar 16 (90..96): Tender Eb resolution (93.0..95.5 + 0.5 tail = 96.0)
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.82,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.5, 2.6, 0.028),
    section: 'Reprise',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.79, section: 'Reprise' },
  {
    pitch: 'Eb5',
    dur: 2.5,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3', 'Bb3', 'Eb4'], 0.52, 3.5, 0.036),
    section: 'Reprise',
  },
];

// ============================================================================
// 4. Ballade pour Adeline（水边的阿狄丽娜）— Richard Clayderman · 克莱德曼
// Key: C Major | Meter: 8.0 beats/bar (12 bars = 96.0 beats)
// Sections: 0 (Intro) | 16 (Theme A) | 32 (Theme A2) | 48 (Bridge) | 64 (Grand Reprise) | 80 (Coda)
// ============================================================================
const BALLADE_POUR_ADELINE_STEPS: ScoreStep[] = [
  // ---- Intro (Bars 1-2, beats 0.0 .. 16.0): Crystalline Waterside Shimmer ----
  // Bar 1 (0..8)
  {
    pitch: 'C5',
    dur: 0.5,
    vel: 0.75,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.48, 2.5, 0.026),
    section: 'Intro',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.78, section: 'Intro' },
  { pitch: 'C5', dur: 0.5, vel: 0.75, section: 'Intro' },
  { pitch: 'G5', dur: 0.5, vel: 0.78, section: 'Intro' },
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.76,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.46, 2.1, 0.024),
    section: 'Intro',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.79, section: 'Intro' },
  { pitch: 'E5', dur: 1.0, vel: 0.8, section: 'Intro' },
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.77,
    accomp: rolledChord(['G2', 'D3', 'G3'], 0.46, 2.1, 0.024),
    section: 'Intro',
  },
  { pitch: 'C5', dur: 0.5, vel: 0.76, section: 'Intro' },
  { pitch: 'B4', dur: 1.0, vel: 0.75, section: 'Intro' },
  {
    pitch: 'G4',
    dur: 2.0,
    vel: 0.77,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.48, 2.5, 0.026),
    section: 'Intro',
  },

  // Bar 2 (8..16)
  {
    pitch: 'C5',
    dur: 0.5,
    vel: 0.76,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.48, 2.4, 0.026),
    section: 'Intro',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.79, section: 'Intro' },
  { pitch: 'E5', dur: 0.5, vel: 0.78, section: 'Intro' },
  { pitch: 'G5', dur: 0.5, vel: 0.8, section: 'Intro' },
  {
    pitch: 'F5',
    dur: 0.5,
    vel: 0.79,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.48, 2.2, 0.024),
    section: 'Intro',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.82, section: 'Intro' },
  { pitch: 'G5', dur: 1.0, vel: 0.81, section: 'Intro' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.79,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.48, 2.2, 0.024),
    section: 'Intro',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.78, section: 'Intro' },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.48, 2.5, 0.026),
    section: 'Intro',
  },

  // ---- Theme A (Bars 3-4, beats 16.0 .. 32.0): Iconic Clayderman Refrain ----
  // Bar 3 (16..24): G5-G5-G5-G5-A5-B5-C6 | G5-F5-E5-D5
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.83,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3', 'G3'], 0.52, 2.5, 0.024),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'G5', dur: 0.5, vel: 0.83, section: 'Theme A' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'A5', dur: 0.5, vel: 0.85, section: 'Theme A' },
  { pitch: 'B5', dur: 0.5, vel: 0.87, section: 'Theme A' },
  { pitch: 'C6', dur: 1.0, vel: 0.89, section: 'Theme A' },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.83,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.5, 2.3, 0.024),
    section: 'Theme A',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'E5', dur: 1.0, vel: 0.8, section: 'Theme A' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.5, 0.026),
    section: 'Theme A',
  },

  // Bar 4 (24..32): F5-F5-F5-F5-G5-A5-B5 | A5-G5-F5-E5
  {
    pitch: 'F5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.5, 2.4, 0.024),
    section: 'Theme A',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'F5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'F5', dur: 0.5, vel: 0.83, section: 'Theme A' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Theme A' },
  { pitch: 'B5', dur: 1.0, vel: 0.88, section: 'Theme A' },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.83,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.52, 2.4, 0.024),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'F5', dur: 1.0, vel: 0.8, section: 'Theme A' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.52, 2.6, 0.028),
    section: 'Theme A',
  },

  // ---- Theme A2 (Bars 5-6, beats 32.0 .. 48.0): Warm Am - F - G7 - C Sweep ----
  // Bar 5 (32..40)
  {
    pitch: 'E5',
    dur: 0.5,
    vel: 0.81,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.5, 2.4, 0.024),
    section: 'Theme A2',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.81, section: 'Theme A2' },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Theme A2' },
  { pitch: 'E5', dur: 0.5, vel: 0.83, section: 'Theme A2' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Theme A2' },
  { pitch: 'G5', dur: 0.5, vel: 0.85, section: 'Theme A2' },
  { pitch: 'A5', dur: 1.0, vel: 0.87, section: 'Theme A2' },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.83,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.52, 2.4, 0.024),
    section: 'Theme A2',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.81, section: 'Theme A2' },
  { pitch: 'E5', dur: 1.0, vel: 0.8, section: 'Theme A2' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.5, 2.5, 0.026),
    section: 'Theme A2',
  },

  // Bar 6 (40..48)
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.81,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.5, 2.3, 0.024),
    section: 'Theme A2',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Theme A2' },
  { pitch: 'F5', dur: 1.0, vel: 0.84, section: 'Theme A2' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.5, 2.2, 0.024),
    section: 'Theme A2',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.8, section: 'Theme A2' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.5, 2.3, 0.026),
    section: 'Theme A2',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.8, section: 'Theme A2' },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.52, 2.7, 0.028),
    section: 'Theme A2',
  },

  // ---- Bridge (Bars 7-8, beats 48.0 .. 64.0): Soaring Romantic Crest ----
  // Bar 7 (48..56)
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.3, 0.024),
    section: 'Bridge',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.84, section: 'Bridge' },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.89,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.54, 2.5, 0.026),
    section: 'Bridge',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.84, section: 'Bridge' },
  { pitch: 'A5', dur: 0.5, vel: 0.83, section: 'Bridge' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.85,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.52, 2.3, 0.024),
    section: 'Bridge',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.82, section: 'Bridge' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.54, 2.5, 0.026),
    section: 'Bridge',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.84, section: 'Bridge' },

  // Bar 8 (56..64)
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.83,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.52, 2.3, 0.024),
    section: 'Bridge',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.85, section: 'Bridge' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.4, 0.026),
    section: 'Bridge',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.88, section: 'Bridge' },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.91,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.56, 2.6, 0.028),
    section: 'Bridge',
  },
  { pitch: 'D6', dur: 1.0, vel: 0.92, section: 'Bridge' },
  {
    pitch: 'B5',
    dur: 2.0,
    vel: 0.88,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.54, 2.7, 0.028),
    section: 'Bridge',
  },

  // ---- Grand Reprise (Bars 9-10, beats 64.0 .. 80.0): Triumphant Refrain ----
  // Bar 9 (64..72)
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.85,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3', 'G3'], 0.54, 2.5, 0.024),
    section: 'Grand Reprise',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Grand Reprise' },
  { pitch: 'G5', dur: 0.5, vel: 0.85, section: 'Grand Reprise' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Grand Reprise' },
  { pitch: 'A5', dur: 0.5, vel: 0.87, section: 'Grand Reprise' },
  { pitch: 'B5', dur: 0.5, vel: 0.89, section: 'Grand Reprise' },
  { pitch: 'C6', dur: 1.0, vel: 0.91, section: 'Grand Reprise' },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.92,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['C2', 'G2', 'E3', 'C4'], 0.56, 2.5, 0.026),
    section: 'Grand Reprise',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.86, section: 'Grand Reprise' },
  {
    pitch: 'F5',
    dur: 0.5,
    vel: 0.83,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.3, 0.024),
    section: 'Grand Reprise',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Grand Reprise' },
  { pitch: 'D5', dur: 1.0, vel: 0.84, section: 'Grand Reprise' },

  // Bar 10 (72..80)
  {
    pitch: 'F5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.52, 2.4, 0.024),
    section: 'Grand Reprise',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.83, section: 'Grand Reprise' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Grand Reprise' },
  { pitch: 'F5', dur: 0.5, vel: 0.85, section: 'Grand Reprise' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Grand Reprise' },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'Grand Reprise' },
  { pitch: 'B5', dur: 1.0, vel: 0.9, section: 'Grand Reprise' },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.86,
    harmony: 'B4',
    emphasis: true,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.54, 2.4, 0.026),
    section: 'Grand Reprise',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.83, section: 'Grand Reprise' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Grand Reprise' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.54, 2.6, 0.026),
    section: 'Grand Reprise',
  },

  // ---- Coda (Bars 11-12, beats 80.0 .. 96.0): Waterside Cascade & Resolution ----
  // Bar 11 (80..88)
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.86,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.52, 2.6, 0.026),
    section: 'Coda',
  },
  {
    pitch: 'C6',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['E2', 'G2', 'C3'], 0.5, 2.2, 0.024),
    section: 'Coda',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.83, section: 'Coda' },
  { pitch: 'G5', dur: 0.5, vel: 0.81, section: 'Coda' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Coda' },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.5, 2.3, 0.026),
    section: 'Coda',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.84, section: 'Coda' },
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.5, 2.6, 0.026),
    section: 'Coda',
  },

  // Bar 12 (88..96): Gentle cadence -> C5 hold (92.0..95.5 + 0.5 tail = 96.0)
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.5, 2.3, 0.026),
    section: 'Coda',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.82, section: 'Coda' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.82,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.5, 2.5, 0.028),
    section: 'Coda',
  },
  {
    pitch: 'C5',
    dur: 3.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3', 'G3', 'C4'], 0.54, 3.5, 0.035),
    section: 'Coda',
  },
];

// ============================================================================
// 5. Für Elise（致爱丽丝）— Beethoven · 贝多芬
// Key: A Minor & C Major | Meter: 6.0 beats/bar (16 bars = 96.0 beats)
// Sections: 0 (Theme A) | 24 (Theme B (C Major)) | 48 (Variation) | 72 (Reprise)
// ============================================================================
const FUR_ELISE_STEPS: ScoreStep[] = [
  // ---- Theme A (Bars 1-4, beats 0.0 .. 24.0): Immortal E5-D#5-E5-D#5-E5-B4-D5-C5-A4 ----
  // Bar 1 (0..6): Classical Am invitation + pickup E5-D#5 -> E5-D#5-E5-B4-D5-C5
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.5, 2.3, 0.022),
    section: 'Theme A',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.8, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.83, section: 'Theme A' },
  { pitch: 'D#5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.83, section: 'Theme A' },
  { pitch: 'D#5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'B4', dur: 0.5, vel: 0.8, section: 'Theme A' },
  { pitch: 'D5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'C5', dur: 0.5, vel: 0.8, section: 'Theme A' },

  // Bar 2 (6..12): A4 (Am) -> C4-E4-A4 | B4 (E7) -> E4-G#4-B4
  {
    pitch: 'A4',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.4, 0.022),
    section: 'Theme A',
  },
  { pitch: 'C4', dur: 0.5, vel: 0.76, section: 'Theme A' },
  { pitch: 'E4', dur: 0.5, vel: 0.78, section: 'Theme A' },
  { pitch: 'A4', dur: 0.5, vel: 0.8, section: 'Theme A' },
  {
    pitch: 'B4',
    dur: 1.5,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'E3', 'G#3'], 0.5, 2.3, 0.022),
    section: 'Theme A',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.76, section: 'Theme A' },
  { pitch: 'G#4', dur: 0.5, vel: 0.79, section: 'Theme A' },
  { pitch: 'B4', dur: 0.5, vel: 0.81, section: 'Theme A' },

  // Bar 3 (12..18): C5 (Am) -> E4-E5-D#5 | E5-D#5-E5-B4-D5-C5
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.4, 0.022),
    section: 'Theme A',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.76, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.83, section: 'Theme A' },
  { pitch: 'D#5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'D#5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.85, section: 'Theme A' },
  { pitch: 'B4', dur: 0.5, vel: 0.8, section: 'Theme A' },
  { pitch: 'D5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'C5', dur: 0.5, vel: 0.8, section: 'Theme A' },

  // Bar 4 (18..24): A4 (Am) -> C4-E4-A4 | B4 (E7) -> E4-C5-B4
  {
    pitch: 'A4',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.4, 0.022),
    section: 'Theme A',
  },
  { pitch: 'C4', dur: 0.5, vel: 0.76, section: 'Theme A' },
  { pitch: 'E4', dur: 0.5, vel: 0.78, section: 'Theme A' },
  { pitch: 'A4', dur: 0.5, vel: 0.8, section: 'Theme A' },
  {
    pitch: 'B4',
    dur: 1.5,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'E3', 'G#3'], 0.5, 2.3, 0.022),
    section: 'Theme A',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.77, section: 'Theme A' },
  { pitch: 'C5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'B4', dur: 0.5, vel: 0.8, section: 'Theme A' },

  // ---- Theme B (Bars 5-8, beats 24.0 .. 48.0): Sparkling C Major Section ----
  // Bar 5 (24..30): A4 resolution -> B4-C5-D5 | E5 (C) -> G4-F5-E5
  {
    pitch: 'A4',
    dur: 1.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.54, 2.5, 0.024),
    section: 'Theme B (C Major)',
  },
  { pitch: 'B4', dur: 0.5, vel: 0.8, section: 'Theme B (C Major)' },
  { pitch: 'C5', dur: 0.5, vel: 0.82, section: 'Theme B (C Major)' },
  { pitch: 'D5', dur: 0.5, vel: 0.83, section: 'Theme B (C Major)' },
  {
    pitch: 'E5',
    dur: 1.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.52, 2.4, 0.022),
    section: 'Theme B (C Major)',
  },
  { pitch: 'G4', dur: 0.5, vel: 0.77, section: 'Theme B (C Major)' },
  { pitch: 'F5', dur: 0.5, vel: 0.85, section: 'Theme B (C Major)' },
  { pitch: 'E5', dur: 0.5, vel: 0.83, section: 'Theme B (C Major)' },

  // Bar 6 (30..36): D5 (G) -> F4-E5-D5 | C5 (Am) -> E4-D5-C5
  {
    pitch: 'D5',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'G3', 'B3'], 0.52, 2.3, 0.022),
    section: 'Theme B (C Major)',
  },
  { pitch: 'F4', dur: 0.5, vel: 0.77, section: 'Theme B (C Major)' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Theme B (C Major)' },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Theme B (C Major)' },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.3, 0.022),
    section: 'Theme B (C Major)',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.77, section: 'Theme B (C Major)' },
  { pitch: 'D5', dur: 0.5, vel: 0.83, section: 'Theme B (C Major)' },
  { pitch: 'C5', dur: 0.5, vel: 0.81, section: 'Theme B (C Major)' },

  // Bar 7 (36..42): B4 (E7) -> spirited E-octave leap
  {
    pitch: 'B4',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'E3', 'G#3', 'B3'], 0.52, 2.5, 0.024),
    section: 'Theme B (C Major)',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.78, section: 'Theme B (C Major)' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Theme B (C Major)' },
  { pitch: 'E4', dur: 0.5, vel: 0.79, section: 'Theme B (C Major)' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'E3'], 0.52, 2.2, 0.022),
    section: 'Theme B (C Major)',
  },
  { pitch: 'E6', dur: 1.0, vel: 0.9, section: 'Theme B (C Major)' },
  { pitch: 'D#5', dur: 0.5, vel: 0.82, section: 'Theme B (C Major)' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Theme B (C Major)' },

  // Bar 8 (42..48): Playful chromatic return into Variation
  {
    pitch: 'D#5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.5, 2.2, 0.022),
    section: 'Theme B (C Major)',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Theme B (C Major)' },
  { pitch: 'D#5', dur: 0.5, vel: 0.82, section: 'Theme B (C Major)' },
  { pitch: 'E5', dur: 0.5, vel: 0.85, section: 'Theme B (C Major)' },
  { pitch: 'B4', dur: 0.5, vel: 0.81, section: 'Theme B (C Major)' },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Theme B (C Major)' },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.3, 0.022),
    section: 'Theme B (C Major)',
  },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.85,
    phraseEnd: true,
    section: 'Theme B (C Major)',
  },

  // ---- Variation (Bars 9-12, beats 48.0 .. 72.0): Double-Chord Classical Flourish ----
  // Bar 9 (48..54)
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.89,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.54, 2.4, 0.024),
    section: 'Variation',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.86, section: 'Variation' },
  { pitch: 'A5', dur: 1.0, vel: 0.86, section: 'Variation' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.85,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.3, 0.022),
    section: 'Variation',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.84, section: 'Variation' },
  { pitch: 'E5', dur: 1.0, vel: 0.84, section: 'Variation' },

  // Bar 10 (54..60)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.89,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.4, 0.024),
    section: 'Variation',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.83, section: 'Variation' },
  { pitch: 'F5', dur: 0.5, vel: 0.82, section: 'Variation' },
  { pitch: 'E5', dur: 1.0, vel: 0.85, section: 'Variation' },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.88,
    harmony: 'D5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.54, 2.4, 0.024),
    section: 'Variation',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.85, section: 'Variation' },
  { pitch: 'D5', dur: 1.0, vel: 0.84, section: 'Variation' },

  // Bar 11 (60..66)
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.52, 2.3, 0.024),
    section: 'Variation',
  },
  { pitch: 'D#5', dur: 0.5, vel: 0.82, section: 'Variation' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Variation' },
  { pitch: 'D#5', dur: 0.5, vel: 0.82, section: 'Variation' },
  { pitch: 'E5', dur: 0.5, vel: 0.85, section: 'Variation' },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.86,
    harmony: 'G#4',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3'], 0.52, 2.3, 0.024),
    section: 'Variation',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.84, section: 'Variation' },
  { pitch: 'D5', dur: 1.0, vel: 0.85, section: 'Variation' },

  // Bar 12 (66..72): Dominant tension + E5-D#5 pickup into Reprise
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.87,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.54, 2.5, 0.024),
    section: 'Variation',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.83, section: 'Variation' },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.3, 0.022),
    section: 'Variation',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.82, section: 'Variation' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Variation' },
  { pitch: 'D#5', dur: 0.5, vel: 0.82, section: 'Variation' },

  // ---- Reprise (Bars 13-16, beats 72.0 .. 96.0): Lively Reprise & Grand Finale ----
  // Bar 13 (72..78)
  { pitch: 'E5', dur: 0.5, vel: 0.86, section: 'Reprise' },
  { pitch: 'D#5', dur: 0.5, vel: 0.83, section: 'Reprise' },
  { pitch: 'E5', dur: 0.5, vel: 0.86, section: 'Reprise' },
  { pitch: 'B4', dur: 0.5, vel: 0.82, section: 'Reprise' },
  { pitch: 'D5', dur: 0.5, vel: 0.83, section: 'Reprise' },
  { pitch: 'C5', dur: 0.5, vel: 0.82, section: 'Reprise' },
  {
    pitch: 'A4',
    dur: 1.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.54, 2.4, 0.022),
    section: 'Reprise',
  },
  { pitch: 'C4', dur: 0.5, vel: 0.78, section: 'Reprise' },
  { pitch: 'E4', dur: 0.5, vel: 0.8, section: 'Reprise' },
  { pitch: 'A4', dur: 0.5, vel: 0.82, section: 'Reprise' },

  // Bar 14 (78..84)
  {
    pitch: 'B4',
    dur: 1.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'E3', 'G#3', 'B3'], 0.54, 2.4, 0.022),
    section: 'Reprise',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.78, section: 'Reprise' },
  { pitch: 'G#4', dur: 0.5, vel: 0.8, section: 'Reprise' },
  { pitch: 'B4', dur: 0.5, vel: 0.82, section: 'Reprise' },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.4, 0.022),
    section: 'Reprise',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.78, section: 'Reprise' },
  { pitch: 'E5', dur: 0.5, vel: 0.86, section: 'Reprise' },
  { pitch: 'D#5', dur: 0.5, vel: 0.84, section: 'Reprise' },

  // Bar 15 (84..90)
  { pitch: 'E5', dur: 0.5, vel: 0.87, section: 'Reprise' },
  { pitch: 'D#5', dur: 0.5, vel: 0.84, section: 'Reprise' },
  { pitch: 'E5', dur: 0.5, vel: 0.87, section: 'Reprise' },
  { pitch: 'B4', dur: 0.5, vel: 0.83, section: 'Reprise' },
  { pitch: 'D5', dur: 0.5, vel: 0.84, section: 'Reprise' },
  { pitch: 'C5', dur: 0.5, vel: 0.83, section: 'Reprise' },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.88,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.56, 2.5, 0.024),
    section: 'Reprise',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.85, section: 'Reprise' },
  { pitch: 'C5', dur: 1.0, vel: 0.86, section: 'Reprise' },

  // Bar 16 (90..96): Grand A minor cadence -> A4 hold (93.0..95.5 + 0.5 tail = 96.0)
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.88,
    harmony: 'A4',
    emphasis: true,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.4, 0.024),
    section: 'Reprise',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.86, section: 'Reprise' },
  { pitch: 'G#4', dur: 1.0, vel: 0.84, section: 'Reprise' },
  {
    pitch: 'A4',
    dur: 2.5,
    vel: 0.89,
    phraseEnd: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C4', 'E4'], 0.56, 3.4, 0.03),
    section: 'Reprise',
  },
];

// ============================================================================
// 6. Flower Dance（花之舞）— DJ Okawari
// Key: F# Minor / A Major | Meter: 8.0 beats/bar (12 bars = 96.0 beats)
// Sections: 0 (Intro Ostinato) | 16 (Theme A) | 32 (Chorus) | 48 (Chorus II) | 64 (Blossom Flurry) | 80 (Outro)
// ============================================================================
const FLOWER_DANCE_STEPS: ScoreStep[] = [
  // ---- Intro Ostinato (Bars 1-2, beats 0.0 .. 16.0): D -> E -> C#m -> F#m ----
  // Bar 1 (0..8): D (0..4) -> E (4..8)
  {
    pitch: 'C#5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.52, 2.4, 0.022),
    section: 'Intro Ostinato',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Intro Ostinato' },
  { pitch: 'G#5', dur: 0.5, vel: 0.84, section: 'Intro Ostinato' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Intro Ostinato' },
  { pitch: 'G#5', dur: 0.5, vel: 0.83, section: 'Intro Ostinato' },
  { pitch: 'F#5', dur: 0.5, vel: 0.81, section: 'Intro Ostinato' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Intro Ostinato' },
  { pitch: 'C#5', dur: 0.5, vel: 0.79, section: 'Intro Ostinato' },
  {
    pitch: 'B4',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.52, 2.4, 0.022),
    section: 'Intro Ostinato',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Intro Ostinato' },
  { pitch: 'G#5', dur: 0.5, vel: 0.84, section: 'Intro Ostinato' },
  { pitch: 'B5', dur: 0.5, vel: 0.87, section: 'Intro Ostinato' },
  { pitch: 'A5', dur: 0.5, vel: 0.84, section: 'Intro Ostinato' },
  { pitch: 'G#5', dur: 0.5, vel: 0.82, section: 'Intro Ostinato' },
  { pitch: 'F#5', dur: 0.5, vel: 0.81, section: 'Intro Ostinato' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Intro Ostinato' },

  // Bar 2 (8..16): C#m (8..12) -> F#m (12..16)
  {
    pitch: 'C#5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.52, 2.4, 0.022),
    section: 'Intro Ostinato',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Intro Ostinato' },
  { pitch: 'G#5', dur: 0.5, vel: 0.84, section: 'Intro Ostinato' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Intro Ostinato' },
  { pitch: 'G#5', dur: 0.5, vel: 0.83, section: 'Intro Ostinato' },
  { pitch: 'E5', dur: 0.5, vel: 0.81, section: 'Intro Ostinato' },
  { pitch: 'C#5', dur: 0.5, vel: 0.8, section: 'Intro Ostinato' },
  { pitch: 'B4', dur: 0.5, vel: 0.78, section: 'Intro Ostinato' },
  {
    pitch: 'A4',
    dur: 0.5,
    vel: 0.79,
    accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.52, 2.5, 0.024),
    section: 'Intro Ostinato',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.81, section: 'Intro Ostinato' },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: 'Intro Ostinato' },
  { pitch: 'G#5', dur: 0.5, vel: 0.85, section: 'Intro Ostinato' },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.87,
    phraseEnd: true,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.52, 2.6, 0.024),
    section: 'Intro Ostinato',
  },

  // ---- Theme A (Bars 3-4, beats 16.0 .. 32.0): Expressive Flowing Melody ----
  // Bar 3 (16..24): D (16..20) -> E (20..24)
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.5, 0.022),
    section: 'Theme A',
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Theme A' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.87,
    accomp: [n('A3', 0.48, 1.8)],
    section: 'Theme A',
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.83, section: 'Theme A' },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.52, 2.4, 0.022),
    section: 'Theme A',
  },
  { pitch: 'B4', dur: 0.5, vel: 0.8, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.52, 2.6, 0.026),
    section: 'Theme A',
  },

  // Bar 4 (24..32): C#m (24..28) -> F#m (28..32)
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['C#2', 'G#2', 'E3', 'G#3'], 0.52, 2.4, 0.022),
    section: 'Theme A',
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'F#5', dur: 0.5, vel: 0.83, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['C#2', 'G#2', 'E3'], 0.5, 2.3, 0.022),
    section: 'Theme A',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.81, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.83, section: 'Theme A' },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.87,
    phraseEnd: true,
    accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.54, 2.7, 0.026),
    section: 'Theme A',
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.85,
    accomp: [n('E3', 0.48, 1.8)],
    section: 'Theme A',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.87, section: 'Theme A' },

  // ---- Chorus (Bars 5-6, beats 32.0 .. 48.0): Sweeping Blossom Flight ----
  // Bar 5 (32..40): D (32..36) -> E (36..40)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.9,
    harmony: 'F#5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.56, 2.6, 0.024),
    section: 'Chorus',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.88, section: 'Chorus' },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.91,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.024),
    section: 'Chorus',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.88, section: 'Chorus' },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.92,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3', 'B3'], 0.56, 2.6, 0.024),
    section: 'Chorus',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'A5', dur: 0.5, vel: 0.85, section: 'Chorus' },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.85,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.52, 2.3, 0.024),
    section: 'Chorus',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.84, section: 'Chorus' },

  // Bar 6 (40..48): C#m (40..44) -> F#m (44..48)
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.87,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.54, 2.4, 0.024),
    section: 'Chorus',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.86, section: 'Chorus' },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.89,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['C#2', 'G#2', 'E3'], 0.54, 2.5, 0.024),
    section: 'Chorus',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.88, section: 'Chorus' },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3', 'C#4'], 0.56, 2.8, 0.026),
    section: 'Chorus',
  },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.88,
    accomp: [n('E3', 0.5, 1.8)],
    section: 'Chorus',
  },
  { pitch: 'C#6', dur: 1.0, vel: 0.9, section: 'Chorus' },

  // ---- Chorus II (Bars 7-8, beats 48.0 .. 64.0): Soaring Emotional Crest ----
  // Bar 7 (48..56): D (48..52) -> E (52..56)
  {
    pitch: 'D6',
    dur: 1.0,
    vel: 0.92,
    harmony: 'F#5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.56, 2.6, 0.024),
    section: 'Chorus II',
  },
  { pitch: 'C#6', dur: 0.5, vel: 0.88, section: 'Chorus II' },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Chorus II' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.024),
    section: 'Chorus II',
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.85, section: 'Chorus II' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Chorus II' },
  {
    pitch: 'B5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3', 'B3'], 0.56, 2.8, 0.026),
    section: 'Chorus II',
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.52, 2.3, 0.024),
    section: 'Chorus II',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.88, section: 'Chorus II' },

  // Bar 8 (56..64): C#m (56..60) -> F#m (60..64)
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.91,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.56, 2.5, 0.024),
    section: 'Chorus II',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.87, section: 'Chorus II' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['C#2', 'G#2', 'E3'], 0.54, 2.4, 0.024),
    section: 'Chorus II',
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.84, section: 'Chorus II' },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: 'Chorus II' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.87,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.54, 2.7, 0.026),
    section: 'Chorus II',
  },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.52, 2.3, 0.024),
    section: 'Chorus II',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.88, section: 'Chorus II' },

  // ---- Blossom Flurry (Bars 9-10, beats 64.0 .. 80.0): Rapid Shimmering Run ----
  // Bar 9 (64..72): D (64..68) -> E (68..72)
  {
    pitch: 'C#6',
    dur: 0.5,
    vel: 0.89,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.3, 0.02),
    section: 'Blossom Flurry',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Blossom Flurry' },
  { pitch: 'A5', dur: 0.5, vel: 0.85, section: 'Blossom Flurry' },
  { pitch: 'G#5', dur: 0.5, vel: 0.84, section: 'Blossom Flurry' },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.2, 0.02),
    section: 'Blossom Flurry',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.88, section: 'Blossom Flurry' },
  { pitch: 'C#6', dur: 0.5, vel: 0.9, section: 'Blossom Flurry' },
  { pitch: 'D6', dur: 0.5, vel: 0.91, section: 'Blossom Flurry' },
  {
    pitch: 'E6',
    dur: 0.5,
    vel: 0.93,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.3, 0.02),
    section: 'Blossom Flurry',
  },
  { pitch: 'D6', dur: 0.5, vel: 0.9, section: 'Blossom Flurry' },
  { pitch: 'C#6', dur: 0.5, vel: 0.89, section: 'Blossom Flurry' },
  { pitch: 'B5', dur: 0.5, vel: 0.87, section: 'Blossom Flurry' },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.54, 2.2, 0.02),
    section: 'Blossom Flurry',
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.85, section: 'Blossom Flurry' },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: 'Blossom Flurry' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Blossom Flurry' },

  // Bar 10 (72..80): C#m -> D -> E climax double chords
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.9,
    accomp: rolledChord(['C#2', 'G#2', 'E3'], 0.55, 2.4, 0.022),
    section: 'Blossom Flurry',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.89, section: 'Blossom Flurry' },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.92,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.56, 2.5, 0.024),
    section: 'Blossom Flurry',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.89, section: 'Blossom Flurry' },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.91,
    harmony: 'G#5',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.5, 0.024),
    section: 'Blossom Flurry',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.88, section: 'Blossom Flurry' },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.88,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.6, 0.026),
    section: 'Blossom Flurry',
  },

  // ---- Outro (Bars 11-12, beats 80.0 .. 96.0): Petals Drifting Softly ----
  // Bar 11 (80..88)
  {
    pitch: 'C#5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.5, 2.4, 0.024),
    section: 'Outro',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Outro' },
  { pitch: 'G#5', dur: 0.5, vel: 0.84, section: 'Outro' },
  { pitch: 'A5', dur: 0.5, vel: 0.85, section: 'Outro' },
  {
    pitch: 'G#5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['D2', 'A2', 'D3'], 0.48, 2.2, 0.024),
    section: 'Outro',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.8, section: 'Outro' },
  { pitch: 'E5', dur: 1.0, vel: 0.81, section: 'Outro' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.5, 2.3, 0.026),
    section: 'Outro',
  },
  { pitch: 'C#5', dur: 1.0, vel: 0.79, section: 'Outro' },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.5, 2.6, 0.026),
    section: 'Outro',
  },

  // Bar 12 (88..96): Final tonic F#5 hold (92.0..95.5 + 0.5 tail = 96.0)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.85,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.52, 2.6, 0.028),
    section: 'Outro',
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.82, section: 'Outro' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.5, 2.3, 0.026),
    section: 'Outro',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.8, section: 'Outro' },
  {
    pitch: 'F#5',
    dur: 3.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'F#3', 'A3', 'C#4'], 0.54, 3.5, 0.034),
    section: 'Outro',
  },
];

// ============================================================================
// 7. Turkish March（土耳其进行曲）— Mozart · 莫扎特
// Key: A Minor -> A Major | Meter: 8.0 beats/bar (12 bars = 96.0 beats)
// Sections: 0 (Theme A (A Minor)) | 16 (Theme A2) | 32 (Theme B (March)) | 48 (A Minor Sprint) | 64 (A Major Finale) | 80 (Virtuoso Coda)
// ============================================================================
const TURKISH_MARCH_STEPS: ScoreStep[] = [
  // ---- Theme A (Bars 1-2, beats 0.0 .. 16.0): Iconic Mozart Gallop ----
  // Bar 1 (0..8): B4-A4-G#4-A4-C5 | D5-C5-B4-C5-E5
  { pitch: 'B4', dur: 0.5, vel: 0.84, section: 'Theme A (A Minor)' },
  { pitch: 'A4', dur: 0.5, vel: 0.82, section: 'Theme A (A Minor)' },
  { pitch: 'G#4', dur: 0.5, vel: 0.82, section: 'Theme A (A Minor)' },
  { pitch: 'A4', dur: 0.5, vel: 0.84, section: 'Theme A (A Minor)' },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.89,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.3, 0.018),
    section: 'Theme A (A Minor)',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.85, section: 'Theme A (A Minor)' },
  { pitch: 'C5', dur: 0.5, vel: 0.83, section: 'Theme A (A Minor)' },
  { pitch: 'B4', dur: 0.5, vel: 0.83, section: 'Theme A (A Minor)' },
  { pitch: 'C5', dur: 0.5, vel: 0.85, section: 'Theme A (A Minor)' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.3, 0.018),
    section: 'Theme A (A Minor)',
  },

  // Bar 2 (8..16): F5-E5-D#5-E5-B5-A5-G#5-A5-B5-A5-G#5-A5-C6
  { pitch: 'F5', dur: 0.5, vel: 0.86, section: 'Theme A (A Minor)' },
  { pitch: 'E5', dur: 0.5, vel: 0.85, section: 'Theme A (A Minor)' },
  { pitch: 'D#5', dur: 0.5, vel: 0.85, section: 'Theme A (A Minor)' },
  { pitch: 'E5', dur: 0.5, vel: 0.87, section: 'Theme A (A Minor)' },
  {
    pitch: 'B5',
    dur: 0.5,
    vel: 0.9,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.0, 0.016),
    section: 'Theme A (A Minor)',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'Theme A (A Minor)' },
  { pitch: 'G#5', dur: 0.5, vel: 0.88, section: 'Theme A (A Minor)' },
  { pitch: 'A5', dur: 0.5, vel: 0.89, section: 'Theme A (A Minor)' },
  {
    pitch: 'B5',
    dur: 0.5,
    vel: 0.91,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.0, 0.016),
    section: 'Theme A (A Minor)',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.89, section: 'Theme A (A Minor)' },
  { pitch: 'G#5', dur: 0.5, vel: 0.88, section: 'Theme A (A Minor)' },
  { pitch: 'A5', dur: 0.5, vel: 0.9, section: 'Theme A (A Minor)' },
  {
    pitch: 'C6',
    dur: 2.0,
    vel: 0.93,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.5, 0.02),
    section: 'Theme A (A Minor)',
  },

  // ---- Theme A2 (Bars 3-4, beats 16.0 .. 32.0): Answering Cadence Am -> C -> B7 -> Em ----
  // Bar 3 (16..24)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.87,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.0, 0.016),
    section: 'Theme A2',
  },
  { pitch: 'C6', dur: 1.0, vel: 0.9, section: 'Theme A2' },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.0, 0.016),
    section: 'Theme A2',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.86, section: 'Theme A2' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.87,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.54, 2.0, 0.018),
    section: 'Theme A2',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.87, section: 'Theme A2' },
  { pitch: 'B5', dur: 0.5, vel: 0.88, section: 'Theme A2' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.87,
    accomp: rolledChord(['G2', 'C3', 'E3'], 0.52, 2.0, 0.018),
    section: 'Theme A2',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.86, section: 'Theme A2' },

  // Bar 4 (24..32)
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.87,
    accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.54, 2.1, 0.018),
    section: 'Theme A2',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Theme A2' },
  { pitch: 'A5', dur: 0.5, vel: 0.87, section: 'Theme A2' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.52, 2.0, 0.018),
    section: 'Theme A2',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.85, section: 'Theme A2' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G3'], 0.54, 2.5, 0.02),
    section: 'Theme A2',
  },
  { pitch: 'C5', dur: 0.5, vel: 0.84, section: 'Theme A2' },
  { pitch: 'D5', dur: 0.5, vel: 0.85, section: 'Theme A2' },
  { pitch: 'E5', dur: 0.5, vel: 0.86, section: 'Theme A2' },
  { pitch: 'D5', dur: 0.5, vel: 0.85, section: 'Theme A2' },

  // ---- Theme B (Bars 5-6, beats 32.0 .. 48.0): Staccato C Major / A Minor March ----
  // Bar 5 (32..40)
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.9,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.56, 2.2, 0.02),
    section: 'Theme B (March)',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.85, section: 'Theme B (March)' },
  { pitch: 'F5', dur: 0.5, vel: 0.86, section: 'Theme B (March)' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.91,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.56, 2.2, 0.02),
    section: 'Theme B (March)',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.85, section: 'Theme B (March)' },
  { pitch: 'F5', dur: 0.5, vel: 0.86, section: 'Theme B (March)' },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.0, 0.016),
    section: 'Theme B (March)',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.86, section: 'Theme B (March)' },
  { pitch: 'E5', dur: 0.5, vel: 0.85, section: 'Theme B (March)' },
  { pitch: 'D5', dur: 0.5, vel: 0.84, section: 'Theme B (March)' },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.89,
    phraseEnd: true,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.54, 2.4, 0.02),
    section: 'Theme B (March)',
  },

  // Bar 6 (40..48)
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.87,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.1, 0.02),
    section: 'Theme B (March)',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.88, section: 'Theme B (March)' },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.1, 0.02),
    section: 'Theme B (March)',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.87, section: 'Theme B (March)' },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.89,
    harmony: 'G#4',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.3, 0.02),
    section: 'Theme B (March)',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.87, section: 'Theme B (March)' },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.6, 0.022),
    section: 'Theme B (March)',
  },

  // ---- A Minor Sprint (Bars 7-8, beats 48.0 .. 64.0): Gallop Reprise ----
  // Bar 7 (48..56)
  { pitch: 'B4', dur: 0.5, vel: 0.85, section: 'A Minor Sprint' },
  { pitch: 'A4', dur: 0.5, vel: 0.83, section: 'A Minor Sprint' },
  { pitch: 'G#4', dur: 0.5, vel: 0.83, section: 'A Minor Sprint' },
  { pitch: 'A4', dur: 0.5, vel: 0.85, section: 'A Minor Sprint' },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.3, 0.018),
    section: 'A Minor Sprint',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.86, section: 'A Minor Sprint' },
  { pitch: 'C5', dur: 0.5, vel: 0.84, section: 'A Minor Sprint' },
  { pitch: 'B4', dur: 0.5, vel: 0.84, section: 'A Minor Sprint' },
  { pitch: 'C5', dur: 0.5, vel: 0.86, section: 'A Minor Sprint' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.91,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.56, 2.3, 0.018),
    section: 'A Minor Sprint',
  },

  // Bar 8 (56..64)
  { pitch: 'F5', dur: 0.5, vel: 0.87, section: 'A Minor Sprint' },
  { pitch: 'E5', dur: 0.5, vel: 0.86, section: 'A Minor Sprint' },
  { pitch: 'D5', dur: 0.5, vel: 0.85, section: 'A Minor Sprint' },
  { pitch: 'C5', dur: 0.5, vel: 0.85, section: 'A Minor Sprint' },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.1, 0.018),
    section: 'A Minor Sprint',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.88, section: 'A Minor Sprint' },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.89,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.1, 0.018),
    section: 'A Minor Sprint',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.87, section: 'A Minor Sprint' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.91,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.5, 0.02),
    section: 'A Minor Sprint',
  },

  // ---- A Major Finale (Bars 9-10, beats 64.0 .. 80.0): Janissary Octave March ----
  // Bar 9 (64..72)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.93,
    harmony: 'A4',
    emphasis: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C#4'], 0.58, 2.4, 0.02),
    section: 'A Major Finale',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.91, section: 'A Major Finale' },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.94,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.58, 2.4, 0.02),
    section: 'A Major Finale',
  },
  { pitch: 'C#6', dur: 0.5, vel: 0.9, section: 'A Major Finale' },
  { pitch: 'B5', dur: 0.5, vel: 0.88, section: 'A Major Finale' },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.1, 0.018),
    section: 'A Major Finale',
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.87, section: 'A Major Finale' },
  { pitch: 'F#5', dur: 0.5, vel: 0.87, section: 'A Major Finale' },
  { pitch: 'G#5', dur: 0.5, vel: 0.88, section: 'A Major Finale' },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.89,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.2, 0.02),
    section: 'A Major Finale',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.9, section: 'A Major Finale' },
  { pitch: 'G#5', dur: 1.0, vel: 0.9, section: 'A Major Finale' },

  // Bar 10 (72..80)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.93,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'C#4'], 0.58, 2.4, 0.02),
    section: 'A Major Finale',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.9, section: 'A Major Finale' },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.94,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.58, 2.4, 0.02),
    section: 'A Major Finale',
  },
  { pitch: 'D6', dur: 0.5, vel: 0.92, section: 'A Major Finale' },
  { pitch: 'C#6', dur: 0.5, vel: 0.9, section: 'A Major Finale' },
  {
    pitch: 'B5',
    dur: 0.5,
    vel: 0.89,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.1, 0.018),
    section: 'A Major Finale',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'A Major Finale' },
  { pitch: 'G#5', dur: 0.5, vel: 0.87, section: 'A Major Finale' },
  { pitch: 'B5', dur: 0.5, vel: 0.9, section: 'A Major Finale' },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.93,
    phraseEnd: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C#4'], 0.58, 2.6, 0.022),
    section: 'A Major Finale',
  },

  // ---- Virtuoso Coda (Bars 11-12, beats 80.0 .. 96.0): Cascade & Grand Fanfare ----
  // Bar 11 (80..88)
  {
    pitch: 'C#6',
    dur: 0.5,
    vel: 0.91,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.54, 2.0, 0.018),
    section: 'Virtuoso Coda',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.89, section: 'Virtuoso Coda' },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'Virtuoso Coda' },
  { pitch: 'G#5', dur: 0.5, vel: 0.87, section: 'Virtuoso Coda' },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.87,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.0, 0.018),
    section: 'Virtuoso Coda',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.86, section: 'Virtuoso Coda' },
  { pitch: 'D5', dur: 0.5, vel: 0.85, section: 'Virtuoso Coda' },
  { pitch: 'C#5', dur: 0.5, vel: 0.86, section: 'Virtuoso Coda' },
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.87,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.54, 2.0, 0.018),
    section: 'Virtuoso Coda',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.88, section: 'Virtuoso Coda' },
  { pitch: 'F#5', dur: 0.5, vel: 0.89, section: 'Virtuoso Coda' },
  { pitch: 'G#5', dur: 0.5, vel: 0.9, section: 'Virtuoso Coda' },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.91,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.0, 0.018),
    section: 'Virtuoso Coda',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.92, section: 'Virtuoso Coda' },
  { pitch: 'C#6', dur: 1.0, vel: 0.94, section: 'Virtuoso Coda' },

  // Bar 12 (88..96): Grand A-major octave fanfare -> A5 hold (92.0..95.5 + 0.5 tail = 96.0)
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.92,
    harmony: 'D5',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.58, 2.3, 0.02),
    section: 'Virtuoso Coda',
  },
  { pitch: 'C#6', dur: 1.0, vel: 0.94, section: 'Virtuoso Coda' },
  {
    pitch: 'E6',
    dur: 1.0,
    vel: 0.96,
    harmony: 'A5',
    emphasis: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C#4'], 0.6, 2.6, 0.022),
    section: 'Virtuoso Coda',
  },
  { pitch: 'C#6', dur: 1.0, vel: 0.92, section: 'Virtuoso Coda' },
  {
    pitch: 'A5',
    dur: 3.5,
    vel: 0.96,
    phraseEnd: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C#4', 'E4'], 0.6, 3.5, 0.026),
    section: 'Virtuoso Coda',
  },
];

// ============================================================================
// Exported Wave 2 Pure Music Song Definitions (7 Classic Piano Masterpieces)
// ============================================================================

export const clairDeLune: SongDefinition = createPureMusicSong(
  {
    id: 'clair-de-lune',
    tag: '印象治愈',
    title: 'Clair de Lune',
    subtitle: '月光',
    artist: 'Debussy · 德彪西',
    bpm: 72,
    baseBeatsPerSecond: 2.4,
    difficulty: 'easy',
    difficultyLabel: '静谧柔光',
    previewRange: { startBeat: 0, endBeat: 24 },
    themeColors: {
      primary: '#7C93E6',
      secondary: '#3B4D9B',
      accent: '#E0E7FF',
    },
  },
  CLAIR_DE_LUNE_STEPS
);

export const moonlightSonata1: SongDefinition = createPureMusicSong(
  {
    id: 'moonlight-sonata-1',
    tag: '古典名曲',
    title: 'Moonlight Sonata',
    subtitle: '月光奏鸣曲',
    artist: 'Beethoven · 贝多芬',
    bpm: 72,
    baseBeatsPerSecond: 2.4,
    difficulty: 'easy',
    difficultyLabel: '深沉柔情',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#3B82F6',
      secondary: '#1E293B',
      accent: '#93C5FD',
    },
  },
  MOONLIGHT_SONATA_1_STEPS
);

export const nocturneOp9No2: SongDefinition = createPureMusicSong(
  {
    id: 'nocturne-op9-2',
    tag: '浪漫夜曲',
    title: 'Nocturne Op.9 No.2',
    subtitle: '降E大调夜曲',
    artist: 'Chopin · 肖邦',
    bpm: 76,
    baseBeatsPerSecond: 2.53,
    difficulty: 'medium',
    difficultyLabel: '优雅浪漫',
    previewRange: { startBeat: 0, endBeat: 24 },
    themeColors: {
      primary: '#EC4899',
      secondary: '#831843',
      accent: '#FBCFE8',
    },
  },
  NOCTURNE_OP9_2_STEPS
);

export const balladePourAdeline: SongDefinition = createPureMusicSong(
  {
    id: 'ballade-pour-adeline',
    tag: '浪漫钢琴',
    title: 'Ballade pour Adeline',
    subtitle: '水边的阿狄丽娜',
    artist: 'Richard Clayderman · 克莱德曼',
    bpm: 84,
    baseBeatsPerSecond: 2.8,
    difficulty: 'medium',
    difficultyLabel: '清澈浪漫',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#0EA5E9',
      secondary: '#0369A1',
      accent: '#BAE6FD',
    },
  },
  BALLADE_POUR_ADELINE_STEPS
);

export const furElise: SongDefinition = createPureMusicSong(
  {
    id: 'fur-elise',
    tag: '钢琴必弹',
    title: 'Für Elise',
    subtitle: '致爱丽丝',
    artist: 'Beethoven · 贝多芬',
    bpm: 92,
    baseBeatsPerSecond: 3.07,
    difficulty: 'medium',
    difficultyLabel: '经典灵动',
    previewRange: { startBeat: 0, endBeat: 24 },
    themeColors: {
      primary: '#D97706',
      secondary: '#78350F',
      accent: '#FDE68A',
    },
  },
  FUR_ELISE_STEPS
);

export const flowerDance: SongDefinition = createPureMusicSong(
  {
    id: 'flower-dance',
    tag: '唯美轻音',
    title: 'Flower Dance',
    subtitle: '花之舞',
    artist: 'DJ Okawari',
    bpm: 100,
    baseBeatsPerSecond: 3.33,
    difficulty: 'hard',
    difficultyLabel: '流光溢彩',
    previewRange: { startBeat: 0, endBeat: 16 },
    themeColors: {
      primary: '#F43F5E',
      secondary: '#9D174D',
      accent: '#FDA4AF',
    },
  },
  FLOWER_DANCE_STEPS
);

export const turkishMarch: SongDefinition = createPureMusicSong(
  {
    id: 'turkish-march',
    tag: '炫技经典',
    title: 'Turkish March',
    subtitle: '土耳其进行曲',
    artist: 'Mozart · 莫扎特',
    bpm: 116,
    baseBeatsPerSecond: 3.87,
    difficulty: 'hard',
    difficultyLabel: '终极炫技',
    previewRange: { startBeat: 0, endBeat: 16 },
    themeColors: {
      primary: '#EF4444',
      secondary: '#991B1B',
      accent: '#FDE047',
    },
  },
  TURKISH_MARCH_STEPS
);

export const PURE_MUSIC_WAVE2_SONGS: SongDefinition[] = [
  clairDeLune,
  moonlightSonata1,
  nocturneOp9No2,
  balladePourAdeline,
  furElise,
  flowerDance,
  turkishMarch,
];
