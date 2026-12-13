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
// 1. Canon in D（D大调卡农）— Pachelbel · 帕赫贝尔
// Key: D Major | Progression: D - A - Bm - F#m - G - D - G - A
// ============================================================================
const CANON_IN_D_STEPS: ScoreStep[] = [
  // Theme A: Iconic lyrical descending canon melody (Beats 0–16)
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.84,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.55, 2.7, 0.03),
    section: 'Theme A',
  },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.8,
    accomp: rolledChord(['A1', 'E2', 'A2', 'C#3'], 0.53, 2.7, 0.03),
    section: 'Theme A',
  },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.82,
    accomp: rolledChord(['B1', 'F#2', 'B2', 'D3'], 0.54, 2.7, 0.03),
    section: 'Theme A',
  },
  {
    pitch: 'C#5',
    dur: 2.0,
    vel: 0.78,
    phraseEnd: true,
    accomp: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.52, 2.7, 0.03),
    section: 'Theme A',
  },
  {
    pitch: 'B4',
    dur: 2.0,
    vel: 0.8,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.54, 2.7, 0.03),
    section: 'Theme A',
  },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.78,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.52, 2.7, 0.03),
    section: 'Theme A',
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['G2', 'D3', 'G3'], 0.54, 2.2, 0.028),
    section: 'Theme A',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.82, accomp: [n('B3', 0.45, 1.7)], section: 'Theme A' },
  {
    pitch: 'C#5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.55, 2.7, 0.03),
    section: 'Theme A',
  },

  // Variation 1: Singing quarter-note canon counterpoint (Beats 16–32)
  {
    pitch: 'F#5',
    dur: 1.0,
    harmony: 'D5',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.56, 2.3, 0.026),
    section: 'Variation 1',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.82, accomp: [n('D4', 0.46, 1.7)], section: 'Variation 1' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.54, 2.2, 0.026),
    section: 'Variation 1',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.78, accomp: [n('A3', 0.46, 1.7)], section: 'Variation 1' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.54, 2.2, 0.026),
    section: 'Variation 1',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.78, accomp: [n('B3', 0.46, 1.7)], section: 'Variation 1' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.54, 2.2, 0.026),
    section: 'Variation 1',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.78, accomp: [n('C#4', 0.46, 1.7)], section: 'Variation 1' },
  {
    pitch: 'D5',
    dur: 1.0,
    harmony: 'B4',
    emphasis: true,
    vel: 0.84,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.3, 0.026),
    section: 'Variation 1',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.76, accomp: [n('G3', 0.45, 1.7)], section: 'Variation 1' },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.55, 2.2, 0.026),
    section: 'Variation 1',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.84, accomp: [n('A3', 0.48, 1.7)], section: 'Variation 1' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.55, 2.2, 0.026),
    section: 'Variation 1',
  },
  { pitch: 'B5', dur: 1.0, vel: 0.86, accomp: [n('D4', 0.48, 1.7)], section: 'Variation 1' },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.56, 2.6, 0.026),
    section: 'Variation 1',
  },

  // Variation 2: Flowing 8th-note melodic variation (Beats 32–48)
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.58, 2.2, 0.022),
    section: 'Variation 2',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.8, section: 'Variation 2' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, accomp: [n('D4', 0.48, 1.5)], section: 'Variation 2' },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Variation 2' },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.2, 0.022),
    section: 'Variation 2',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.78, section: 'Variation 2' },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, accomp: [n('E4', 0.48, 1.5)], section: 'Variation 2' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Variation 2' },
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.58, 2.2, 0.022),
    section: 'Variation 2',
  },
  { pitch: 'B4', dur: 0.5, vel: 0.78, section: 'Variation 2' },
  { pitch: 'D5', dur: 0.5, vel: 0.82, accomp: [n('F#3', 0.48, 1.5)], section: 'Variation 2' },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: 'Variation 2' },
  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.58, 2.2, 0.022),
    section: 'Variation 2',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Variation 2' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, accomp: [n('C#4', 0.48, 1.5)], section: 'Variation 2' },
  { pitch: 'C#5', dur: 0.5, vel: 0.78, section: 'Variation 2' },
  {
    pitch: 'B4',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.2, 0.022),
    section: 'Variation 2',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Variation 2' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, accomp: [n('D4', 0.48, 1.5)], section: 'Variation 2' },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: 'Variation 2' },
  {
    pitch: 'E5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.58, 2.2, 0.022),
    section: 'Variation 2',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.8, section: 'Variation 2' },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, accomp: [n('A3', 0.48, 1.5)], section: 'Variation 2' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Variation 2' },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.2, 0.022),
    section: 'Variation 2',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.88, section: 'Variation 2' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, accomp: [n('D4', 0.5, 1.5)], section: 'Variation 2' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Variation 2' },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.2, 0.022),
    section: 'Variation 2',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Variation 2' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    accomp: [n('E4', 0.5, 1.8)],
    section: 'Variation 2',
  },

  // Climax: Joyful climbing cascade (Beats 48–66)
  {
    pitch: 'D6',
    dur: 1.0,
    harmony: 'F#5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.62, 2.4, 0.022),
    section: 'Climax',
  },
  { pitch: 'C#6', dur: 0.5, vel: 0.86, section: 'Climax' },
  { pitch: 'D6', dur: 0.5, vel: 0.88, section: 'Climax' },
  {
    pitch: 'E6',
    dur: 0.5,
    vel: 0.92,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { pitch: 'C#6', dur: 0.5, vel: 0.86, section: 'Climax' },
  { pitch: 'A5', dur: 0.5, vel: 0.84, accomp: [n('E4', 0.52, 1.6)], section: 'Climax' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Climax' },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Climax' },
  { pitch: 'D6', dur: 0.5, vel: 0.9, accomp: [n('F#4', 0.52, 1.6)], section: 'Climax' },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Climax' },
  {
    pitch: 'C#6',
    dur: 1.0,
    vel: 0.9,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.62, 2.3, 0.022),
    section: 'Climax',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.84, section: 'Climax' },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Climax' },
  {
    pitch: 'B5',
    dur: 0.5,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Climax' },
  { pitch: 'D6', dur: 0.5, vel: 0.9, accomp: [n('G4', 0.52, 1.6)], section: 'Climax' },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Climax' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.62, 2.3, 0.022),
    section: 'Climax',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Climax' },
  { pitch: 'D5', dur: 0.5, vel: 0.8, section: 'Climax' },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.88, section: 'Climax' },
  { pitch: 'D6', dur: 0.5, vel: 0.9, accomp: [n('G4', 0.52, 1.6)], section: 'Climax' },
  { pitch: 'E6', dur: 0.5, vel: 0.92, section: 'Climax' },
  {
    pitch: 'C#6',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4', 'E4'], 0.62, 2.7, 0.025),
    section: 'Climax',
  },

  // Outro: Warm reprise & blooming D-major cadence hold (Beats 64–82)
  {
    pitch: 'F#5',
    dur: 1.0,
    harmony: 'D5',
    emphasis: true,
    vel: 0.84,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.028),
    section: 'Outro',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.8, accomp: [n('D4', 0.45, 1.8)], section: 'Outro' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.52, 2.4, 0.028),
    section: 'Outro',
  },
  { pitch: 'C#5', dur: 1.0, vel: 0.76, section: 'Outro' },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.52, 2.4, 0.028),
    section: 'Outro',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.78, section: 'Outro' },
  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.76,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.5, 2.4, 0.028),
    section: 'Outro',
  },
  { pitch: 'A4', dur: 1.0, vel: 0.74, section: 'Outro' },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.4, 0.028),
    section: 'Outro',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.8, section: 'Outro' },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.76,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.52, 2.4, 0.028),
    section: 'Outro',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.82, section: 'Outro' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.4, 0.028),
    section: 'Outro',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.78, section: 'Outro' },
  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.54, 2.4, 0.028),
    section: 'Outro',
  },
  {
    pitch: 'D5',
    dur: 3.0,
    vel: 0.88,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.56, 3.6, 0.032),
      n('D4', 0.66, 3.5, 0.16),
      n('F#4', 0.72, 3.5, 0.195),
      n('A4', 0.76, 3.6, 0.23),
    ],
    section: 'Outro',
  },
];

