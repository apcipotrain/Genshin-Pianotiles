import type {
  PianoNoteSpec,
  RawMusicEvent,
  SongDefinition,
} from '../types/game';
import { generatePianoTilesChart } from './rhythmChartGenerator';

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
 * Converts a sequential list of musical notes/chords into strictly ordered `RawMusicEvent[]`
 * with exact 0.5-beat quantization and zero accidental onset collisions.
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
    gridQuantum: 0.5,
    minHoldDuration: meta.minHoldDuration ?? 1.6,
    maxHoldDuration: meta.maxHoldDuration ?? 3.2,
    enableDoubles: true,
    loopTailBeats: meta.loopTailBeats ?? 1.5,
  });

  return {
    id: meta.id,
    playlistId: 'pure-music',
    tag: meta.tag,
    title: meta.title,
    subtitle: meta.subtitle,
    artist: meta.artist,
    bpm: meta.bpm,
    baseBeatsPerSecond: meta.baseBeatsPerSecond,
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
// Key: Db Major | Impressionist floating thirds & dreamy rippling arpeggios
// ============================================================================
const CLAIR_DE_LUNE_STEPS: ScoreStep[] = [
  // Theme A: Ethereal floating moonlight opening (Db Major)
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.78,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3', 'Ab3'], 0.48, 3.0, 0.036),
    section: 'Theme A',
  },
  {
    pitch: 'Db5',
    dur: 2.0,
    vel: 0.74,
    accomp: rolledChord(['Db3', 'Ab3', 'F4'], 0.44, 2.5, 0.032),
  },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.76,
    accomp: [n('C3', 0.44, 2.0), n('Ab3', 0.42, 1.9, 0.02)],
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.74 },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.75,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3', 'Db4'], 0.44, 2.2, 0.028),
  },
  { pitch: 'Bb4', dur: 1.0, vel: 0.73 },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.74,
    accomp: [n('Ab2', 0.44, 2.0), n('Eb3', 0.42, 1.9, 0.02)],
  },
  { pitch: 'Bb4', dur: 1.0, vel: 0.72 },
  {
    pitch: 'Ab4',
    dur: 2.0,
    vel: 0.76,
    phraseEnd: true,
    accomp: rolledChord(['Gb2', 'Db3', 'Gb3', 'Bb3'], 0.46, 2.8, 0.032),
  },

  // Gentle descending sigh
  {
    pitch: 'Bb4',
    dur: 1.0,
    vel: 0.74,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.44, 2.1, 0.028),
  },
  { pitch: 'Ab4', dur: 1.0, vel: 0.72 },
  {
    pitch: 'Gb4',
    dur: 1.0,
    vel: 0.73,
    accomp: [n('F2', 0.44, 2.0), n('Db3', 0.42, 1.9, 0.02)],
  },
  { pitch: 'F4', dur: 1.0, vel: 0.71 },
  {
    pitch: 'Gb4',
    dur: 1.0,
    vel: 0.72,
    accomp: [n('Eb2', 0.44, 2.1), n('Bb2', 0.42, 2.0, 0.02)],
  },
  { pitch: 'F4', dur: 1.0, vel: 0.7 },
  {
    pitch: 'Eb4',
    dur: 2.5,
    vel: 0.74,
    phraseEnd: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Gb3', 'C4'], 0.46, 2.9, 0.034),
  },

  // Second poetic phrase: rising moonbeam
  {
    pitch: 'Db5',
    dur: 2.0,
    vel: 0.79,
    accomp: rolledChord(['Db2', 'Ab2', 'F3', 'Ab3'], 0.48, 2.7, 0.034),
    section: 'Theme A2',
  },
  { pitch: 'Bb4', dur: 1.0, vel: 0.75 },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.76,
    accomp: [n('Eb3', 0.44, 2.0), n('Ab3', 0.42, 1.9, 0.02)],
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.78 },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.46, 2.2, 0.028),
  },
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['F2', 'C3', 'Ab3', 'Db4'], 0.48, 2.8, 0.032),
  },
  {
    pitch: 'Gb5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['Eb2', 'Bb2', 'Gb3', 'Bb3'], 0.46, 2.2, 0.028),
  },
  { pitch: 'F5', dur: 1.0, vel: 0.79 },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.78,
    accomp: [n('Ab2', 0.45, 2.1), n('Eb3', 0.43, 2.0, 0.02)],
  },
  { pitch: 'Db5', dur: 1.0, vel: 0.77 },
  { pitch: 'Eb5', dur: 1.0, vel: 0.78 },
  { pitch: 'Db5', dur: 1.0, vel: 0.76 },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.77,
    phraseEnd: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.48, 2.8, 0.032),
  },

  // Theme B: Tempo rubato — warm luminous chordal arches
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.84,
    harmony: 'Db5',
    emphasis: true,
    accomp: rolledChord(['Db2', 'Ab2', 'F3', 'Ab3'], 0.52, 2.4, 0.03),
    section: 'Tempo Rubato',
  },
  { pitch: 'Ab5', dur: 1.0, vel: 0.83 },
  {
    pitch: 'Gb5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.48, 2.2, 0.028),
  },
  { pitch: 'F5', dur: 1.0, vel: 0.79 },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.79,
    accomp: [n('F2', 0.46, 2.0), n('Db3', 0.44, 1.9, 0.02)],
  },
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.82,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3', 'Db4'], 0.5, 2.6, 0.03),
  },
  {
    pitch: 'Db5',
    dur: 2.0,
    vel: 0.78,
    phraseEnd: true,
    accomp: rolledChord(['Gb2', 'Db3', 'Gb3', 'Bb3'], 0.48, 2.6, 0.03),
  },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['Eb2', 'Bb2', 'Gb3'], 0.46, 2.1, 0.026),
  },
  { pitch: 'Gb5', dur: 1.0, vel: 0.82 },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.8,
    accomp: [n('Ab2', 0.46, 2.0), n('Eb3', 0.44, 1.9, 0.02)],
  },
  { pitch: 'Eb5', dur: 1.0, vel: 0.78 },
  { pitch: 'Db5', dur: 1.0, vel: 0.77 },
  { pitch: 'C5', dur: 1.0, vel: 0.76 },
  { pitch: 'Bb4', dur: 1.0, vel: 0.75 },
  {
    pitch: 'Ab4',
    dur: 2.0,
    vel: 0.78,
    phraseEnd: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Gb3', 'C4'], 0.48, 2.7, 0.032),
  },

  // Un poco mosso: Rippling silver arpeggios & soaring moonlight climax
  {
    pitch: 'F5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['Db2', 'Ab2', 'F3'], 0.5, 2.3, 0.024),
    section: 'Un Poco Mosso',
  },
  { pitch: 'Ab5', dur: 0.5, vel: 0.82 },
  { pitch: 'Db6', dur: 1.0, vel: 0.86 },
  { pitch: 'Bb5', dur: 0.5, vel: 0.82 },
  { pitch: 'Ab5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['Bb2', 'F3', 'Db4'], 0.48, 2.2, 0.024),
  },
  { pitch: 'Eb5', dur: 0.5, vel: 0.79 },
  { pitch: 'Db5', dur: 0.5, vel: 0.78 },
  {
    pitch: 'Gb5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['Gb2', 'Db3', 'Bb3'], 0.5, 2.3, 0.026),
  },
  {
    pitch: 'Db6',
    dur: 1.0,
    vel: 0.88,
    harmony: 'F5',
    emphasis: true,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3'], 0.54, 2.6, 0.028),
  },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3'], 0.5, 2.2, 0.026),
  },
  {
    pitch: 'Bb5',
    dur: 1.0,
    vel: 0.87,
    harmony: 'Db5',
    emphasis: true,
    accomp: rolledChord(['Gb2', 'Db3', 'Gb3', 'Bb3'], 0.52, 2.5, 0.028),
  },
  {
    pitch: 'Ab5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['F2', 'C3', 'Ab3', 'Db4'], 0.5, 2.8, 0.03),
  },

  // Flowing arpeggio descent back into serenity
  {
    pitch: 'Gb5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['Eb2', 'Bb2', 'Gb3'], 0.48, 2.1, 0.024),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.79 },
  { pitch: 'Eb5', dur: 0.5, vel: 0.78 },
  { pitch: 'Db5', dur: 0.5, vel: 0.77 },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['Db2', 'Ab2', 'F3'], 0.48, 2.2, 0.026),
  },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.86,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.52, 2.5, 0.028),
  },
  { pitch: 'Gb5', dur: 1.0, vel: 0.81 },
  { pitch: 'F5', dur: 1.0, vel: 0.8 },
  {
    pitch: 'Eb5',
    dur: 2.0,
    vel: 0.79,
    phraseEnd: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Gb3', 'C4'], 0.48, 2.7, 0.032),
  },

  // Calmato Coda: Moonlit silence & resolution
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.78,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3'], 0.48, 2.8, 0.036),
    section: 'Coda',
  },
  {
    pitch: 'Db5',
    dur: 1.5,
    vel: 0.75,
    accomp: [n('Db3', 0.42, 2.1), n('Ab3', 0.4, 2.0, 0.025)],
  },
  { pitch: 'Eb5', dur: 0.5, vel: 0.74 },
  { pitch: 'Db5', dur: 1.0, vel: 0.73 },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.72,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3'], 0.44, 2.1, 0.03),
  },
  { pitch: 'Bb4', dur: 1.0, vel: 0.71 },
  {
    pitch: 'Ab4',
    dur: 1.5,
    vel: 0.72,
    accomp: rolledChord(['Gb2', 'Db3', 'Gb3'], 0.44, 2.3, 0.03),
  },
  { pitch: 'Bb4', dur: 0.5, vel: 0.71 },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.73,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3'], 0.44, 2.2, 0.03),
  },
  {
    pitch: 'Db5',
    dur: 1.0,
    vel: 0.75,
    harmony: 'F4',
    emphasis: true,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3'], 0.48, 2.5, 0.032),
  },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.74,
    accomp: [n('Ab3', 0.4, 2.2), n('Db4', 0.4, 2.2, 0.03)],
  },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.72,
  },
  {
    pitch: 'Db5',
    dur: 3.0,
    vel: 0.76,
    phraseEnd: true,
    accomp: rolledChord(['Db2', 'Ab2', 'Db3', 'F3', 'Ab3', 'Eb4'], 0.48, 3.6, 0.042),
  },
];