// ============================================================================
// 2. Kiss The Rain（雨的印记）— Yiruma · 李闰珉
// Key: G Major | Progression: G - D/F# - Em7 - Bm7 - C - G/B - Am7 - D
// ============================================================================
const KISS_THE_RAIN_STEPS: ScoreStep[] = [
  // Theme A: Iconic gentle raindrop motif (Beats 0–32)
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.78,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.8, section: 'Theme A' },
  { pitch: 'A5', dur: 1.0, vel: 0.82, accomp: [n('G3', 0.45, 1.8)], section: 'Theme A' },
  { pitch: 'B5', dur: 1.0, vel: 0.86, accomp: [n('D4', 0.46, 1.8)], section: 'Theme A' },
  { pitch: 'A5', dur: 1.0, vel: 0.8, section: 'Theme A' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['F#2', 'D3', 'A3'], 0.52, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.76, section: 'Theme A' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: [n('A3', 0.46, 2.3), n('D4', 0.48, 2.3)],
    section: 'Theme A',
  },

  {
    pitch: 'B4',
    dur: 0.5,
    vel: 0.74,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.52, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'C5', dur: 0.5, vel: 0.76, section: 'Theme A' },
  { pitch: 'D5', dur: 1.0, vel: 0.8, accomp: [n('E3', 0.45, 1.8)], section: 'Theme A' },
  { pitch: 'E5', dur: 1.0, vel: 0.84, accomp: [n('B3', 0.46, 1.8)], section: 'Theme A' },
  { pitch: 'D5', dur: 1.0, vel: 0.78, section: 'Theme A' },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['B2', 'F#3', 'A3'], 0.52, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.76, section: 'Theme A' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: [n('F#3', 0.46, 2.3), n('B3', 0.48, 2.3)],
    section: 'Theme A',
  },

  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.54, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.84, accomp: [n('C4', 0.46, 1.8)], section: 'Theme A' },
  { pitch: 'A5', dur: 1.0, vel: 0.86, section: 'Theme A' },
  { pitch: 'G5', dur: 1.0, vel: 0.8, section: 'Theme A' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['B2', 'G3', 'D4'], 0.54, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.82, section: 'Theme A' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: [n('G3', 0.46, 2.3), n('B3', 0.48, 2.3)],
    section: 'Theme A',
  },

  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.8, section: 'Theme A' },
  { pitch: 'E5', dur: 1.0, vel: 0.84, accomp: [n('G3', 0.46, 1.8)], section: 'Theme A' },
  { pitch: 'G5', dur: 1.0, vel: 0.86, section: 'Theme A' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.5, 0.03),
    section: 'Theme A',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.78, section: 'Theme A' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.6, 0.03),
    section: 'Theme A',
  },

  // Theme A': Sparkling raindrop variation (Beats 32–48)
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.4, 0.028),
    section: "Theme A'",
  },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: "Theme A'" },
  { pitch: 'A5', dur: 1.0, vel: 0.86, accomp: [n('D4', 0.48, 1.7)], section: "Theme A'" },
  {
    pitch: 'B5',
    dur: 1.0,
    harmony: 'D5',
    emphasis: true,
    vel: 0.88,
    accomp: [n('G3', 0.5, 1.8)],
    section: "Theme A'",
  },
  { pitch: 'A5', dur: 0.5, vel: 0.82, section: "Theme A'" },
  { pitch: 'G5', dur: 0.5, vel: 0.8, section: "Theme A'" },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['F#2', 'D3', 'A3'], 0.56, 2.5, 0.028),
    section: "Theme A'",
  },
  { pitch: 'G5', dur: 1.0, vel: 0.84, section: "Theme A'" },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: [n('D4', 0.5, 2.3), n('F#4', 0.48, 2.3)],
    section: "Theme A'",
  },

  {
    pitch: 'B5',
    dur: 1.0,
    harmony: 'G5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.58, 2.4, 0.026),
    section: "Theme A'",
  },
  { pitch: 'A5', dur: 0.5, vel: 0.82, section: "Theme A'" },
  { pitch: 'G5', dur: 0.5, vel: 0.8, section: "Theme A'" },
  { pitch: 'E5', dur: 1.0, vel: 0.82, accomp: [n('B3', 0.48, 1.7)], section: "Theme A'" },
  { pitch: 'D5', dur: 1.0, vel: 0.8, section: "Theme A'" },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.56, 2.5, 0.028),
    section: "Theme A'",
  },
  { pitch: 'E5', dur: 1.0, vel: 0.78, section: "Theme A'" },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: [n('F#3', 0.48, 2.3), n('A3', 0.48, 2.3)],
    section: "Theme A'",
  },

  // Chorus: Emotional soaring rain (Beats 48–80)
  {
    pitch: 'E5',
    dur: 1.0,
    harmony: 'C5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'E3', 'C4'], 0.6, 2.5, 0.024),
    section: 'Chorus',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  { pitch: 'C6', dur: 0.5, vel: 0.88, section: 'Chorus' },
  { pitch: 'B5', dur: 1.0, vel: 0.88, accomp: [n('G3', 0.5, 1.7)], section: 'Chorus' },
  { pitch: 'A5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['B2', 'G3', 'D4'], 0.6, 2.4, 0.024),
    section: 'Chorus',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'D6', dur: 1.0, vel: 0.92, accomp: [n('G4', 0.52, 1.8)], section: 'Chorus' },
  { pitch: 'B5', dur: 1.0, vel: 0.86, section: 'Chorus' },
  { pitch: 'G5', dur: 1.0, vel: 0.82, section: 'Chorus' },

  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.6, 2.4, 0.024),
    section: 'Chorus',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'C6', dur: 1.0, vel: 0.9, accomp: [n('E4', 0.52, 1.8)], section: 'Chorus' },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'A5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  { pitch: 'G5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.6, 2.5, 0.024),
    section: 'Chorus',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  { pitch: 'A5', dur: 1.0, vel: 0.88, accomp: [n('D4', 0.52, 1.8)], section: 'Chorus' },
  {
    pitch: 'D6',
    dur: 2.0,
    vel: 0.92,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.58, 2.6, 0.026),
    section: 'Chorus',
  },

  {
    pitch: 'E6',
    dur: 1.0,
    harmony: 'C6',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['C2', 'G2', 'E3', 'C4'], 0.62, 2.5, 0.022),
    section: 'Chorus',
  },
  { pitch: 'D6', dur: 0.5, vel: 0.88, section: 'Chorus' },
  { pitch: 'C6', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'B5', dur: 1.0, vel: 0.86, accomp: [n('G3', 0.5, 1.7)], section: 'Chorus' },
  { pitch: 'A5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  {
    pitch: 'B5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['B2', 'G3', 'D4'], 0.58, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  { pitch: 'G5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  { pitch: 'D5', dur: 1.0, vel: 0.8, accomp: [n('B3', 0.48, 1.7)], section: 'Chorus' },
  { pitch: 'G5', dur: 1.0, vel: 0.82, section: 'Chorus' },

  {
    pitch: 'E5',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.56, 2.4, 0.028),
    section: 'Chorus',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  { pitch: 'A5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  { pitch: 'B5', dur: 1.0, vel: 0.86, accomp: [n('E4', 0.48, 1.7)], section: 'Chorus' },
  { pitch: 'A5', dur: 1.0, vel: 0.82, section: 'Chorus' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.56, 2.5, 0.028),
    section: 'Chorus',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.8, section: 'Chorus' },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.6, 0.03),
    section: 'Chorus',
  },

  // Outro: Delicate raindrop cadence (Beats 80–95)
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.03),
    section: 'Outro',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.8, section: 'Outro' },
  { pitch: 'A5', dur: 1.0, vel: 0.82, accomp: [n('D4', 0.44, 1.8)], section: 'Outro' },
  { pitch: 'B5', dur: 1.0, vel: 0.82, section: 'Outro' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['F#2', 'D3', 'A3'], 0.5, 2.5, 0.03),
    section: 'Outro',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.76, section: 'Outro' },
  { pitch: 'F#5', dur: 1.0, vel: 0.74, section: 'Outro' },
  { pitch: 'D5', dur: 1.0, vel: 0.74, section: 'Outro' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.5, 2.4, 0.03),
    section: 'Outro',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.78, section: 'Outro' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.5, 2.4, 0.03),
    section: 'Outro',
  },
  { pitch: 'A5', dur: 1.0, vel: 0.8, section: 'Outro' },
  {
    pitch: 'G5',
    dur: 3.0,
    vel: 0.86,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['G2', 'D3', 'G3', 'B3', 'D4'], 0.54, 3.6, 0.032),
      n('G4', 0.64, 3.5, 0.16),
      n('B4', 0.7, 3.5, 0.195),
      n('D5', 0.74, 3.6, 0.23),
    ],
    section: 'Outro',
  },
];