// ============================================================================
// 2. Moonlight Sonata（月光奏鸣曲）— Beethoven · 贝多芬
// Key: C# Minor | Hypnotic broken-chord pulse & soulful G#5 lament
// ============================================================================
const MOONLIGHT_SONATA_1_STEPS: ScoreStep[] = [
  // Intro: Iconic hypnotic C# minor broken triplets (quantized to gentle 0.5-beat flow)
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.68,
    accomp: [n('C#2', 0.54, 3.2), n('C#3', 0.5, 3.1, 0.015)],
    section: 'Intro',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.7 },
  { pitch: 'E5', dur: 0.5, vel: 0.72 },
  { pitch: 'G#4', dur: 0.5, vel: 0.68 },
  { pitch: 'C#5', dur: 0.5, vel: 0.7 },
  { pitch: 'E5', dur: 0.5, vel: 0.72 },
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.68,
    accomp: [n('B1', 0.52, 3.2), n('B2', 0.48, 3.1, 0.015)],
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.7 },
  { pitch: 'E5', dur: 0.5, vel: 0.72 },
  { pitch: 'G#4', dur: 0.5, vel: 0.68 },
  { pitch: 'C#5', dur: 0.5, vel: 0.7 },
  { pitch: 'E5', dur: 0.5, vel: 0.72 },
  {
    pitch: 'A4',
    dur: 0.5,
    vel: 0.7,
    accomp: [n('A1', 0.52, 2.8), n('A2', 0.48, 2.7, 0.015)],
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.72 },
  { pitch: 'E5', dur: 0.5, vel: 0.74 },
  {
    pitch: 'A4',
    dur: 0.5,
    vel: 0.71,
    accomp: [n('F#1', 0.52, 2.8), n('F#2', 0.48, 2.7, 0.015)],
  },
  { pitch: 'D5', dur: 0.5, vel: 0.73 },
  { pitch: 'F#5', dur: 0.5, vel: 0.75 },
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.7,
    accomp: [n('G#1', 0.52, 2.8), n('G#2', 0.48, 2.7, 0.015)],
  },
  { pitch: 'C5', dur: 0.5, vel: 0.72 },
  { pitch: 'F#5', dur: 0.5, vel: 0.74 },
  { pitch: 'G#4', dur: 0.5, vel: 0.7 },
  { pitch: 'C#5', dur: 0.5, vel: 0.72 },
  { pitch: 'D#5', dur: 1.5, vel: 0.73, phraseEnd: true },

  // Theme A: The unmistakable singing G#5 motif
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.84,
    accomp: rolledChord(['C#2', 'C#3', 'G#3', 'C#4', 'E4'], 0.52, 3.0, 0.028),
    section: 'Theme A',
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.78 },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['B1', 'B2', 'G#3', 'D#4'], 0.5, 2.8, 0.028),
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['C#2', 'G#2', 'E3'], 0.48, 2.2, 0.025),
  },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.86,
    accomp: rolledChord(['A1', 'A2', 'E3', 'C#4'], 0.52, 2.8, 0.028),
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.82 },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'C4'], 0.5, 2.3, 0.026),
  },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.52, 2.8, 0.028),
  },

  // E Major luminous answer
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.5, 2.2, 0.026),
    section: 'Theme B',
  },
  {
    pitch: 'B5',
    dur: 2.0,
    vel: 0.86,
    accomp: rolledChord(['E2', 'E3', 'B3', 'E4'], 0.52, 2.8, 0.028),
  },
  { pitch: 'A5', dur: 0.5, vel: 0.8 },
  { pitch: 'G#5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['B1', 'B2', 'F#3', 'D#4'], 0.5, 2.3, 0.026),
  },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.5, 2.7, 0.028),
  },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.79,
    accomp: [n('A1', 0.48, 2.2), n('A2', 0.46, 2.1, 0.02), n('E3', 0.44, 2.0, 0.04)],
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.81 },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.84,
    harmony: 'B4',
    emphasis: true,
    accomp: rolledChord(['B1', 'F#2', 'B2', 'D#3'], 0.52, 2.4, 0.026),
  },
  { pitch: 'A5', dur: 1.0, vel: 0.83 },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['B1', 'B2', 'D#3', 'A3'], 0.5, 2.2, 0.026),
  },
  { pitch: 'D#5', dur: 1.0, vel: 0.78 },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.81,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.5, 2.7, 0.028),
  },

  // Development: Stormy dramatic swells in B minor & F# minor
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G3'], 0.52, 2.3, 0.026),
    section: 'Development',
  },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.87,
    harmony: 'G5',
    emphasis: true,
    accomp: rolledChord(['B1', 'B2', 'F#3', 'D4'], 0.54, 2.5, 0.028),
  },
  { pitch: 'A5', dur: 0.5, vel: 0.82 },
  { pitch: 'G5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'A#3'], 0.52, 2.3, 0.026),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.79 },
  { pitch: 'F#5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'G5',
    dur: 1.5,
    vel: 0.83,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.5, 2.4, 0.026),
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'A3'], 0.52, 2.8, 0.028),
  },

  // Climactic ascent over dark pedal G#
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.86,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'A3'], 0.54, 2.4, 0.026),
  },
  { pitch: 'B5', dur: 1.0, vel: 0.85 },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.9,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['G#1', 'G#2', 'E3', 'G#3'], 0.56, 2.6, 0.028),
  },
  { pitch: 'B5', dur: 0.5, vel: 0.84 },
  { pitch: 'A5', dur: 0.5, vel: 0.82 },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'C4'], 0.54, 2.4, 0.026),
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.8 },
  { pitch: 'E5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'D#5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'F#3', 'C4'], 0.52, 2.8, 0.03),
  },

  // Hypnotic arpeggio bridge back to Recapitulation
  {
    pitch: 'G#4',
    dur: 0.5,
    vel: 0.72,
    accomp: [n('G#1', 0.5, 2.5), n('G#2', 0.46, 2.4, 0.02)],
    section: 'Recapitulation',
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.74 },
  { pitch: 'E5', dur: 0.5, vel: 0.76 },
  { pitch: 'G#4', dur: 0.5, vel: 0.72 },
  { pitch: 'C#5', dur: 0.5, vel: 0.74 },
  { pitch: 'E5', dur: 0.5, vel: 0.76 },

  // Solemn return of the G#5 motif & C# minor coda
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.85,
    accomp: rolledChord(['C#2', 'C#3', 'G#3', 'E4'], 0.52, 2.9, 0.03),
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.84,
    accomp: rolledChord(['B1', 'B2', 'G#3', 'D#4'], 0.5, 2.8, 0.03),
  },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.86,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'C#4'], 0.54, 2.5, 0.028),
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.81 },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'A3'], 0.5, 2.3, 0.028),
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.82,
    harmony: 'B4',
    emphasis: true,
    accomp: rolledChord(['G#1', 'G#2', 'D#3', 'C4'], 0.52, 2.5, 0.028),
  },
  {
    pitch: 'E5',
    dur: 1.5,
    vel: 0.79,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.5, 2.6, 0.03),
    section: 'Coda',
  },
  { pitch: 'D#5', dur: 0.5, vel: 0.76 },
  { pitch: 'C#5', dur: 1.0, vel: 0.78 },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.76,
    accomp: [n('G#1', 0.46, 2.2), n('G#2', 0.44, 2.1, 0.02)],
  },
  { pitch: 'D#5', dur: 1.0, vel: 0.74 },
  {
    pitch: 'C#5',
    dur: 3.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3', 'G#3'], 0.52, 3.6, 0.038),
  },
];