// ============================================================================
// 3. Mariage d'Amour（梦中的婚礼）— Richard Clayderman · 克莱德曼
// Key: G Minor | Progression: Gm - Cm - F - Bb - Eb - Cm - D7 - Gm
// ============================================================================
const MARIAGE_DAMOUR_STEPS: ScoreStep[] = [
  // Intro: Romantic G-minor arpeggio motif (Beats 0–16)
  {
    pitch: 'G4',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.54, 2.5, 0.028),
    section: 'Intro',
  },
  { pitch: 'A4', dur: 0.5, vel: 0.76, section: 'Intro' },
  { pitch: 'Bb4', dur: 0.5, vel: 0.78, section: 'Intro' },
  { pitch: 'D5', dur: 1.0, vel: 0.84, accomp: [n('G3', 0.46, 1.8)], section: 'Intro' },
  { pitch: 'C5', dur: 0.5, vel: 0.78, section: 'Intro' },
  { pitch: 'Bb4', dur: 0.5, vel: 0.76, section: 'Intro' },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.54, 2.5, 0.028),
    section: 'Intro',
  },
  { pitch: 'G4', dur: 0.5, vel: 0.76, section: 'Intro' },
  { pitch: 'A4', dur: 0.5, vel: 0.78, section: 'Intro' },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: [n('G3', 0.46, 2.3), n('Eb4', 0.48, 2.3)],
    section: 'Intro',
  },

  {
    pitch: 'F4',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.5, 0.028),
    section: 'Intro',
  },
  { pitch: 'G4', dur: 0.5, vel: 0.76, section: 'Intro' },
  { pitch: 'A4', dur: 0.5, vel: 0.78, section: 'Intro' },
  { pitch: 'C5', dur: 1.0, vel: 0.82, accomp: [n('F3', 0.46, 1.8)], section: 'Intro' },
  { pitch: 'Bb4', dur: 0.5, vel: 0.78, section: 'Intro' },
  { pitch: 'A4', dur: 0.5, vel: 0.76, section: 'Intro' },
  {
    pitch: 'G4',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.4, 0.028),
    section: 'Intro',
  },
  {
    pitch: 'F#4',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.028),
    section: 'Intro',
  },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.6, 0.028),
    section: 'Intro',
  },

  // Theme A: Signature sweeping G-minor romance (Beats 16–44)
  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.58, 2.4, 0.024),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Theme A' },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'Theme A' },
  { pitch: 'Bb5', dur: 1.0, vel: 0.9, accomp: [n('D4', 0.5, 1.7)], section: 'Theme A' },
  { pitch: 'A5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'G5', dur: 1.0, vel: 0.84, section: 'Theme A' },

  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'C4'], 0.58, 2.4, 0.024),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'F5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'Eb5', dur: 1.0, vel: 0.86, accomp: [n('G3', 0.5, 1.7)], section: 'Theme A' },
  { pitch: 'D5', dur: 0.5, vel: 0.8, section: 'Theme A' },
  { pitch: 'C5', dur: 1.0, vel: 0.82, section: 'Theme A' },

  {
    pitch: 'C5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.58, 2.4, 0.024),
    section: 'Theme A',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Theme A' },
  { pitch: 'A5', dur: 1.0, vel: 0.88, accomp: [n('C4', 0.5, 1.7)], section: 'Theme A' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'F5', dur: 1.0, vel: 0.82, section: 'Theme A' },

  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.58, 2.5, 0.024),
    section: 'Theme A',
  },
  { pitch: 'F5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'Eb5', dur: 0.5, vel: 0.8, section: 'Theme A' },
  {
    pitch: 'D5',
    dur: 2.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: [n('F3', 0.5, 2.6), n('Bb3', 0.5, 2.6)],
    section: 'Theme A',
  },

  {
    pitch: 'Bb4',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.58, 2.4, 0.024),
    section: 'Theme A',
  },
  { pitch: 'Eb5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'F5', dur: 0.5, vel: 0.86, section: 'Theme A' },
  { pitch: 'G5', dur: 1.0, vel: 0.88, accomp: [n('Bb3', 0.5, 1.7)], section: 'Theme A' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'Eb5', dur: 1.0, vel: 0.82, section: 'Theme A' },

  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.58, 2.4, 0.024),
    section: 'Theme A',
  },
  { pitch: 'C5', dur: 0.5, vel: 0.8, section: 'Theme A' },
  { pitch: 'Bb4', dur: 0.5, vel: 0.78, section: 'Theme A' },
  { pitch: 'C5', dur: 1.0, vel: 0.84, accomp: [n('G3', 0.5, 1.7)], section: 'Theme A' },
  { pitch: 'Eb5', dur: 1.5, vel: 0.84, section: 'Theme A' },

  {
    pitch: 'D5',
    dur: 1.0,
    harmony: 'F#4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.6, 2.5, 0.024),
    section: 'Theme A',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.88, accomp: [n('C4', 0.5, 1.7)], section: 'Theme A' },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.6, 2.6, 0.024),
    section: 'Theme A',
  },

  // Chorus: Sweeping passionate theme (Beats 44–68)
  {
    pitch: 'D5',
    dur: 1.0,
    harmony: 'G4',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.62, 2.4, 0.022),
    section: 'Chorus',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.88, section: 'Chorus' },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'Chorus' },
  { pitch: 'Bb5', dur: 1.0, vel: 0.92, accomp: [n('D4', 0.52, 1.7)], section: 'Chorus' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Chorus' },

  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.62, 2.3, 0.02),
    section: 'Chorus',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.88, section: 'Chorus' },
  { pitch: 'A5', dur: 1.0, vel: 0.9, accomp: [n('D4', 0.52, 1.7)], section: 'Chorus' },
  { pitch: 'Bb5', dur: 1.0, vel: 0.92, section: 'Chorus' },
  { pitch: 'D6', dur: 1.0, vel: 0.94, section: 'Chorus' },

  {
    pitch: 'C6',
    dur: 1.0,
    harmony: 'Eb5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'C4'], 0.62, 2.4, 0.022),
    section: 'Chorus',
  },
  { pitch: 'Bb5', dur: 0.5, vel: 0.88, section: 'Chorus' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, accomp: [n('Eb4', 0.52, 1.6)], section: 'Chorus' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  { pitch: 'Eb5', dur: 1.0, vel: 0.84, section: 'Chorus' },

  {
    pitch: 'A5',
    dur: 0.5,
    vel: 0.88,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.62, 2.4, 0.022),
    section: 'Chorus',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  {
    pitch: 'A5',
    dur: 2.0,
    vel: 0.9,
    phraseEnd: true,
    accomp: [n('C4', 0.52, 2.4), n('F4', 0.5, 2.4)],
    section: 'Chorus',
  },

  {
    pitch: 'Bb5',
    dur: 1.0,
    harmony: 'D5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.62, 2.4, 0.022),
    section: 'Chorus',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, accomp: [n('D4', 0.5, 1.6)], section: 'Chorus' },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  { pitch: 'F5', dur: 1.0, vel: 0.84, section: 'Chorus' },

  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.88,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.62, 2.4, 0.02),
    section: 'Chorus',
  },
  { pitch: 'Bb5', dur: 0.5, vel: 0.88, section: 'Chorus' },
  { pitch: 'D6', dur: 0.5, vel: 0.92, accomp: [n('G4', 0.52, 1.6)], section: 'Chorus' },
  { pitch: 'C6', dur: 0.5, vel: 0.9, section: 'Chorus' },
  { pitch: 'Bb5', dur: 0.5, vel: 0.88, section: 'Chorus' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'G5', dur: 1.0, vel: 0.86, section: 'Chorus' },

  // Climax: Sparkling cascading waterfall (Beats 68–80)
  {
    pitch: 'D6',
    dur: 1.0,
    harmony: 'G5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['G2', 'D3', 'Bb3', 'G4'], 0.64, 2.4, 0.02),
    section: 'Climax',
  },
  { pitch: 'C6', dur: 0.5, vel: 0.9, section: 'Climax' },
  { pitch: 'Bb5', dur: 0.5, vel: 0.88, section: 'Climax' },
  { pitch: 'A5', dur: 0.5, vel: 0.88, accomp: [n('D4', 0.52, 1.5)], section: 'Climax' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Climax' },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: 'Climax' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Climax' },

  {
    pitch: 'Eb6',
    dur: 1.0,
    harmony: 'G5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'C4'], 0.64, 2.4, 0.02),
    section: 'Climax',
  },
  { pitch: 'D6', dur: 0.5, vel: 0.9, section: 'Climax' },
  { pitch: 'C6', dur: 0.5, vel: 0.88, section: 'Climax' },
  { pitch: 'Bb5', dur: 0.5, vel: 0.86, accomp: [n('G4', 0.52, 1.5)], section: 'Climax' },
  { pitch: 'A5', dur: 0.5, vel: 0.84, section: 'Climax' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Climax' },
  { pitch: 'Eb5', dur: 0.5, vel: 0.82, section: 'Climax' },

  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.64, 2.4, 0.02),
    section: 'Climax',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.86, section: 'Climax' },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'Climax' },
  { pitch: 'D6', dur: 0.5, vel: 0.92, accomp: [n('C4', 0.52, 1.6)], section: 'Climax' },
  { pitch: 'C6', dur: 0.5, vel: 0.88, section: 'Climax' },
  { pitch: 'Bb5', dur: 0.5, vel: 0.86, section: 'Climax' },
  { pitch: 'A5', dur: 0.5, vel: 0.84, section: 'Climax' },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Climax' },

  // Outro: Tender G-minor resolving hold (Beats 80–90)
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.54, 2.5, 0.028),
    section: 'Outro',
  },
  { pitch: 'Bb5', dur: 1.0, vel: 0.82, section: 'Outro' },
  { pitch: 'A5', dur: 1.0, vel: 0.8, accomp: [n('D4', 0.46, 1.8)], section: 'Outro' },
  { pitch: 'G5', dur: 1.0, vel: 0.78, section: 'Outro' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.52, 2.4, 0.03),
    section: 'Outro',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.76, section: 'Outro' },
  { pitch: 'A4', dur: 1.0, vel: 0.74, section: 'Outro' },
  {
    pitch: 'G5',
    dur: 3.0,
    vel: 0.88,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['G2', 'D3', 'G3', 'Bb3', 'D4'], 0.56, 3.6, 0.032),
      n('G4', 0.66, 3.5, 0.16),
      n('Bb4', 0.72, 3.5, 0.195),
      n('D5', 0.76, 3.6, 0.23),
    ],
    section: 'Outro',
  },
];

// ============================================================================
// 4. Summer（菊次郎的夏天）— 久石让 · Joe Hisaishi
// Key: D Major | Bright bouncy ostinato: G - A - Bm - F#m
// ============================================================================
const SUMMER_HISAISHI_STEPS: ScoreStep[] = [
  // Intro: Instantly recognizable cheerful Summer hook (Beats 0–16)
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.1, 0.022),
    section: 'Intro',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Intro' },
  { pitch: 'A5', dur: 1.0, vel: 0.88, accomp: [n('D4', 0.5, 1.6)], section: 'Intro' },
  { pitch: 'B5', dur: 1.0, vel: 0.9, accomp: [n('G3', 0.5, 1.6)], section: 'Intro' },
  { pitch: 'A5', dur: 1.0, vel: 0.84, section: 'Intro' },
  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.1, 0.022),
    section: 'Intro',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Intro' },
  { pitch: 'E5', dur: 1.0, vel: 0.84, accomp: [n('A3', 0.48, 1.6)], section: 'Intro' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.024),
    section: 'Intro',
  },

  {
    pitch: 'E5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.56, 2.1, 0.022),
    section: 'Intro',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: 'Intro' },
  { pitch: 'G5', dur: 1.0, vel: 0.86, accomp: [n('B3', 0.48, 1.6)], section: 'Intro' },
  { pitch: 'A5', dur: 1.0, vel: 0.88, accomp: [n('F#3', 0.48, 1.6)], section: 'Intro' },
  { pitch: 'G5', dur: 1.0, vel: 0.84, section: 'Intro' },
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.56, 2.1, 0.022),
    section: 'Intro',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Intro' },
  { pitch: 'D5', dur: 1.0, vel: 0.82, section: 'Intro' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.56, 2.4, 0.024),
    section: 'Intro',
  },

  // Theme A: Cheerful bouncing sunlit melody (Beats 16–32)
  {
    pitch: 'A4',
    dur: 0.5,
    vel: 0.8,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.1, 0.022),
    section: 'Theme A',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'F#5', dur: 1.0, vel: 0.88, accomp: [n('G3', 0.5, 1.6)], section: 'Theme A' },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Theme A' },
  { pitch: 'D5', dur: 1.0, vel: 0.84, section: 'Theme A' },

  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.82,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.1, 0.022),
    section: 'Theme A',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'F#5', dur: 0.5, vel: 0.86, section: 'Theme A' },
  { pitch: 'A5', dur: 1.0, vel: 0.9, accomp: [n('E4', 0.5, 1.6)], section: 'Theme A' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'F#5', dur: 1.0, vel: 0.86, section: 'Theme A' },

  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.58, 2.1, 0.022),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Theme A' },
  { pitch: 'A5', dur: 1.0, vel: 0.9, accomp: [n('F#3', 0.5, 1.6)], section: 'Theme A' },
  { pitch: 'B5', dur: 1.0, vel: 0.92, accomp: [n('D4', 0.5, 1.6)], section: 'Theme A' },
  { pitch: 'A5', dur: 1.0, vel: 0.86, section: 'Theme A' },

  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.58, 2.2, 0.022),
    section: 'Theme A',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: 'Theme A' },
  { pitch: 'E5', dur: 1.0, vel: 0.84, section: 'Theme A' },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.88,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.56, 2.5, 0.024),
    section: 'Theme A',
  },

  // Theme A': Bright rising answer with chord accents (Beats 32–48)
  {
    pitch: 'D5',
    dur: 1.0,
    harmony: 'B4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.6, 2.2, 0.022),
    section: "Theme A'",
  },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: "Theme A'" },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: "Theme A'" },
  { pitch: 'B5', dur: 1.0, vel: 0.92, accomp: [n('G4', 0.52, 1.6)], section: "Theme A'" },
  { pitch: 'A5', dur: 1.0, vel: 0.86, section: "Theme A'" },

  {
    pitch: 'G5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.6, 2.2, 0.022),
    section: "Theme A'",
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.84, section: "Theme A'" },
  { pitch: 'E5', dur: 1.0, vel: 0.86, section: "Theme A'" },
  { pitch: 'A5', dur: 1.0, vel: 0.9, accomp: [n('E4', 0.52, 1.6)], section: "Theme A'" },
  { pitch: 'E5', dur: 1.0, vel: 0.84, section: "Theme A'" },

  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.6, 2.2, 0.022),
    section: "Theme A'",
  },
  { pitch: 'G5', dur: 0.5, vel: 0.88, section: "Theme A'" },
  { pitch: 'A5', dur: 1.0, vel: 0.9, accomp: [n('F#4', 0.52, 1.6)], section: "Theme A'" },
  {
    pitch: 'D6',
    dur: 1.0,
    harmony: 'F#5',
    emphasis: true,
    vel: 0.94,
    accomp: [n('B3', 0.52, 1.7)],
    section: "Theme A'",
  },
  { pitch: 'B5', dur: 1.0, vel: 0.88, section: "Theme A'" },

  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.3, 0.024),
    section: "Theme A'",
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.84, section: "Theme A'" },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.58, 2.5, 0.024),
    section: "Theme A'",
  },

  // Bridge: Playful syncopated summer breeze (Beats 48–64)
  {
    pitch: 'B5',
    dur: 1.0,
    harmony: 'D5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.6, 2.2, 0.022),
    section: 'Bridge',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Bridge' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Bridge' },
  { pitch: 'F#5', dur: 1.0, vel: 0.86, accomp: [n('G3', 0.5, 1.6)], section: 'Bridge' },
  { pitch: 'G5', dur: 1.0, vel: 0.86, section: 'Bridge' },

  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.6, 2.2, 0.022),
    section: 'Bridge',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Bridge' },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Bridge' },
  { pitch: 'E5', dur: 1.0, vel: 0.84, accomp: [n('A3', 0.5, 1.6)], section: 'Bridge' },
  { pitch: 'A5', dur: 1.0, vel: 0.88, section: 'Bridge' },

  {
    pitch: 'D6',
    dur: 1.0,
    harmony: 'F#5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.62, 2.2, 0.022),
    section: 'Bridge',
  },
  { pitch: 'C#6', dur: 0.5, vel: 0.88, section: 'Bridge' },
  { pitch: 'B5', dur: 0.5, vel: 0.86, section: 'Bridge' },
  { pitch: 'A5', dur: 0.5, vel: 0.86, accomp: [n('F#4', 0.52, 1.5)], section: 'Bridge' },
  { pitch: 'B5', dur: 0.5, vel: 0.88, section: 'Bridge' },
  { pitch: 'A5', dur: 1.0, vel: 0.86, section: 'Bridge' },

  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['F#2', 'C#3', 'A3'], 0.6, 2.2, 0.022),
    section: 'Bridge',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Bridge' },
  { pitch: 'D5', dur: 1.0, vel: 0.84, section: 'Bridge' },
  {
    pitch: 'E5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.5, 0.024),
    section: 'Bridge',
  },

  // Finale: Bright uplifting climax & sunny cadence (Beats 64–82.5)
  {
    pitch: 'F#5',
    dur: 0.5,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.62, 2.2, 0.02),
    section: 'Finale',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.88, section: 'Finale' },
  { pitch: 'A5', dur: 0.5, vel: 0.9, section: 'Finale' },
  { pitch: 'B5', dur: 0.5, vel: 0.92, section: 'Finale' },
  { pitch: 'D6', dur: 1.0, vel: 0.94, accomp: [n('G4', 0.54, 1.7)], section: 'Finale' },
  { pitch: 'B5', dur: 1.0, vel: 0.88, section: 'Finale' },

  {
    pitch: 'C#6',
    dur: 0.5,
    vel: 0.92,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.62, 2.2, 0.02),
    section: 'Finale',
  },
  { pitch: 'B5', dur: 0.5, vel: 0.88, section: 'Finale' },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'Finale' },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Finale' },
  { pitch: 'F#5', dur: 1.0, vel: 0.88, accomp: [n('E4', 0.52, 1.6)], section: 'Finale' },
  { pitch: 'E5', dur: 1.0, vel: 0.84, section: 'Finale' },

  {
    pitch: 'D5',
    dur: 0.5,
    vel: 0.86,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.6, 2.2, 0.022),
    section: 'Finale',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.86, section: 'Finale' },
  { pitch: 'A5', dur: 0.5, vel: 0.88, section: 'Finale' },
  { pitch: 'B5', dur: 0.5, vel: 0.9, section: 'Finale' },
  { pitch: 'A5', dur: 1.0, vel: 0.88, accomp: [n('F#4', 0.5, 1.7)], section: 'Finale' },
  { pitch: 'F#5', dur: 1.0, vel: 0.84, section: 'Finale' },

  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.2, 0.024),
    section: 'Finale',
  },
  { pitch: 'F#5', dur: 0.5, vel: 0.82, section: 'Finale' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Finale' },
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.2, 0.024),
    section: 'Finale',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.82, section: 'Finale' },
  {
    pitch: 'D5',
    dur: 2.5,
    vel: 0.9,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.58, 3.4, 0.028),
      n('D4', 0.68, 3.3, 0.14),
      n('F#4', 0.74, 3.3, 0.175),
      n('A4', 0.78, 3.4, 0.21),
    ],
    section: 'Finale',
  },
];