// ============================================================================
// 3. Nocturne Op.9 No.2（降E大调夜曲）— Chopin · 肖邦
// Key: Eb Major | Bel-canto singing melody over warm romantic waltz bass
// ============================================================================
const NOCTURNE_OP9_2_STEPS: ScoreStep[] = [
  // Theme A1: World-famous opening phrase
  {
    pitch: 'Bb4',
    dur: 0.5,
    vel: 0.74,
    section: 'Theme A',
  },
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.85,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'Bb3'], 0.52, 2.8, 0.028),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.78 },
  { pitch: 'G5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.79,
    accomp: rolledChord(['D2', 'Bb2', 'F3', 'Ab3'], 0.48, 2.2, 0.026),
  },
  {
    pitch: 'Eb5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.5, 2.6, 0.028),
  },

  // Soaring C6 leap & lyrical descent
  { pitch: 'Bb4', dur: 0.5, vel: 0.74 },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.83,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.5, 2.2, 0.025),
  },
  { pitch: 'C5', dur: 0.5, vel: 0.75 },
  {
    pitch: 'C6',
    dur: 2.0,
    vel: 0.88,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.54, 2.8, 0.028),
  },
  { pitch: 'Bb5', dur: 0.5, vel: 0.82 },
  { pitch: 'Ab5', dur: 0.5, vel: 0.81 },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.48, 2.1, 0.024),
  },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['Bb1', 'Bb2', 'F3', 'Ab3'], 0.5, 2.2, 0.026),
  },
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.52, 2.7, 0.028),
  },

  // Measures 3-4: Tender Chopin turn & cadence
  { pitch: 'Bb4', dur: 0.5, vel: 0.75 },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.48, 2.2, 0.025),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['F2', 'C3', 'Ab3'], 0.5, 2.2, 0.026),
  },
  { pitch: 'G5', dur: 1.0, vel: 0.82 },
  { pitch: 'F5', dur: 0.5, vel: 0.79 },
  { pitch: 'Eb5', dur: 0.5, vel: 0.78 },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.79,
    accomp: rolledChord(['Bb1', 'F2', 'D3'], 0.48, 2.1, 0.025),
  },
  {
    pitch: 'Eb5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.5, 2.6, 0.028),
  },

  // Graceful ornamental bridge
  { pitch: 'F5', dur: 0.5, vel: 0.78, section: 'Theme A2' },
  { pitch: 'G5', dur: 1.0, vel: 0.8 },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.85,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'C4'], 0.52, 2.3, 0.026),
  },
  { pitch: 'G5', dur: 0.5, vel: 0.81 },
  { pitch: 'F5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['G2', 'Eb3', 'Bb3'], 0.48, 2.1, 0.025),
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.79,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.5, 2.2, 0.026),
  },
  {
    pitch: 'Eb5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.52, 2.7, 0.028),
  },

  // Theme B: Expressive Bb Major romantic yearning
  {
    pitch: 'Bb5',
    dur: 1.0,
    vel: 0.87,
    harmony: 'D5',
    emphasis: true,
    accomp: rolledChord(['Bb1', 'F2', 'Bb2', 'D3'], 0.54, 2.5, 0.028),
    section: 'Theme B',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.82 },
  { pitch: 'Bb5', dur: 0.5, vel: 0.83 },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'Eb3', 'A3'], 0.52, 2.3, 0.026),
  },
  { pitch: 'Bb5', dur: 1.0, vel: 0.84 },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.83,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.5, 2.2, 0.026),
  },
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.52, 2.7, 0.028),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.79 },
  { pitch: 'G5', dur: 0.5, vel: 0.81 },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['F2', 'C3', 'Eb3', 'Ab3'], 0.5, 2.3, 0.026),
  },
  { pitch: 'G5', dur: 0.5, vel: 0.81 },
  { pitch: 'F5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'Eb5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.48, 2.2, 0.026),
  },
  { pitch: 'D5', dur: 1.0, vel: 0.79 },
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['Bb1', 'F2', 'Bb2', 'D3'], 0.52, 2.7, 0.028),
  },

  // Soaring Bel-Canto Climax
  { pitch: 'G5', dur: 1.0, vel: 0.83, section: 'Climax' },
  { pitch: 'Ab5', dur: 1.0, vel: 0.85 },
  {
    pitch: 'Bb5',
    dur: 1.0,
    vel: 0.88,
    harmony: 'Eb5',
    emphasis: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'Bb3'], 0.55, 2.5, 0.026),
  },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.87,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3'], 0.54, 2.3, 0.026),
  },
  {
    pitch: 'D6',
    dur: 1.0,
    vel: 0.91,
    harmony: 'F5',
    emphasis: true,
    accomp: rolledChord(['Bb2', 'F3', 'Ab3', 'D4'], 0.56, 2.6, 0.028),
  },
  { pitch: 'C6', dur: 0.5, vel: 0.85 },
  { pitch: 'Bb5', dur: 0.5, vel: 0.84 },
  {
    pitch: 'Ab5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['F2', 'C3', 'Ab3'], 0.52, 2.2, 0.026),
  },
  { pitch: 'G5', dur: 1.0, vel: 0.83 },
  {
    pitch: 'F5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.52, 2.8, 0.03),
  },

  // Ornamented Reprise & Tender Coda
  { pitch: 'Bb4', dur: 0.5, vel: 0.76, section: 'Reprise' },
  {
    pitch: 'G5',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'Bb3'], 0.52, 2.6, 0.028),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.8 },
  { pitch: 'G5', dur: 0.5, vel: 0.81 },
  { pitch: 'Ab5', dur: 0.5, vel: 0.83 },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['D2', 'Bb2', 'F3'], 0.48, 2.1, 0.025),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'Eb5',
    dur: 1.5,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.5, 2.4, 0.026),
  },
  { pitch: 'G5', dur: 1.0, vel: 0.83 },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.89,
    harmony: 'Eb5',
    emphasis: true,
    accomp: rolledChord(['Ab2', 'Eb3', 'Ab3', 'C4'], 0.54, 2.5, 0.028),
  },
  {
    pitch: 'Bb5',
    dur: 1.0,
    vel: 0.85,
    accomp: rolledChord(['G2', 'Eb3', 'Bb3'], 0.5, 2.2, 0.026),
  },
  { pitch: 'Ab5', dur: 0.5, vel: 0.82 },
  { pitch: 'G5', dur: 0.5, vel: 0.81 },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'Ab3'], 0.5, 2.3, 0.028),
  },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.83,
    harmony: 'Bb4',
    emphasis: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3'], 0.52, 2.5, 0.028),
    section: 'Coda',
  },
  { pitch: 'F5', dur: 1.0, vel: 0.79 },
  { pitch: 'Eb5', dur: 1.0, vel: 0.8 },
  { pitch: 'D5', dur: 1.0, vel: 0.78 },
  { pitch: 'G5', dur: 1.0, vel: 0.81 },
  {
    pitch: 'Eb5',
    dur: 2.5,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3', 'Bb3', 'Eb4'], 0.52, 3.5, 0.036),
  },
];