// ============================================================================
// 5. Carrying You（天空之城）— 久石让 · Joe Hisaishi
// Key: A Minor | Progression: Am - G - F - C - Dm - Am - E7 - Am
// ============================================================================
const CARRYING_YOU_STEPS: ScoreStep[] = [
  // Theme A: Unmistakable poignant Laputa opening (Beats 0–27)
  { pitch: 'A4', dur: 0.5, vel: 0.74, section: 'Theme A' },
  { pitch: 'B4', dur: 0.5, vel: 0.76, section: 'Theme A' },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.54, 2.6, 0.03),
    section: 'Theme A',
  },
  { pitch: 'B4', dur: 0.5, vel: 0.76, section: 'Theme A' },
  { pitch: 'C5', dur: 1.0, vel: 0.82, accomp: [n('E3', 0.45, 1.8)], section: 'Theme A' },
  { pitch: 'E5', dur: 1.0, vel: 0.86, accomp: [n('A3', 0.46, 1.8)], section: 'Theme A' },
  {
    pitch: 'B4',
    dur: 2.5,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.52, 2.8, 0.03),
    section: 'Theme A',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.72, section: 'Theme A' },

  {
    pitch: 'A4',
    dur: 1.5,
    vel: 0.82,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.54, 2.6, 0.03),
    section: 'Theme A',
  },
  { pitch: 'G4', dur: 0.5, vel: 0.74, section: 'Theme A' },
  { pitch: 'A4', dur: 1.0, vel: 0.8, accomp: [n('C3', 0.45, 1.8)], section: 'Theme A' },
  { pitch: 'C5', dur: 1.0, vel: 0.84, accomp: [n('F3', 0.46, 1.8)], section: 'Theme A' },
  {
    pitch: 'G4',
    dur: 2.5,
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.52, 2.8, 0.03),
    section: 'Theme A',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.72, section: 'Theme A' },

  {
    pitch: 'F4',
    dur: 1.5,
    vel: 0.8,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.54, 2.6, 0.03),
    section: 'Theme A',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.74, section: 'Theme A' },
  { pitch: 'F4', dur: 1.0, vel: 0.8, accomp: [n('A2', 0.45, 1.8)], section: 'Theme A' },
  { pitch: 'C5', dur: 1.0, vel: 0.84, accomp: [n('D3', 0.46, 1.8)], section: 'Theme A' },
  {
    pitch: 'E4',
    dur: 2.0,
    vel: 0.78,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.6, 0.03),
    section: 'Theme A',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.82, accomp: [n('A3', 0.45, 1.7)], section: 'Theme A' },
  { pitch: 'B4', dur: 1.0, vel: 0.8, section: 'Theme A' },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.4, 0.03),
    section: 'Theme A',
  },
  { pitch: 'G#4', dur: 1.0, vel: 0.78, section: 'Theme A' },
  {
    pitch: 'B4',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.54, 2.6, 0.03),
    section: 'Theme A',
  },

  // Theme A': Expressive repeat resolving warmly into Am (Beats 27–54)
  { pitch: 'A4', dur: 0.5, vel: 0.76, section: "Theme A'" },
  { pitch: 'B4', dur: 0.5, vel: 0.78, section: "Theme A'" },
  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.86,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.6, 0.028),
    section: "Theme A'",
  },
  { pitch: 'B4', dur: 0.5, vel: 0.78, section: "Theme A'" },
  { pitch: 'C5', dur: 1.0, vel: 0.84, accomp: [n('E3', 0.46, 1.8)], section: "Theme A'" },
  { pitch: 'E5', dur: 1.0, vel: 0.88, accomp: [n('A3', 0.48, 1.8)], section: "Theme A'" },
  {
    pitch: 'B4',
    dur: 2.5,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.54, 2.8, 0.028),
    section: "Theme A'",
  },
  { pitch: 'E4', dur: 0.5, vel: 0.74, section: "Theme A'" },

  {
    pitch: 'A4',
    dur: 1.5,
    vel: 0.84,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.56, 2.6, 0.028),
    section: "Theme A'",
  },
  { pitch: 'G4', dur: 0.5, vel: 0.76, section: "Theme A'" },
  { pitch: 'A4', dur: 1.0, vel: 0.82, accomp: [n('C3', 0.46, 1.8)], section: "Theme A'" },
  { pitch: 'C5', dur: 1.0, vel: 0.86, accomp: [n('F3', 0.48, 1.8)], section: "Theme A'" },
  {
    pitch: 'G4',
    dur: 2.5,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.54, 2.8, 0.028),
    section: "Theme A'",
  },
  { pitch: 'E4', dur: 0.5, vel: 0.74, section: "Theme A'" },

  {
    pitch: 'F4',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.56, 2.4, 0.028),
    section: "Theme A'",
  },
  { pitch: 'C5', dur: 1.0, vel: 0.84, section: "Theme A'" },
  { pitch: 'B4', dur: 1.0, vel: 0.82, accomp: [n('D3', 0.46, 1.8)], section: "Theme A'" },
  { pitch: 'C5', dur: 1.0, vel: 0.86, section: "Theme A'" },
  {
    pitch: 'D5',
    dur: 1.0,
    harmony: 'F4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.56, 2.4, 0.028),
    section: "Theme A'",
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.4, 0.028),
    section: "Theme A'",
  },
  {
    pitch: 'A4',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.56, 2.6, 0.028),
    section: "Theme A'",
  },

  // Chorus: Soaring sky melody (Beats 50–80)
  { pitch: 'C5', dur: 0.5, vel: 0.8, section: 'Chorus' },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  {
    pitch: 'E5',
    dur: 1.5,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.58, 2.6, 0.026),
    section: 'Chorus',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  { pitch: 'E5', dur: 1.0, vel: 0.88, accomp: [n('G3', 0.5, 1.8)], section: 'Chorus' },
  {
    pitch: 'G5',
    dur: 1.0,
    harmony: 'C5',
    emphasis: true,
    vel: 0.92,
    accomp: [n('C4', 0.5, 1.8)],
    section: 'Chorus',
  },
  {
    pitch: 'D5',
    dur: 2.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.56, 2.8, 0.026),
    section: 'Chorus',
  },
  { pitch: 'G4', dur: 0.5, vel: 0.76, section: 'Chorus' },

  {
    pitch: 'C5',
    dur: 1.5,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.58, 2.6, 0.026),
    section: 'Chorus',
  },
  { pitch: 'B4', dur: 0.5, vel: 0.8, section: 'Chorus' },
  { pitch: 'C5', dur: 1.0, vel: 0.86, accomp: [n('A3', 0.5, 1.8)], section: 'Chorus' },
  {
    pitch: 'E5',
    dur: 1.0,
    harmony: 'A4',
    emphasis: true,
    vel: 0.9,
    accomp: [n('C4', 0.5, 1.8)],
    section: 'Chorus',
  },
  {
    pitch: 'E5',
    dur: 2.5,
    vel: 0.88,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.56, 2.8, 0.026),
    section: 'Chorus',
  },
  { pitch: 'E4', dur: 0.5, vel: 0.76, section: 'Chorus' },

  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.58, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.84, section: 'Chorus' },
  {
    pitch: 'C5',
    dur: 1.0,
    harmony: 'A4',
    emphasis: true,
    vel: 0.88,
    accomp: [n('E3', 0.5, 1.8)],
    section: 'Chorus',
  },
  { pitch: 'B4', dur: 0.5, vel: 0.82, section: 'Chorus' },
  { pitch: 'C5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.58, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  {
    pitch: 'G4',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.56, 2.6, 0.028),
    section: 'Chorus',
  },

  {
    pitch: 'F5',
    dur: 1.0,
    harmony: 'A4',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.6, 2.5, 0.024),
    section: 'Chorus',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.86, section: 'Chorus' },
  { pitch: 'D5', dur: 1.0, vel: 0.84, accomp: [n('A3', 0.48, 1.8)], section: 'Chorus' },
  { pitch: 'C5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  {
    pitch: 'E5',
    dur: 2.5,
    vel: 0.88,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'B3'], 0.56, 2.8, 0.028),
    section: 'Chorus',
  },

  // Outro: Serene ethereal resolution (Beats 80.5–93.5)
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.5, 0.03),
    section: 'Outro',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.78, section: 'Outro' },
  { pitch: 'B4', dur: 1.0, vel: 0.76, section: 'Outro' },
  { pitch: 'A4', dur: 1.0, vel: 0.76, section: 'Outro' },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.5, 2.4, 0.03),
    section: 'Outro',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.76, section: 'Outro' },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.74,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.5, 2.4, 0.03),
    section: 'Outro',
  },
  { pitch: 'F4', dur: 1.0, vel: 0.72, section: 'Outro' },
  {
    pitch: 'G#4',
    dur: 1.0,
    vel: 0.76,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.5, 2.4, 0.03),
    section: 'Outro',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.78, section: 'Outro' },
  {
    pitch: 'A4',
    dur: 3.0,
    vel: 0.84,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['A2', 'E3', 'A3', 'C4', 'E4'], 0.54, 3.6, 0.034),
      n('A4', 0.64, 3.5, 0.17),
      n('C5', 0.68, 3.5, 0.205),
      n('E5', 0.72, 3.6, 0.24),
    ],
    section: 'Outro',
  },
];