// ============================================================================
// 4. Ballade pour Adeline（水边的阿狄丽娜）— Richard Clayderman · 克莱德曼
// Key: C Major | Sparkling waterside refrain over lush C - G - Am - F chords
// ============================================================================
const BALLADE_POUR_ADELINE_STEPS: ScoreStep[] = [
  // Intro: Crystalline waterside broken C-major shimmer
  {
    pitch: 'C5',
    dur: 0.5,
    vel: 0.74,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.48, 2.5, 0.026),
    section: 'Intro',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.77 },
  { pitch: 'C5', dur: 0.5, vel: 0.74 },
  { pitch: 'G5', dur: 0.5, vel: 0.77 },
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.76,
    accomp: [n('G2', 0.46, 2.0), n('D3', 0.44, 1.9, 0.02)],
  },
  { pitch: 'G5', dur: 0.5, vel: 0.78 },
  { pitch: 'E5', dur: 1.0, vel: 0.8 },
  { pitch: 'D5', dur: 0.5, vel: 0.76 },
  { pitch: 'C5', dur: 0.5, vel: 0.75 },
  {
    pitch: 'G4',
    dur: 1.0,
    vel: 0.76,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.48, 2.2, 0.026),
  },

  // Theme A: THE iconic Clayderman refrain (G5-G5-G5-G5-A5-B5-C6)
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3', 'G3'], 0.52, 2.5, 0.024),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.81 },
  { pitch: 'G5', dur: 0.5, vel: 0.82 },
  { pitch: 'G5', dur: 0.5, vel: 0.83 },
  { pitch: 'A5', dur: 0.5, vel: 0.84 },
  { pitch: 'B5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'C6',
    dur: 2.0,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'E3', 'C4'], 0.54, 2.7, 0.028),
  },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.5, 2.3, 0.024),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.8 },
  { pitch: 'E5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.5, 0.026),
  },

  // Phrase 2: Dm7 - G7 - C sparkling echo
  {
    pitch: 'F5',
    dur: 0.5,
    vel: 0.81,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.5, 2.4, 0.024),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.8 },
  { pitch: 'F5', dur: 0.5, vel: 0.81 },
  { pitch: 'F5', dur: 0.5, vel: 0.82 },
  { pitch: 'G5', dur: 0.5, vel: 0.83 },
  { pitch: 'A5', dur: 0.5, vel: 0.85 },
  {
    pitch: 'B5',
    dur: 2.0,
    vel: 0.87,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.52, 2.6, 0.028),
  },
  { pitch: 'A5', dur: 0.5, vel: 0.82 },
  { pitch: 'G5', dur: 0.5, vel: 0.81 },
  { pitch: 'F5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.52, 2.6, 0.028),
  },

  // Phrase 3: Warm Am - F - G7 - C sweep
  {
    pitch: 'E5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.5, 2.3, 0.024),
    section: 'Theme A2',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.8 },
  { pitch: 'E5', dur: 0.5, vel: 0.81 },
  { pitch: 'E5', dur: 0.5, vel: 0.82 },
  { pitch: 'F5', dur: 0.5, vel: 0.83 },
  { pitch: 'G5', dur: 0.5, vel: 0.84 },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.52, 2.6, 0.028),
  },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.48, 2.1, 0.024),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.8 },
  { pitch: 'E5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.5, 2.2, 0.026),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.8 },
  { pitch: 'D5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.52, 2.7, 0.028),
  },

  // Interlude: Cascading romantic waterside arpeggios & soaring bridge
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.5, 2.3, 0.024),
    section: 'Bridge',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.83 },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.88,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.54, 2.5, 0.026),
  },
  { pitch: 'B5', dur: 0.5, vel: 0.84 },
  { pitch: 'A5', dur: 0.5, vel: 0.82 },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.5, 2.2, 0.024),
  },
  { pitch: 'F5', dur: 1.0, vel: 0.81 },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.87,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.54, 2.5, 0.026),
  },
  { pitch: 'G5', dur: 1.0, vel: 0.83 },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.5, 2.2, 0.025),
  },
  {
    pitch: 'G5',
    dur: 2.0,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.52, 2.7, 0.028),
  },

  // Second soaring bridge crest
  { pitch: 'A5', dur: 1.0, vel: 0.85 },
  { pitch: 'B5', dur: 1.0, vel: 0.87 },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.9,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.56, 2.6, 0.028),
  },
  {
    pitch: 'D6',
    dur: 1.0,
    vel: 0.91,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.54, 2.4, 0.026),
  },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.89,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.54, 2.5, 0.028),
  },
  { pitch: 'B5', dur: 0.5, vel: 0.84 },
  { pitch: 'A5', dur: 0.5, vel: 0.83 },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.2, 0.026),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.81 },
  { pitch: 'E5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.52, 2.7, 0.028),
  },

  // Grand Reprise of the iconic refrain
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3', 'G3'], 0.54, 2.5, 0.024),
    section: 'Grand Reprise',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.83 },
  { pitch: 'G5', dur: 0.5, vel: 0.84 },
  { pitch: 'G5', dur: 0.5, vel: 0.85 },
  { pitch: 'A5', dur: 0.5, vel: 0.86 },
  { pitch: 'B5', dur: 1.0, vel: 0.88 },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.91,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['C2', 'G2', 'E3', 'C4'], 0.56, 2.6, 0.026),
  },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.85,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.3, 0.024),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.82 },
  { pitch: 'E5', dur: 1.0, vel: 0.81 },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.84,
    harmony: 'B4',
    emphasis: true,
    accomp: rolledChord(['G2', 'D3', 'F3', 'B3'], 0.54, 2.4, 0.026),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82 },
  { pitch: 'F5', dur: 0.5, vel: 0.83 },
  {
    pitch: 'G5',
    dur: 1.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.52, 2.5, 0.026),
    section: 'Coda',
  },
  { pitch: 'C6', dur: 0.5, vel: 0.85 },
  { pitch: 'B5', dur: 0.5, vel: 0.82 },
  { pitch: 'G5', dur: 0.5, vel: 0.8 },
  { pitch: 'E5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.3, 0.028),
  },
  {
    pitch: 'C5',
    dur: 2.5,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3', 'G3', 'C4'], 0.54, 3.4, 0.035),
  },
];

// ============================================================================
// 5. Für Elise（致爱丽丝）— Beethoven · 贝多芬
// Key: A Minor & C Major | The quintessential Piano Tiles 2 classical staple
// ============================================================================
const FUR_ELISE_STEPS: ScoreStep[] = [
  // Theme A1: Immortal E5-D#5-E5-D#5-E5-B4-D5-C5-A4 opening
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'D#5', dur: 0.5, vel: 0.8 },
  { pitch: 'E5', dur: 0.5, vel: 0.82 },
  { pitch: 'D#5', dur: 0.5, vel: 0.8 },
  { pitch: 'E5', dur: 0.5, vel: 0.83 },
  { pitch: 'B4', dur: 0.5, vel: 0.8 },
  { pitch: 'D5', dur: 0.5, vel: 0.81 },
  { pitch: 'C5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.4, 0.022),
  },
  { pitch: 'C4', dur: 0.5, vel: 0.76 },
  { pitch: 'E4', dur: 0.5, vel: 0.78 },
  { pitch: 'A4', dur: 0.5, vel: 0.8 },
  {
    pitch: 'B4',
    dur: 1.5,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'E3', 'G#3'], 0.5, 2.3, 0.022),
  },
  { pitch: 'E4', dur: 0.5, vel: 0.76 },
  { pitch: 'G#4', dur: 0.5, vel: 0.79 },
  { pitch: 'B4', dur: 0.5, vel: 0.81 },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.3, 0.022),
  },
  { pitch: 'E4', dur: 0.5, vel: 0.76 },

  // Answering phrase resolving to A4
  { pitch: 'E5', dur: 0.5, vel: 0.83 },
  { pitch: 'D#5', dur: 0.5, vel: 0.81 },
  { pitch: 'E5', dur: 0.5, vel: 0.83 },
  { pitch: 'D#5', dur: 0.5, vel: 0.81 },
  { pitch: 'E5', dur: 0.5, vel: 0.84 },
  { pitch: 'B4', dur: 0.5, vel: 0.8 },
  { pitch: 'D5', dur: 0.5, vel: 0.81 },
  { pitch: 'C5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.4, 0.022),
  },
  { pitch: 'C4', dur: 0.5, vel: 0.76 },
  { pitch: 'E4', dur: 0.5, vel: 0.78 },
  { pitch: 'A4', dur: 0.5, vel: 0.8 },
  {
    pitch: 'B4',
    dur: 1.5,
    vel: 0.83,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'E3', 'G#3'], 0.5, 2.3, 0.022),
  },
  { pitch: 'E4', dur: 0.5, vel: 0.77 },
  { pitch: 'C5', dur: 0.5, vel: 0.82 },
  { pitch: 'B4', dur: 0.5, vel: 0.8 },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.54, 2.5, 0.024),
  },

  // Theme B: Sparkling C Major bright section
  { pitch: 'B4', dur: 0.5, vel: 0.8, section: 'Theme B (C Major)' },
  { pitch: 'C5', dur: 0.5, vel: 0.82 },
  { pitch: 'D5', dur: 0.5, vel: 0.83 },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.52, 2.4, 0.022),
  },
  { pitch: 'G4', dur: 0.5, vel: 0.77 },
  { pitch: 'F5', dur: 0.5, vel: 0.85 },
  { pitch: 'E5', dur: 0.5, vel: 0.83 },
  {
    pitch: 'D5',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'G3', 'B3'], 0.52, 2.3, 0.022),
  },
  { pitch: 'F4', dur: 0.5, vel: 0.77 },
  { pitch: 'E5', dur: 0.5, vel: 0.84 },
  { pitch: 'D5', dur: 0.5, vel: 0.82 },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.3, 0.022),
  },
  { pitch: 'E4', dur: 0.5, vel: 0.77 },
  { pitch: 'D5', dur: 0.5, vel: 0.83 },
  { pitch: 'C5', dur: 0.5, vel: 0.81 },
  {
    pitch: 'B4',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'E3', 'G#3', 'B3'], 0.52, 2.5, 0.024),
  },

  // Spirited octave transition & rhythmic double-chord variation
  { pitch: 'E4', dur: 0.5, vel: 0.78, section: 'Variation' },
  { pitch: 'E5', dur: 0.5, vel: 0.84 },
  {
    pitch: 'E6',
    dur: 1.0,
    vel: 0.89,
    accomp: rolledChord(['E2', 'B2', 'E3'], 0.52, 2.2, 0.022),
  },
  {
    pitch: 'C6',
    dur: 1.0,
    vel: 0.88,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.54, 2.3, 0.024),
  },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.2, 0.022),
  },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.89,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.4, 0.024),
  },
  { pitch: 'G5', dur: 0.5, vel: 0.83 },
  { pitch: 'F5', dur: 0.5, vel: 0.82 },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.85,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.52, 2.2, 0.022),
  },
  {
    pitch: 'F5',
    dur: 1.0,
    vel: 0.87,
    harmony: 'D5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.54, 2.3, 0.024),
  },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.52, 2.3, 0.024),
  },
  {
    pitch: 'D#5',
    dur: 0.5,
    vel: 0.82,
  },
  { pitch: 'E5', dur: 0.5, vel: 0.83 },
  { pitch: 'D#5', dur: 0.5, vel: 0.81 },
  { pitch: 'E5', dur: 0.5, vel: 0.84 },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.84,
    harmony: 'G#4',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3'], 0.52, 2.3, 0.024),
  },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.84,
    phraseEnd: true,
  },

  // Lively Reprise & Grand Finale
  { pitch: 'E5', dur: 0.5, vel: 0.85, section: 'Reprise' },
  { pitch: 'D#5', dur: 0.5, vel: 0.83 },
  { pitch: 'E5', dur: 0.5, vel: 0.85 },
  { pitch: 'D#5', dur: 0.5, vel: 0.83 },
  { pitch: 'E5', dur: 0.5, vel: 0.86 },
  { pitch: 'B4', dur: 0.5, vel: 0.82 },
  { pitch: 'D5', dur: 0.5, vel: 0.83 },
  { pitch: 'C5', dur: 0.5, vel: 0.82 },
  {
    pitch: 'A4',
    dur: 1.5,
    vel: 0.86,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.54, 2.4, 0.022),
  },
  { pitch: 'C4', dur: 0.5, vel: 0.78 },
  { pitch: 'E4', dur: 0.5, vel: 0.8 },
  { pitch: 'A4', dur: 0.5, vel: 0.82 },
  {
    pitch: 'B4',
    dur: 1.5,
    vel: 0.85,
    accomp: rolledChord(['E2', 'E3', 'G#3', 'B3'], 0.54, 2.4, 0.022),
  },
  { pitch: 'E4', dur: 0.5, vel: 0.78 },
  { pitch: 'G#4', dur: 0.5, vel: 0.8 },
  { pitch: 'B4', dur: 0.5, vel: 0.82 },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.86,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.4, 0.022),
  },
  { pitch: 'E4', dur: 0.5, vel: 0.78 },
  { pitch: 'E5', dur: 0.5, vel: 0.86 },
  { pitch: 'D#5', dur: 0.5, vel: 0.84 },
  { pitch: 'E5', dur: 0.5, vel: 0.86 },
  { pitch: 'D#5', dur: 0.5, vel: 0.84 },
  { pitch: 'E5', dur: 0.5, vel: 0.87 },
  { pitch: 'B4', dur: 0.5, vel: 0.83 },
  { pitch: 'D5', dur: 0.5, vel: 0.84 },
  { pitch: 'C5', dur: 0.5, vel: 0.83 },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.88,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.56, 2.5, 0.024),
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.3, 0.024),
  },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.88,
    harmony: 'A4',
    emphasis: true,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.4, 0.024),
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.85,
    accomp: rolledChord(['E2', 'E3', 'G#3'], 0.54, 2.3, 0.024),
  },
  {
    pitch: 'A4',
    dur: 2.5,
    vel: 0.88,
    phraseEnd: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C4', 'E4'], 0.56, 3.3, 0.03),
  },
];