// ============================================================================
// 6. Always With Me（永远同在）— 木村弓 · 千与千寻
// Key: C Major / F Major Waltz warmth | Gentle 3/4 music-box phrasing
// ============================================================================
const ALWAYS_WITH_ME_STEPS: ScoreStep[] = [
  // Verse 1: Iconic Spirited Away waltz melody (Beats 0–27.5)
  { pitch: 'C5', dur: 0.5, vel: 0.76, section: 'Verse 1' },
  { pitch: 'D5', dur: 0.5, vel: 0.78, section: 'Verse 1' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Verse 1' },
  { pitch: 'C5', dur: 0.5, vel: 0.78, section: 'Verse 1' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.52, 2.4, 0.028),
    section: 'Verse 1',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Verse 1' },
  { pitch: 'D5', dur: 0.5, vel: 0.78, section: 'Verse 1' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.4, 0.028),
    section: 'Verse 1',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.82,
    accomp: [n('G3', 0.45, 1.8)],
    section: 'Verse 1',
  },
  { pitch: 'C5', dur: 0.5, vel: 0.78, section: 'Verse 1' },
  { pitch: 'A4', dur: 0.5, vel: 0.76, section: 'Verse 1' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.4, 0.028),
    section: 'Verse 1',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.5, 2.3, 0.028),
    section: 'Verse 1',
  },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.3, 0.028),
    section: 'Verse 1',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.78, section: 'Verse 1' },
  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.52, 2.3, 0.028),
    section: 'Verse 1',
  },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.52, 2.6, 0.028),
    section: 'Verse 1',
  },

  // Verse 1 answering phrase
  { pitch: 'C5', dur: 0.5, vel: 0.76, section: 'Verse 1' },
  { pitch: 'D5', dur: 0.5, vel: 0.78, section: 'Verse 1' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Verse 1' },
  { pitch: 'C5', dur: 0.5, vel: 0.78, section: 'Verse 1' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.54, 2.4, 0.028),
    section: 'Verse 1',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Verse 1' },
  { pitch: 'D5', dur: 0.5, vel: 0.78, section: 'Verse 1' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.4, 0.028),
    section: 'Verse 1',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.4, 0.028),
    section: 'Verse 1',
  },
  { pitch: 'C5', dur: 0.5, vel: 0.78, section: 'Verse 1' },
  { pitch: 'A4', dur: 0.5, vel: 0.76, section: 'Verse 1' },
  {
    pitch: 'G4',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.5, 2.3, 0.028),
    section: 'Verse 1',
  },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.3, 0.028),
    section: 'Verse 1',
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['G2', 'D3', 'F3'], 0.52, 2.3, 0.028),
    section: 'Verse 1',
  },
  {
    pitch: 'C5',
    dur: 2.5,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['C3', 'G3', 'C4', 'E4'], 0.54, 2.8, 0.028),
    section: 'Verse 1',
  },

  // Chorus: Joyful soaring waltz lift (Beats 27.5–57.5)
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Chorus' },
  { pitch: 'F5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.56, 2.4, 0.026),
    section: 'Chorus',
  },
  {
    pitch: 'G5',
    dur: 1.0,
    harmony: 'E5',
    emphasis: true,
    vel: 0.88,
    accomp: [n('G3', 0.48, 1.8)],
    section: 'Chorus',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.86, section: 'Chorus' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'A5', dur: 0.5, vel: 0.86, section: 'Chorus' },
  { pitch: 'G5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  { pitch: 'F5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Chorus' },

  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.56, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.82, section: 'Chorus' },
  { pitch: 'D5', dur: 1.0, vel: 0.82, accomp: [n('E3', 0.48, 1.7)], section: 'Chorus' },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.56, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  { pitch: 'C5', dur: 0.5, vel: 0.8, section: 'Chorus' },
  { pitch: 'B4', dur: 0.5, vel: 0.78, section: 'Chorus' },

  {
    pitch: 'C5',
    dur: 1.0,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.56, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'A4', dur: 1.0, vel: 0.82, section: 'Chorus' },
  { pitch: 'A4', dur: 1.0, vel: 0.8, accomp: [n('C3', 0.46, 1.7)], section: 'Chorus' },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.56, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'C5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  { pitch: 'D5', dur: 1.0, vel: 0.86, section: 'Chorus' },
  {
    pitch: 'E5',
    dur: 1.0,
    harmony: 'C5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.56, 2.4, 0.026),
    section: 'Chorus',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.84, section: 'Chorus' },
  { pitch: 'C5', dur: 0.5, vel: 0.82, section: 'Chorus' },
  { pitch: 'D5', dur: 0.5, vel: 0.84, section: 'Chorus' },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.56, 2.6, 0.026),
    section: 'Chorus',
  },

  // Chorus Part 2 & Warm Music-Box Finale (Beats 57.5–80)
  { pitch: 'E5', dur: 0.5, vel: 0.82, section: 'Finale' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Finale' },
  {
    pitch: 'G5',
    dur: 1.0,
    vel: 0.88,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.58, 2.4, 0.026),
    section: 'Finale',
  },
  {
    pitch: 'G5',
    dur: 1.0,
    harmony: 'C5',
    emphasis: true,
    vel: 0.9,
    accomp: [n('G3', 0.5, 1.8)],
    section: 'Finale',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.88, section: 'Finale' },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.9,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.4, 0.026),
    section: 'Finale',
  },
  { pitch: 'G5', dur: 0.5, vel: 0.86, section: 'Finale' },
  { pitch: 'F5', dur: 0.5, vel: 0.84, section: 'Finale' },
  { pitch: 'E5', dur: 1.0, vel: 0.84, section: 'Finale' },

  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.56, 2.4, 0.026),
    section: 'Finale',
  },
  { pitch: 'E5', dur: 0.5, vel: 0.84, section: 'Finale' },
  { pitch: 'D5', dur: 0.5, vel: 0.82, section: 'Finale' },
  { pitch: 'C5', dur: 1.0, vel: 0.84, accomp: [n('G3', 0.48, 1.7)], section: 'Finale' },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.4, 0.028),
    section: 'Finale',
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['G2', 'D3', 'F3'], 0.54, 2.4, 0.028),
    section: 'Finale',
  },
  {
    pitch: 'C5',
    dur: 2.0,
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.54, 2.6, 0.028),
    section: 'Finale',
  },

  // Music-box sparkle coda
  {
    pitch: 'C5',
    dur: 0.5,
    vel: 0.78,
    accomp: rolledChord(['C3', 'G3', 'E4'], 0.48, 2.4, 0.03),
    section: 'Finale',
  },
  { pitch: 'D5', dur: 0.5, vel: 0.78, section: 'Finale' },
  { pitch: 'E5', dur: 0.5, vel: 0.8, section: 'Finale' },
  { pitch: 'G5', dur: 0.5, vel: 0.82, section: 'Finale' },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.48, 2.4, 0.03),
    section: 'Finale',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.48, 2.4, 0.03),
    section: 'Finale',
  },
  {
    pitch: 'C5',
    dur: 3.0,
    vel: 0.86,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['C3', 'G3', 'C4', 'E4', 'G4'], 0.52, 3.6, 0.034),
      n('C5', 0.66, 3.5, 0.17),
      n('E5', 0.7, 3.5, 0.205),
      n('G5', 0.74, 3.6, 0.24),
    ],
    section: 'Finale',
  },
];