// ============================================================================
// 6. Flower Dance（花之舞）— DJ Okawari
// Key: F# Minor / A Major | Shimmering emotional piano ostinato & soaring chorus
// ============================================================================
const FLOWER_DANCE_STEPS: ScoreStep[] = [
  // Intro: Iconic shimmering F#m / D - E - C#m - F#m ostinato
  {
    pitch: 'C#5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.52, 2.4, 0.022),
    section: 'Intro Ostinato',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.82 },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'A5', dur: 0.5, vel: 0.86 },
  { pitch: 'G#5', dur: 0.5, vel: 0.83 },
  { pitch: 'F#5', dur: 0.5, vel: 0.81 },
  { pitch: 'E5', dur: 0.5, vel: 0.8 },
  { pitch: 'C#5', dur: 0.5, vel: 0.79 },
  {
    pitch: 'B4',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.52, 2.4, 0.022),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82 },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'B5', dur: 0.5, vel: 0.87 },
  { pitch: 'A5', dur: 0.5, vel: 0.84 },
  { pitch: 'G#5', dur: 0.5, vel: 0.82 },
  { pitch: 'F#5', dur: 0.5, vel: 0.81 },
  { pitch: 'E5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'C#5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.52, 2.4, 0.022),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82 },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'A5', dur: 0.5, vel: 0.86 },
  { pitch: 'G#5', dur: 0.5, vel: 0.83 },
  { pitch: 'E5', dur: 0.5, vel: 0.81 },
  { pitch: 'C#5', dur: 0.5, vel: 0.8 },
  { pitch: 'B4', dur: 0.5, vel: 0.78 },
  {
    pitch: 'A4',
    dur: 0.5,
    vel: 0.79,
    accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.52, 2.6, 0.024),
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.81 },
  { pitch: 'F#5', dur: 1.0, vel: 0.84 },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  {
    pitch: 'A5',
    dur: 1.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.5, 2.5, 0.024),
  },

  // Theme A: Expressive flowing melody over lush chords
  {
    pitch: 'C#5',
    dur: 0.5,
    vel: 0.82,
    section: 'Theme A',
  },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.4, 0.022),
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'A5', dur: 1.0, vel: 0.87 },
  { pitch: 'G#5', dur: 0.5, vel: 0.83 },
  { pitch: 'F#5', dur: 0.5, vel: 0.82 },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.52, 2.4, 0.022),
  },
  { pitch: 'B4', dur: 0.5, vel: 0.8 },
  { pitch: 'E5', dur: 0.5, vel: 0.82 },
  {
    pitch: 'G#5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.52, 2.6, 0.026),
  },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['C#2', 'G#2', 'E3', 'G#3'], 0.52, 2.4, 0.022),
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'F#5', dur: 0.5, vel: 0.83 },
  { pitch: 'E5', dur: 0.5, vel: 0.82 },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.52, 2.4, 0.024),
  },
  { pitch: 'C#5', dur: 0.5, vel: 0.81 },
  { pitch: 'E5', dur: 0.5, vel: 0.83 },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.87,
    phraseEnd: true,
    accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.54, 2.7, 0.026),
  },

  // Chorus: Exhilarating sweeping blossom flight & climax double chords
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.9,
    harmony: 'F#5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.56, 2.6, 0.024),
    section: 'Chorus',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.88 },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.92,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3', 'B3'], 0.56, 2.6, 0.024),
  },
  { pitch: 'B5', dur: 0.5, vel: 0.86 },
  { pitch: 'A5', dur: 0.5, vel: 0.85 },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'F#5', dur: 0.5, vel: 0.84 },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.87,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.54, 2.4, 0.024),
  },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.89,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['C#2', 'G#2', 'E3'], 0.54, 2.5, 0.024),
  },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3', 'C#4'], 0.56, 2.8, 0.026),
  },

  // Chorus Part 2: Soaring emotional crest before the Blossom Flurry
  {
    pitch: 'D6',
    dur: 1.0,
    vel: 0.91,
    harmony: 'F#5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.56, 2.6, 0.024),
  },
  { pitch: 'C#6', dur: 0.5, vel: 0.88 },
  { pitch: 'B5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.54, 2.4, 0.024),
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.85 },
  { pitch: 'A5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'B5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3', 'B3'], 0.56, 2.8, 0.026),
  },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.91,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['C#2', 'G#2', 'C#3', 'E3'], 0.56, 2.5, 0.024),
  },
  { pitch: 'B5', dur: 1.0, vel: 0.87 },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.54, 2.4, 0.024),
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'F#5', dur: 0.5, vel: 0.84 },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.87,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.54, 2.7, 0.026),
  },

  // Rapid shimmering blossom cascade (the signature high-speed piano run!)
  {
    pitch: 'C#6',
    dur: 0.5,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.3, 0.02),
    section: 'Blossom Flurry',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.86 },
  { pitch: 'A5', dur: 0.5, vel: 0.85 },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'A5', dur: 0.5, vel: 0.86 },
  { pitch: 'B5', dur: 0.5, vel: 0.88 },
  {
    pitch: 'C#6',
    dur: 0.5,
    vel: 0.9,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.3, 0.02),
  },
  { pitch: 'E6', dur: 0.5, vel: 0.92 },
  { pitch: 'D6', dur: 0.5, vel: 0.89 },
  { pitch: 'C#6', dur: 0.5, vel: 0.88 },
  { pitch: 'B5', dur: 0.5, vel: 0.86 },
  { pitch: 'A5', dur: 0.5, vel: 0.85 },
  {
    pitch: 'G#5',
    dur: 0.5,
    vel: 0.85,
    accomp: rolledChord(['C#2', 'G#2', 'E3'], 0.54, 2.3, 0.02),
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.84 },
  { pitch: 'E5', dur: 0.5, vel: 0.83 },
  { pitch: 'F#5', dur: 0.5, vel: 0.85 },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.9,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.55, 2.4, 0.022),
  },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.91,
    harmony: 'D5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.56, 2.5, 0.024),
  },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.92,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.55, 2.4, 0.022),
  },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.91,
    harmony: 'G#5',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.5, 0.024),
  },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.9,
    accomp: rolledChord(['C#2', 'G#2', 'E3'], 0.54, 2.4, 0.024),
  },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.89,
    harmony: 'A4',
    emphasis: true,
    accomp: rolledChord(['F#2', 'C#3', 'F#3'], 0.54, 2.5, 0.024),
  },
  {
    pitch: 'G#5',
    dur: 1.5,
    vel: 0.87,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.52, 2.5, 0.026),
  },

  // Outro: Petals drifting softly back to the opening ostinato
  {
    pitch: 'C#5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.5, 2.4, 0.024),
    section: 'Outro',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.82 },
  { pitch: 'G#5', dur: 0.5, vel: 0.84 },
  { pitch: 'A5', dur: 0.5, vel: 0.85 },
  { pitch: 'G#5', dur: 0.5, vel: 0.82 },
  { pitch: 'F#5', dur: 0.5, vel: 0.8 },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.81,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.5, 2.3, 0.026),
  },
  { pitch: 'C#5', dur: 1.0, vel: 0.79 },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.84,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.52, 2.6, 0.028),
  },
  { pitch: 'G#5', dur: 1.0, vel: 0.81 },
  {
    pitch: 'F#5',
    dur: 2.5,
    vel: 0.85,
    phraseEnd: true,
    accomp: rolledChord(['F#1', 'F#2', 'C#3', 'F#3', 'A3', 'C#4'], 0.54, 3.5, 0.034),
  },
];

// ============================================================================
// 7. Turkish March（土耳其进行曲）— Mozart · 莫扎特
// Key: A Minor -> A Major | Virtuosic Level 15 Finale (Rondo alla Turca)
// ============================================================================
const TURKISH_MARCH_STEPS: ScoreStep[] = [
  // Theme A: Iconic Rondo alla Turca opening (A Minor)
  { pitch: 'B4', dur: 0.5, vel: 0.84, section: 'Theme A (A Minor)' },
  { pitch: 'A4', dur: 0.5, vel: 0.82 },
  { pitch: 'G#4', dur: 0.5, vel: 0.82 },
  { pitch: 'A4', dur: 0.5, vel: 0.84 },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.88,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.1, 0.018),
  },
  { pitch: 'D5', dur: 0.5, vel: 0.85 },
  { pitch: 'C5', dur: 0.5, vel: 0.83 },
  { pitch: 'B4', dur: 0.5, vel: 0.83 },
  { pitch: 'C5', dur: 0.5, vel: 0.85 },
  {
    pitch: 'E5',
    dur: 1.5,
    vel: 0.89,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.1, 0.018),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.86 },
  { pitch: 'E5', dur: 0.5, vel: 0.85 },
  { pitch: 'D#5', dur: 0.5, vel: 0.85 },
  { pitch: 'E5', dur: 0.5, vel: 0.87 },
  {
    pitch: 'B5',
    dur: 0.5,
    vel: 0.9,
    accomp: [n('A2', 0.52, 1.8), n('E3', 0.48, 1.7, 0.016)],
  },
  { pitch: 'A5', dur: 0.5, vel: 0.88 },
  { pitch: 'G#5', dur: 0.5, vel: 0.88 },
  { pitch: 'A5', dur: 0.5, vel: 0.89 },
  { pitch: 'B5', dur: 0.5, vel: 0.91 },
  { pitch: 'A5', dur: 0.5, vel: 0.89 },
  { pitch: 'G#5', dur: 0.5, vel: 0.88 },
  { pitch: 'A5', dur: 0.5, vel: 0.9 },
  {
    pitch: 'C6',
    dur: 2.0,
    vel: 0.92,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.5, 0.02),
  },

  // Crisp classical answering cadence (Am -> C -> B7 -> Em)
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.86,
    accomp: [n('A2', 0.5, 1.8), n('C3', 0.48, 1.7, 0.015)],
  },
  { pitch: 'C6', dur: 0.5, vel: 0.89 },
  { pitch: 'B5', dur: 0.5, vel: 0.87 },
  { pitch: 'A5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.52, 1.9, 0.018),
  },
  { pitch: 'A5', dur: 0.5, vel: 0.87 },
  { pitch: 'B5', dur: 0.5, vel: 0.88 },
  { pitch: 'A5', dur: 0.5, vel: 0.87 },
  { pitch: 'G5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.54, 2.0, 0.018),
  },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.89,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G3'], 0.54, 2.5, 0.02),
  },

  // Theme B: Staccato C Major / A Minor spirited march
  { pitch: 'C5', dur: 0.5, vel: 0.84, section: 'Theme B (March)' },
  { pitch: 'D5', dur: 0.5, vel: 0.85 },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.9,
    harmony: 'C5',
    emphasis: true,
    accomp: rolledChord(['C3', 'G3', 'C4'], 0.56, 2.2, 0.02),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.85 },
  { pitch: 'F5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.91,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.56, 2.2, 0.02),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.85 },
  { pitch: 'F5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.88,
    accomp: [n('G2', 0.52, 1.8), n('D3', 0.48, 1.7, 0.016)],
  },
  { pitch: 'F5', dur: 0.5, vel: 0.86 },
  { pitch: 'E5', dur: 0.5, vel: 0.85 },
  { pitch: 'D5', dur: 0.5, vel: 0.84 },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.1, 0.02),
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.89,
    harmony: 'G#4',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.3, 0.02),
  },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.6, 0.022),
  },

  // Spirited A Minor Reprise before the A Major Breakthrough
  { pitch: 'B4', dur: 0.5, vel: 0.85, section: 'A Minor Sprint' },
  { pitch: 'A4', dur: 0.5, vel: 0.83 },
  { pitch: 'G#4', dur: 0.5, vel: 0.83 },
  { pitch: 'A4', dur: 0.5, vel: 0.85 },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.89,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3'], 0.54, 2.1, 0.018),
  },
  { pitch: 'D5', dur: 0.5, vel: 0.86 },
  { pitch: 'C5', dur: 0.5, vel: 0.84 },
  { pitch: 'B4', dur: 0.5, vel: 0.84 },
  { pitch: 'C5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'E5',
    dur: 1.5,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.56, 2.1, 0.018),
  },
  { pitch: 'F5', dur: 0.5, vel: 0.87 },
  { pitch: 'E5', dur: 0.5, vel: 0.86 },
  { pitch: 'D5', dur: 0.5, vel: 0.85 },
  { pitch: 'C5', dur: 0.5, vel: 0.85 },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.0, 0.018),
  },
  {
    pitch: 'E5',
    dur: 1.5,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.4, 0.02),
  },

  // Theme C: TRIUMPHANT A MAJOR OCTAVE MARCH (Janissary Finale!)
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.92,
    harmony: 'A4',
    emphasis: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C#4'], 0.58, 2.4, 0.02),
    section: 'A Major Finale',
  },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.91,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.56, 2.2, 0.02),
  },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.94,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.58, 2.4, 0.02),
  },
  { pitch: 'C#6', dur: 0.5, vel: 0.9 },
  { pitch: 'B5', dur: 0.5, vel: 0.88 },
  { pitch: 'A5', dur: 0.5, vel: 0.87 },
  { pitch: 'G#5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.87,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.0, 0.018),
  },
  { pitch: 'G#5', dur: 0.5, vel: 0.87 },
  { pitch: 'A5', dur: 0.5, vel: 0.88 },
  { pitch: 'B5', dur: 0.5, vel: 0.89 },
  {
    pitch: 'G#5',
    dur: 1.0,
    vel: 0.91,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.3, 0.02),
  },
  { pitch: 'E5', dur: 1.0, vel: 0.86 },

  // Second triumphant A Major march phrase
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.92,
    harmony: 'C#5',
    emphasis: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'C#4'], 0.58, 2.4, 0.02),
  },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.9,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.54, 2.2, 0.02),
  },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.94,
    harmony: 'E5',
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.58, 2.4, 0.02),
  },
  { pitch: 'D6', dur: 0.5, vel: 0.92 },
  { pitch: 'C#6', dur: 0.5, vel: 0.9 },
  {
    pitch: 'B5',
    dur: 0.5,
    vel: 0.89,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.0, 0.018),
  },
  { pitch: 'A5', dur: 0.5, vel: 0.88 },
  { pitch: 'G#5', dur: 0.5, vel: 0.87 },
  { pitch: 'A5', dur: 0.5, vel: 0.88 },
  { pitch: 'B5', dur: 0.5, vel: 0.9 },
  { pitch: 'G#5', dur: 0.5, vel: 0.88 },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.93,
    phraseEnd: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C#4'], 0.58, 2.6, 0.022),
  },

  // Virtuosic Coda: Rapid A-major cascade & grand octave fanfare
  {
    pitch: 'C#6',
    dur: 0.5,
    vel: 0.91,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.54, 2.0, 0.018),
    section: 'Virtuoso Coda',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.89 },
  { pitch: 'A5', dur: 0.5, vel: 0.88 },
  { pitch: 'G#5', dur: 0.5, vel: 0.87 },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.87,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.0, 0.018),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.86 },
  { pitch: 'D5', dur: 0.5, vel: 0.85 },
  { pitch: 'C#5', dur: 0.5, vel: 0.86 },
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.87,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.54, 2.0, 0.018),
  },
  { pitch: 'E5', dur: 0.5, vel: 0.88 },
  { pitch: 'F#5', dur: 0.5, vel: 0.89 },
  { pitch: 'G#5', dur: 0.5, vel: 0.9 },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.91,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.0, 0.018),
  },
  { pitch: 'B5', dur: 0.5, vel: 0.92 },
  { pitch: 'C#6', dur: 1.0, vel: 0.94 },
  {
    pitch: 'B5',
    dur: 1.0,
    vel: 0.92,
    harmony: 'D5',
    emphasis: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.58, 2.3, 0.02),
  },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.94,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.3, 0.02),
  },
  {
    pitch: 'E6',
    dur: 1.0,
    vel: 0.96,
    harmony: 'A5',
    emphasis: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C#4'], 0.6, 2.6, 0.022),
  },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.92,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.2, 0.02),
  },
  {
    pitch: 'A5',
    dur: 2.5,
    vel: 0.96,
    phraseEnd: true,
    accomp: rolledChord(['A1', 'A2', 'E3', 'A3', 'C#4', 'E4'], 0.6, 3.4, 0.026),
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
    bpm: 74,
    baseBeatsPerSecond: 2.3,
    difficulty: 'easy',
    difficultyLabel: '静谧柔光',
    previewRange: { startBeat: 0, endBeat: 20 },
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
    bpm: 76,
    baseBeatsPerSecond: 2.4,
    difficulty: 'easy',
    difficultyLabel: '深沉柔情',
    previewRange: { startBeat: 12, endBeat: 32 },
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
    bpm: 80,
    baseBeatsPerSecond: 2.55,
    difficulty: 'medium',
    difficultyLabel: '优雅浪漫',
    previewRange: { startBeat: 0, endBeat: 20 },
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
    bpm: 86,
    baseBeatsPerSecond: 2.7,
    difficulty: 'medium',
    difficultyLabel: '清澈浪漫',
    previewRange: { startBeat: 6, endBeat: 26 },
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
    bpm: 96,
    baseBeatsPerSecond: 2.85,
    difficulty: 'medium',
    difficultyLabel: '经典灵动',
    previewRange: { startBeat: 0, endBeat: 18 },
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
    bpm: 104,
    baseBeatsPerSecond: 2.95,
    difficulty: 'hard',
    difficultyLabel: '流光溢彩',
    previewRange: { startBeat: 0, endBeat: 20 },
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
    bpm: 122,
    baseBeatsPerSecond: 3.1,
    difficulty: 'hard',
    difficultyLabel: '终极炫技',
    previewRange: { startBeat: 0, endBeat: 18 },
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