// ============================================================================
// 7. Gymnopédie No. 1（裸体歌舞第一号）— Erik Satie · 萨蒂
// Key: D Major | Signature alternating Gmaj7 & Dmaj7 dreamy 3/4 waltz
// ============================================================================
const GYMNOPEDIE_1_STEPS: ScoreStep[] = [
  // Intro: Signature dreamy Gmaj7 / Dmaj7 waltz pulse (Beats 0–12)
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.7,
    accomp: [n('G2', 0.5, 2.6)],
    section: 'Intro',
  },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.74,
    phraseEnd: true,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.46, 2.6, 0.034),
    section: 'Intro',
  },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.7,
    accomp: [n('D2', 0.5, 2.6)],
    section: 'Intro',
  },
  {
    pitch: 'F#5',
    dur: 2.0,
    vel: 0.74,
    phraseEnd: true,
    accomp: rolledChord(['A3', 'C#4', 'F#4'], 0.46, 2.6, 0.034),
    section: 'Intro',
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.7,
    accomp: [n('G2', 0.5, 2.6)],
    section: 'Intro',
  },
  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.74,
    phraseEnd: true,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.46, 2.6, 0.034),
    section: 'Intro',
  },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.7,
    accomp: [n('D2', 0.5, 2.6)],
    section: 'Intro',
  },
  {
    pitch: 'C#5',
    dur: 2.0,
    vel: 0.74,
    phraseEnd: true,
    accomp: rolledChord(['A3', 'C#4', 'F#4'], 0.46, 2.6, 0.034),
    section: 'Intro',
  },

  // Theme A: Iconic floating Satie melody (Beats 12–42)
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.78,
    accomp: [n('G2', 0.52, 2.6)],
    section: 'Theme A',
  },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.48, 2.4, 0.03),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.78, section: 'Theme A' },

  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.78,
    accomp: [n('D2', 0.52, 2.6)],
    section: 'Theme A',
  },
  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.76,
    accomp: rolledChord(['A3', 'C#4', 'F#4'], 0.48, 2.4, 0.03),
    section: 'Theme A',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.74, section: 'Theme A' },

  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.76,
    accomp: [n('G2', 0.52, 2.6)],
    section: 'Theme A',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.48, 2.4, 0.03),
    section: 'Theme A',
  },
  { pitch: 'A4', dur: 1.0, vel: 0.74, section: 'Theme A' },

  {
    pitch: 'F#4',
    dur: 3.0,
    vel: 0.78,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A3', 'C#4', 'F#4'], 0.48, 3.2, 0.034),
    section: 'Theme A',
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.72,
    accomp: [n('G2', 0.48, 2.6)],
    section: 'Theme A',
  },
  {
    pitch: 'F#4',
    dur: 2.0,
    vel: 0.74,
    phraseEnd: true,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.46, 2.6, 0.034),
    section: 'Theme A',
  },
  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.72,
    accomp: [n('D2', 0.48, 2.6)],
    section: 'Theme A',
  },
  {
    pitch: 'F#4',
    dur: 2.0,
    vel: 0.74,
    phraseEnd: true,
    accomp: rolledChord(['A3', 'C#4', 'F#4'], 0.46, 2.6, 0.034),
    section: 'Theme A',
  },

  // Theme A second statement rising to sustained C#5 -> F#5
  {
    pitch: 'F#5',
    dur: 1.0,
    harmony: 'B4',
    emphasis: true,
    vel: 0.82,
    accomp: [n('G2', 0.52, 2.6)],
    section: 'Theme A',
  },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.84,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.48, 2.4, 0.03),
    section: 'Theme A',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.8, section: 'Theme A' },

  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.8,
    accomp: [n('D2', 0.52, 2.6)],
    section: 'Theme A',
  },
  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['A3', 'C#4', 'F#4'], 0.48, 2.4, 0.03),
    section: 'Theme A',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.76, section: 'Theme A' },

  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.78,
    accomp: [n('G2', 0.52, 2.6)],
    section: 'Theme A',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.48, 2.4, 0.03),
    section: 'Theme A',
  },
  { pitch: 'A4', dur: 1.0, vel: 0.76, section: 'Theme A' },

  {
    pitch: 'C#5',
    dur: 3.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['F#2', 'C#3', 'A3', 'C#4'], 0.48, 3.2, 0.034),
    section: 'Theme A',
  },
  {
    pitch: 'F#5',
    dur: 3.0,
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['B2', 'F#3', 'B3', 'D4'], 0.48, 3.2, 0.034),
    section: 'Theme A',
  },

  // Theme B: Poetic ascending sigh & gentle modal warmth (Beats 48–75)
  {
    pitch: 'E4',
    dur: 1.0,
    vel: 0.74,
    accomp: [n('E2', 0.5, 2.6)],
    section: 'Theme B',
  },
  {
    pitch: 'G4',
    dur: 1.0,
    vel: 0.76,
    accomp: rolledChord(['B3', 'E4', 'G4'], 0.46, 2.4, 0.03),
    section: 'Theme B',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.78, section: 'Theme B' },

  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: [n('A2', 0.5, 2.6)],
    section: 'Theme B',
  },
  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['E3', 'G3', 'C#4'], 0.48, 2.4, 0.03),
    section: 'Theme B',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.76, section: 'Theme B' },

  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: [n('D2', 0.52, 2.6)],
    section: 'Theme B',
  },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.82,
    accomp: rolledChord(['A3', 'D4', 'F#4'], 0.48, 2.4, 0.03),
    section: 'Theme B',
  },
  { pitch: 'F#5', dur: 1.0, vel: 0.84, section: 'Theme B' },

  {
    pitch: 'D5',
    dur: 2.0,
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.48, 2.6, 0.032),
    section: 'Theme B',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.76, section: 'Theme B' },

  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.78,
    accomp: [n('E2', 0.5, 2.6)],
    section: 'Theme B',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['G3', 'B3', 'E4'], 0.48, 2.4, 0.03),
    section: 'Theme B',
  },
  { pitch: 'E5', dur: 1.0, vel: 0.82, section: 'Theme B' },

  {
    pitch: 'F#5',
    dur: 1.0,
    harmony: 'A4',
    emphasis: true,
    vel: 0.84,
    accomp: [n('A2', 0.52, 2.6)],
    section: 'Theme B',
  },
  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['E3', 'A3', 'C#4'], 0.48, 2.4, 0.03),
    section: 'Theme B',
  },
  { pitch: 'D5', dur: 1.0, vel: 0.78, section: 'Theme B' },

  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.8,
    accomp: [n('G2', 0.5, 2.6)],
    section: 'Theme B',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.78,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.48, 2.4, 0.03),
    section: 'Theme B',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.76, section: 'Theme B' },

  {
    pitch: 'C#5',
    dur: 2.0,
    vel: 0.78,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.48, 2.6, 0.032),
    section: 'Theme B',
  },
  { pitch: 'A4', dur: 1.0, vel: 0.74, section: 'Theme B' },

  // Outro: Serene return & peaceful Dmaj7 holds (Beats 72–96)
  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.78,
    accomp: [n('G2', 0.5, 2.6)],
    section: 'Outro',
  },
  {
    pitch: 'A5',
    dur: 1.0,
    vel: 0.8,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.46, 2.4, 0.032),
    section: 'Outro',
  },
  { pitch: 'G5', dur: 1.0, vel: 0.76, section: 'Outro' },

  {
    pitch: 'F#5',
    dur: 1.0,
    vel: 0.76,
    accomp: [n('D2', 0.5, 2.6)],
    section: 'Outro',
  },
  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.74,
    accomp: rolledChord(['A3', 'C#4', 'F#4'], 0.46, 2.4, 0.032),
    section: 'Outro',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.72, section: 'Outro' },

  {
    pitch: 'C#5',
    dur: 1.0,
    vel: 0.74,
    accomp: [n('G2', 0.48, 2.6)],
    section: 'Outro',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.76,
    accomp: rolledChord(['B3', 'D4', 'F#4'], 0.46, 2.4, 0.032),
    section: 'Outro',
  },
  { pitch: 'A4', dur: 1.0, vel: 0.72, section: 'Outro' },

  {
    pitch: 'F#4',
    dur: 3.0,
    vel: 0.74,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A3', 'C#4', 'F#4'], 0.46, 3.2, 0.034),
    section: 'Outro',
  },

  {
    pitch: 'E5',
    dur: 1.0,
    vel: 0.76,
    accomp: [n('E2', 0.48, 2.6)],
    section: 'Outro',
  },
  {
    pitch: 'D5',
    dur: 1.0,
    vel: 0.74,
    accomp: rolledChord(['G3', 'B3', 'E4'], 0.46, 2.4, 0.032),
    section: 'Outro',
  },
  { pitch: 'B4', dur: 1.0, vel: 0.72, section: 'Outro' },

  {
    pitch: 'A4',
    dur: 1.0,
    vel: 0.74,
    accomp: [n('A2', 0.48, 2.6)],
    section: 'Outro',
  },
  {
    pitch: 'B4',
    dur: 1.0,
    vel: 0.74,
    accomp: rolledChord(['E3', 'G3', 'C#4'], 0.46, 2.4, 0.032),
    section: 'Outro',
  },
  { pitch: 'C#5', dur: 1.0, vel: 0.76, section: 'Outro' },

  {
    pitch: 'B4',
    dur: 2.5,
    vel: 0.76,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'B3', 'D4', 'F#4'], 0.46, 3.0, 0.034),
    section: 'Outro',
  },
  {
    pitch: 'F#5',
    dur: 3.0,
    vel: 0.82,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['D2', 'A2', 'D3', 'F#3', 'A3'], 0.5, 3.8, 0.036),
      n('C#4', 0.58, 3.6, 0.18),
      n('F#4', 0.64, 3.6, 0.215),
      n('A4', 0.68, 3.8, 0.25),
    ],
    section: 'Outro',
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
    bpm: 84,
    baseBeatsPerSecond: 2.7,
    difficulty: 'medium',
    difficultyLabel: '经典古典',
    previewRange: { startBeat: 0, endBeat: 18 },
    themeColors: {
      primary: '#D97706',
      secondary: '#B45309',
      accent: '#FBBF24',
    },
  },
  CANON_IN_D_STEPS
);

export const kissTheRain: SongDefinition = createPureMusicSong(
  {
    id: 'kiss-the-rain',
    tag: '治愈钢琴',
    title: 'Kiss The Rain',
    subtitle: '雨的印记',
    artist: 'Yiruma · 李闰珉',
    bpm: 76,
    baseBeatsPerSecond: 2.55,
    difficulty: 'medium',
    difficultyLabel: '温柔雨韵',
    previewRange: { startBeat: 0, endBeat: 18 },
    themeColors: {
      primary: '#0EA5E9',
      secondary: '#0284C7',
      accent: '#7DD3FC',
    },
  },
  KISS_THE_RAIN_STEPS
);

export const mariageDamour: SongDefinition = createPureMusicSong(
  {
    id: 'mariage-damour',
    tag: '浪漫经典',
    title: "Mariage d'Amour",
    subtitle: '梦中的婚礼',
    artist: 'Richard Clayderman · 克莱德曼',
    bpm: 92,
    baseBeatsPerSecond: 2.95,
    difficulty: 'hard',
    difficultyLabel: '浪漫华丽',
    previewRange: { startBeat: 16, endBeat: 36 },
    themeColors: {
      primary: '#EC4899',
      secondary: '#BE185D',
      accent: '#F9A8D4',
    },
  },
  MARIAGE_DAMOUR_STEPS
);

export const summerHisaishi: SongDefinition = createPureMusicSong(
  {
    id: 'summer-hisaishi',
    tag: '电影原声',
    title: 'Summer',
    subtitle: '菊次郎的夏天',
    artist: '久石让 · Joe Hisaishi',
    bpm: 112,
    baseBeatsPerSecond: 3.05,
    difficulty: 'medium',
    difficultyLabel: '明快夏日',
    previewRange: { startBeat: 0, endBeat: 18 },
    themeColors: {
      primary: '#10B981',
      secondary: '#059669',
      accent: '#6EE7B7',
    },
  },
  SUMMER_HISAISHI_STEPS
);

export const carryingYou: SongDefinition = createPureMusicSong(
  {
    id: 'carrying-you',
    tag: '动漫经典',
    title: 'Carrying You',
    subtitle: '天空之城',
    artist: '久石让 · Joe Hisaishi',
    bpm: 82,
    baseBeatsPerSecond: 2.5,
    difficulty: 'easy',
    difficultyLabel: '空灵治愈',
    previewRange: { startBeat: 0, endBeat: 19 },
    themeColors: {
      primary: '#6366F1',
      secondary: '#4338CA',
      accent: '#A5B4FC',
    },
  },
  CARRYING_YOU_STEPS
);

export const alwaysWithMe: SongDefinition = createPureMusicSong(
  {
    id: 'always-with-me',
    tag: '治愈轻音',
    title: 'Always With Me',
    subtitle: '永远同在',
    artist: '木村弓 · 千与千寻',
    bpm: 96,
    baseBeatsPerSecond: 2.55,
    difficulty: 'easy',
    difficultyLabel: '温暖童话',
    previewRange: { startBeat: 0, endBeat: 18 },
    themeColors: {
      primary: '#F59E0B',
      secondary: '#D97706',
      accent: '#FDE68A',
    },
  },
  ALWAYS_WITH_ME_STEPS
);

export const gymnopedie1: SongDefinition = createPureMusicSong(
  {
    id: 'gymnopedie-1',
    tag: '极简助眠',
    title: 'Gymnopédie No. 1',
    subtitle: '裸体歌舞第一号',
    artist: 'Erik Satie · 萨蒂',
    bpm: 72,
    baseBeatsPerSecond: 2.2,
    difficulty: 'easy',
    difficultyLabel: '静谧舒缓',
    previewRange: { startBeat: 12, endBeat: 30 },
    themeColors: {
      primary: '#8B5CF6',
      secondary: '#6D28D9',
      accent: '#DDD6FE',
    },
  },
  GYMNOPEDIE_1_STEPS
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
