import type {
  PianoNoteSpec,
  RawMusicEvent,
  SongDefinition,
} from '../types/game';
import { generatePianoTilesChart } from '../algorithms';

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
  velocity = 0.56,
  duration = 2.2,
  stepDelay = 0.028
): PianoNoteSpec[] {
  return pitches.map((pitch, idx) =>
    n(pitch, Math.max(0.35, velocity - idx * 0.02), duration, idx * stepDelay)
  );
}

/**
 * Pure musical score of Yiruma's "River Flows In You" (Key: A Major / F# Minor, 4/4).
 *
 * Canonical rhythm grid:
 * - 1.0 score-beat = 1 eighth-note
 * - 0.5 score-beat = 1 sixteenth-note
 * - 2.0 score-beats = 1 quarter-note
 * - 4.0 score-beats = 1 half-note (1 chord per 4.0 beats: F#m -> D -> A -> E)
 * - 8.0 score-beats = 1 full 4/4 bar (Bars 1-16 = exact 0.0 .. 128.0 beats)
 *
 * Tile types ('single' / 'hold' / 'double') and 4-lane assignments are generated
 * automatically by `generatePianoTilesChart`.
 */
export const RIVER_FLOWS_RAW_SCORE: RawMusicEvent[] = [
  // =========================================================================
  // INTRO (Bars 1-4, beats 0.0 .. 32.0): Iconic A5-G#5-A5-G#5-A5-E5-A5-D5 motif
  // Harmony: F#m (4) -> D (4) -> A (4) -> E (4)
  // =========================================================================
  // Bar 1 (0..8): F#m (0..4) -> D (4..8)
  {
    beat: 0.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.54, 2.4, 0.028),
    section: 'Intro',
  },
  { beat: 1.0, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.72, section: 'Intro' },
  {
    beat: 2.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.78,
    accompaniment: [n('F#3', 0.46, 1.8)],
    section: 'Intro',
  },
  { beat: 3.0, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.72, section: 'Intro' },
  {
    beat: 4.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.82,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.028),
    section: 'Intro',
  },
  { beat: 5.0, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.74, section: 'Intro' },
  { beat: 6.0, durationBeats: 1.0, melodyPitch: 'A5', velocity: 0.78, section: 'Intro' },
  {
    beat: 7.0,
    durationBeats: 3.0,
    melodyPitch: 'D5',
    velocity: 0.82,
    phraseEnd: true,
    accompaniment: [n('D3', 0.46, 2.6), n('F#3', 0.44, 2.6, 0.024)],
    section: 'Intro',
  },

  // Bar 2 (8..16): A (8..12, D5 held 7..10) -> E (12..16)
  {
    beat: 10.0,
    durationBeats: 1.0,
    melodyPitch: 'A4',
    velocity: 0.72,
    accompaniment: rolledChord(['A2', 'E3', 'C#4'], 0.52, 2.2, 0.028),
    section: 'Intro',
  },
  { beat: 11.0, durationBeats: 1.0, melodyPitch: 'C#5', velocity: 0.76, section: 'Intro' },
  {
    beat: 12.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.82,
    accompaniment: rolledChord(['E2', 'B2', 'E3'], 0.52, 2.3, 0.028),
    section: 'Intro',
  },
  {
    beat: 13.0,
    durationBeats: 1.0,
    melodyPitch: 'G#5',
    velocity: 0.76,
    accompaniment: [n('G#3', 0.46, 1.8)],
    section: 'Intro',
  },
  {
    beat: 14.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.78,
    accompaniment: [n('E3', 0.44, 1.7)],
    section: 'Intro',
  },
  { beat: 15.0, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.74, section: 'Intro' },

  // Bar 3 (16..24): F#m (16..20) -> D (20..24)
  {
    beat: 16.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.54, 2.4, 0.028),
    section: 'Intro',
  },
  { beat: 17.0, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.72, section: 'Intro' },
  {
    beat: 18.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.78,
    accompaniment: [n('F#3', 0.46, 1.8)],
    section: 'Intro',
  },
  { beat: 19.0, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.72, section: 'Intro' },
  {
    beat: 20.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.82,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.028),
    section: 'Intro',
  },
  { beat: 21.0, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.74, section: 'Intro' },
  { beat: 22.0, durationBeats: 1.0, melodyPitch: 'A5', velocity: 0.78, section: 'Intro' },
  {
    beat: 23.0,
    durationBeats: 2.0,
    melodyPitch: 'D5',
    velocity: 0.82,
    accompaniment: [n('D3', 0.46, 2.2), n('F#3', 0.44, 2.2, 0.024)],
    section: 'Intro',
  },

  // Bar 4 (24..32): A (24..28, D5 held 23..25) -> E (28..32) + 16th pickup into Theme A
  {
    beat: 25.0,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.78,
    accompaniment: rolledChord(['A2', 'E3', 'A3'], 0.52, 2.2, 0.028),
    section: 'Intro',
  },
  { beat: 26.0, durationBeats: 1.0, melodyPitch: 'B4', velocity: 0.74, section: 'Intro' },
  { beat: 27.0, durationBeats: 1.0, melodyPitch: 'A4', velocity: 0.72, section: 'Intro' },
  {
    beat: 28.0,
    durationBeats: 3.0,
    melodyPitch: 'B4',
    velocity: 0.8,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.8, 0.028),
    section: 'Intro',
  },
  { beat: 31.0, durationBeats: 0.5, melodyPitch: 'A4', velocity: 0.7, section: 'Intro' },
  { beat: 31.5, durationBeats: 0.5, melodyPitch: 'B4', velocity: 0.74, section: 'Intro' },

  // =========================================================================
  // THEME A (Bars 5-8, beats 32.0 .. 64.0): Iconic lyrical singing verse
  // Harmony: F#m (32) -> D (36) -> A (40) -> E (44) -> F#m (48) -> D (52) -> A (56) -> E (60)
  // =========================================================================
  // Bar 5 (32..40): F#m (32..36) -> D (36..40)
  {
    beat: 32.0,
    durationBeats: 2.0,
    melodyPitch: 'C#5',
    velocity: 0.84,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.56, 2.5, 0.028),
    section: 'Theme A',
  },
  {
    beat: 34.0,
    durationBeats: 1.0,
    melodyPitch: 'A4',
    velocity: 0.72,
    accompaniment: [n('F#3', 0.46, 1.7)],
    section: 'Theme A',
  },
  { beat: 35.0, durationBeats: 1.0, melodyPitch: 'C#5', velocity: 0.76, section: 'Theme A' },
  {
    beat: 36.0,
    durationBeats: 2.0,
    melodyPitch: 'D5',
    velocity: 0.84,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.56, 2.5, 0.028),
    section: 'Theme A',
  },
  {
    beat: 38.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.78,
    accompaniment: [n('A3', 0.46, 1.7)],
    section: 'Theme A',
  },
  { beat: 39.0, durationBeats: 1.0, melodyPitch: 'D5', velocity: 0.76, section: 'Theme A' },

  // Bar 6 (40..48): A (40..44) -> E (44..48) + signature 16th pickup
  {
    beat: 40.0,
    durationBeats: 2.0,
    melodyPitch: 'C#5',
    velocity: 0.84,
    accompaniment: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.5, 0.028),
    section: 'Theme A',
  },
  {
    beat: 42.0,
    durationBeats: 1.0,
    melodyPitch: 'B4',
    velocity: 0.74,
    accompaniment: [n('E3', 0.46, 1.7)],
    section: 'Theme A',
  },
  { beat: 43.0, durationBeats: 1.0, melodyPitch: 'A4', velocity: 0.72, section: 'Theme A' },
  {
    beat: 44.0,
    durationBeats: 2.5,
    melodyPitch: 'B4',
    velocity: 0.82,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.6, 0.028),
    section: 'Theme A',
  },
  { beat: 46.5, durationBeats: 0.5, melodyPitch: 'A4', velocity: 0.72, section: 'Theme A' },
  { beat: 47.0, durationBeats: 0.5, melodyPitch: 'B4', velocity: 0.76, section: 'Theme A' },
  { beat: 47.5, durationBeats: 0.5, melodyPitch: 'C#5', velocity: 0.8, section: 'Theme A' },

  // Bar 7 (48..56): F#m (48..52) -> D (52..56) — Soaring octave variation
  {
    beat: 48.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.58, 2.4, 0.026),
    section: "Theme A'",
  },
  {
    beat: 49.0,
    durationBeats: 1.0,
    melodyPitch: 'G#5',
    velocity: 0.78,
    accompaniment: [n('C#4', 0.48, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 50.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: [n('F#3', 0.48, 1.8)],
    section: "Theme A'",
  },
  { beat: 51.0, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.78, section: "Theme A'" },
  {
    beat: 52.0,
    durationBeats: 2.0,
    melodyPitch: 'D5',
    velocity: 0.86,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.58, 2.6, 0.026),
    section: "Theme A'",
  },
  {
    beat: 54.0,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.78,
    accompaniment: [n('A3', 0.48, 1.7)],
    section: "Theme A'",
  },
  { beat: 55.0, durationBeats: 1.0, melodyPitch: 'D5', velocity: 0.8, section: "Theme A'" },

  // Bar 8 (56..64): A (56..60) -> E (60..64) — Radiant chord & 16th launch into Climax
  {
    beat: 56.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    harmonyPitch: 'C#5',
    emphasis: true,
    velocity: 0.86,
    accompaniment: rolledChord(['A2', 'E3', 'A3'], 0.58, 2.4, 0.026),
    section: "Theme A'",
  },
  { beat: 57.0, durationBeats: 1.0, melodyPitch: 'C#5', velocity: 0.78, section: "Theme A'" },
  {
    beat: 58.0,
    durationBeats: 1.0,
    melodyPitch: 'B4',
    velocity: 0.76,
    accompaniment: [n('E3', 0.46, 1.7)],
    section: "Theme A'",
  },
  { beat: 59.0, durationBeats: 1.0, melodyPitch: 'A4', velocity: 0.74, section: "Theme A'" },
  {
    beat: 60.0,
    durationBeats: 2.0,
    melodyPitch: 'B4',
    velocity: 0.82,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.4, 0.026),
    section: "Theme A'",
  },
  {
    beat: 62.0,
    durationBeats: 0.5,
    melodyPitch: 'A4',
    velocity: 0.74,
    accompaniment: [n('E3', 0.46, 1.4)],
    section: "Theme A'",
  },
  { beat: 62.5, durationBeats: 0.5, melodyPitch: 'B4', velocity: 0.78, section: "Theme A'" },
  {
    beat: 63.0,
    durationBeats: 0.5,
    melodyPitch: 'C#5',
    velocity: 0.82,
    accompaniment: [n('A3', 0.48, 1.4)],
    section: "Theme A'",
  },
  { beat: 63.5, durationBeats: 0.5, melodyPitch: 'E5', velocity: 0.86, section: "Theme A'" },

  // =========================================================================
  // THEME B / FLOWING RIVER CLIMAX (Bars 9-14, beats 64.0 .. 112.0)
  // Wave 1 (Bars 9-10, 64..80): Continuous shimmering 16th-note river cascade
  // =========================================================================
  // Bar 9 (64..72): F#m (64..68) -> D (68..72)
  {
    beat: 64.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.9,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { beat: 64.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.84, section: 'Climax' },
  {
    beat: 65.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: [n('F#3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 65.5, durationBeats: 0.5, melodyPitch: 'G#5', velocity: 0.8, section: 'Climax' },
  {
    beat: 66.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('C#4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 66.5, durationBeats: 0.5, melodyPitch: 'E5', velocity: 0.8, section: 'Climax' },
  {
    beat: 67.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('A3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 67.5, durationBeats: 0.5, melodyPitch: 'D5', velocity: 0.82, section: 'Climax' },

  {
    beat: 68.0,
    durationBeats: 0.5,
    melodyPitch: 'A4',
    velocity: 0.86,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { beat: 68.5, durationBeats: 0.5, melodyPitch: 'B4', velocity: 0.82, section: 'Climax' },
  {
    beat: 69.0,
    durationBeats: 0.5,
    melodyPitch: 'C#5',
    velocity: 0.84,
    accompaniment: [n('A3', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 69.5, durationBeats: 0.5, melodyPitch: 'D5', velocity: 0.84, section: 'Climax' },
  {
    beat: 70.0,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.86,
    accompaniment: [n('A3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 70.5, durationBeats: 0.5, melodyPitch: 'F#5', velocity: 0.86, section: 'Climax' },
  {
    beat: 71.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.88,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 71.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.9, section: 'Climax' },

  // Bar 10 (72..80): A (72..76) -> E (76..80)
  {
    beat: 72.0,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.88,
    accompaniment: rolledChord(['A2', 'E3', 'C#4'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { beat: 72.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.86, section: 'Climax' },
  {
    beat: 73.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.88,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 73.5, durationBeats: 0.5, melodyPitch: 'C#6', velocity: 0.92, section: 'Climax' },
  {
    beat: 74.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.86,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 74.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.84, section: 'Climax' },
  {
    beat: 75.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.82,
    accompaniment: [n('E4', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 75.5, durationBeats: 0.5, melodyPitch: 'E5', velocity: 0.8, section: 'Climax' },

  {
    beat: 76.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.88,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { beat: 76.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.84, section: 'Climax' },
  {
    beat: 77.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.82,
    accompaniment: [n('B3', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 77.5, durationBeats: 0.5, melodyPitch: 'E5', velocity: 0.8, section: 'Climax' },
  {
    beat: 78.0,
    durationBeats: 2.0,
    melodyPitch: 'B4',
    velocity: 0.84,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'G#3', 'E4'], 0.58, 2.5, 0.026),
    section: 'Climax',
  },

  // =========================================================================
  // Wave 2 (Bars 11-14, 80..112): Surging double-chord downbeats & D6/E6 peak
  // =========================================================================
  // Bar 11 (80..88): F#m (80..84) -> D (84..88)
  {
    beat: 80.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    harmonyPitch: 'A4',
    emphasis: true,
    velocity: 0.92,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.64, 2.4, 0.022),
    section: 'Climax',
  },
  {
    beat: 81.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.86,
    accompaniment: [n('F#3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 81.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.84, section: 'Climax' },
  {
    beat: 82.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.84,
    accompaniment: [n('C#4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 82.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.86, section: 'Climax' },
  {
    beat: 83.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.82,
    accompaniment: [n('A3', 0.52, 1.7)],
    section: 'Climax',
  },

  {
    beat: 84.0,
    durationBeats: 1.0,
    melodyPitch: 'F#5',
    harmonyPitch: 'D5',
    emphasis: true,
    velocity: 0.9,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.64, 2.4, 0.022),
    section: 'Climax',
  },
  {
    beat: 85.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.84,
    accompaniment: [n('E4', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 85.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.86, section: 'Climax' },
  {
    beat: 86.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.88,
    accompaniment: [n('D4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 86.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.86, section: 'Climax' },
  {
    beat: 87.0,
    durationBeats: 1.0,
    melodyPitch: 'F#5',
    velocity: 0.82,
    accompaniment: [n('A3', 0.52, 1.7)],
    section: 'Climax',
  },

  // Bar 12 (88..96): A (88..92) -> E (92..96)
  {
    beat: 88.0,
    durationBeats: 1.0,
    melodyPitch: 'C#6',
    harmonyPitch: 'E5',
    emphasis: true,
    velocity: 0.92,
    accompaniment: rolledChord(['A2', 'E3', 'A3'], 0.64, 2.4, 0.022),
    section: 'Climax',
  },
  {
    beat: 89.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.86,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 89.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.84, section: 'Climax' },
  {
    beat: 90.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.84,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 90.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.86, section: 'Climax' },
  {
    beat: 91.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.82,
    accompaniment: [n('A3', 0.52, 1.7)],
    section: 'Climax',
  },

  {
    beat: 92.0,
    durationBeats: 1.0,
    melodyPitch: 'G#5',
    harmonyPitch: 'B4',
    emphasis: true,
    velocity: 0.9,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.64, 2.4, 0.022),
    section: 'Climax',
  },
  {
    beat: 93.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('E3', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 93.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.88, section: 'Climax' },
  {
    beat: 94.0,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.84,
    accompaniment: [n('B3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 94.5, durationBeats: 0.5, melodyPitch: 'G#5', velocity: 0.86, section: 'Climax' },
  {
    beat: 95.0,
    durationBeats: 1.0,
    melodyPitch: 'B5',
    velocity: 0.88,
    accompaniment: [n('E4', 0.52, 1.7)],
    section: 'Climax',
  },

  // Bar 13 (96..104): F#m (96..100) -> D (100..104) — Soaring A5-B5-C#6-D6-C#6-B5-A5-G#5 peak!
  {
    beat: 96.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.92,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.64, 2.4, 0.02),
    section: 'Climax',
  },
  { beat: 96.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.88, section: 'Climax' },
  {
    beat: 97.0,
    durationBeats: 0.5,
    melodyPitch: 'C#6',
    velocity: 0.92,
    accompaniment: [n('F#3', 0.54, 1.6)],
    section: 'Climax',
  },
  { beat: 97.5, durationBeats: 0.5, melodyPitch: 'D6', velocity: 0.95, section: 'Climax' },
  {
    beat: 98.0,
    durationBeats: 0.5,
    melodyPitch: 'C#6',
    velocity: 0.9,
    accompaniment: [n('A3', 0.54, 1.6)],
    section: 'Climax',
  },
  { beat: 98.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.86, section: 'Climax' },
  {
    beat: 99.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('C#4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 99.5, durationBeats: 0.5, melodyPitch: 'G#5', velocity: 0.84, section: 'Climax' },

  {
    beat: 100.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.9,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.64, 2.4, 0.02),
    section: 'Climax',
  },
  { beat: 100.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.86, section: 'Climax' },
  {
    beat: 101.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('D4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 101.5, durationBeats: 0.5, melodyPitch: 'F#5', velocity: 0.82, section: 'Climax' },
  {
    beat: 102.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: [n('F#3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 102.5, durationBeats: 0.5, melodyPitch: 'F#5', velocity: 0.8, section: 'Climax' },
  {
    beat: 103.0,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.8,
    accompaniment: [n('A3', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 103.5, durationBeats: 0.5, melodyPitch: 'D5', velocity: 0.78, section: 'Climax' },

  // Bar 14 (104..112): A (104..108) -> E (108..112) — Cascading waterfall down into Reprise
  {
    beat: 104.0,
    durationBeats: 0.5,
    melodyPitch: 'E6',
    velocity: 0.92,
    accompaniment: rolledChord(['A2', 'E3', 'C#4'], 0.62, 2.4, 0.02),
    section: 'Climax',
  },
  { beat: 104.5, durationBeats: 0.5, melodyPitch: 'C#6', velocity: 0.88, section: 'Climax' },
  {
    beat: 105.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.86,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 105.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.84, section: 'Climax' },
  {
    beat: 106.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.82,
    accompaniment: [n('E4', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 106.5, durationBeats: 0.5, melodyPitch: 'F#5', velocity: 0.8, section: 'Climax' },
  {
    beat: 107.0,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.78,
    accompaniment: [n('C#4', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 107.5, durationBeats: 0.5, melodyPitch: 'C#5', velocity: 0.76, section: 'Climax' },

  {
    beat: 108.0,
    durationBeats: 1.0,
    melodyPitch: 'B4',
    velocity: 0.8,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.4, 0.028),
    section: 'Climax',
  },
  {
    beat: 109.0,
    durationBeats: 1.0,
    melodyPitch: 'A4',
    velocity: 0.76,
    accompaniment: [n('E3', 0.46, 1.7)],
    section: 'Climax',
  },
  {
    beat: 110.0,
    durationBeats: 2.0,
    melodyPitch: 'B4',
    velocity: 0.78,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'G#3', 'E4'], 0.54, 2.5, 0.028),
    section: 'Climax',
  },

  // =========================================================================
  // GENTLE REPRISE & OUTRO (Bars 15-16, beats 112.0 .. 128.0)
  // Tender return to iconic motif & warm tonic A resolution for seamless loop
  // =========================================================================
  // Bar 15 (112..120): F#m (112..116) -> D (116..120)
  {
    beat: 112.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.8,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.52, 2.4, 0.03),
    section: 'Outro',
  },
  { beat: 113.0, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.7, section: 'Outro' },
  {
    beat: 114.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.76,
    accompaniment: [n('F#3', 0.44, 1.8)],
    section: 'Outro',
  },
  { beat: 115.0, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.7, section: 'Outro' },
  {
    beat: 116.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.78,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.52, 2.4, 0.03),
    section: 'Outro',
  },
  { beat: 117.0, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.72, section: 'Outro' },
  {
    beat: 118.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.76,
    accompaniment: [n('A3', 0.44, 1.8)],
    section: 'Outro',
  },
  {
    beat: 119.0,
    durationBeats: 2.0,
    melodyPitch: 'D5',
    velocity: 0.78,
    phraseEnd: true,
    accompaniment: [n('D3', 0.46, 2.4), n('F#3', 0.44, 2.4, 0.026)],
    section: 'Outro',
  },

  // Bar 16 (120..128): Tender C#5-B4-A4 cadence -> warm A5 chord hold (124..127.5 + 0.5 tail = 128.0)
  {
    beat: 121.0,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.76,
    accompaniment: rolledChord(['A2', 'E3', 'A3'], 0.5, 2.2, 0.03),
    section: 'Outro',
  },
  {
    beat: 122.0,
    durationBeats: 1.0,
    melodyPitch: 'B4',
    velocity: 0.74,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.48, 2.2, 0.03),
    section: 'Outro',
  },
  {
    beat: 123.0,
    durationBeats: 1.0,
    melodyPitch: 'A4',
    velocity: 0.72,
    accompaniment: [n('E3', 0.44, 1.8)],
    section: 'Outro',
  },
  {
    beat: 124.0,
    durationBeats: 3.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    phraseEnd: true,
    emphasis: true,
    accompaniment: [
      ...rolledChord(['A2', 'E3', 'A3', 'C#4', 'E4'], 0.54, 3.6, 0.032),
      n('A4', 0.66, 3.5, 0.16),
      n('C#5', 0.72, 3.5, 0.195),
      n('E5', 0.76, 3.6, 0.23),
    ],
    section: 'Outro',
  },
];

const GENERATED_CHART = generatePianoTilesChart(RIVER_FLOWS_RAW_SCORE, {
  bpm: 74,
  gridQuantum: 0.5,
  minHoldDuration: 1.6,
  maxHoldDuration: 3.5,
  enableDoubles: true,
  loopTailBeats: 0.5,
});

export const riverFlowsInYou: SongDefinition = {
  id: 'river-flows-in-you',
  playlistId: 'pure-music',
  tag: '治愈钢琴',
  title: 'River Flows In You',
  subtitle: '你的心河',
  artist: 'Yiruma',
  bpm: 74,
  baseBeatsPerSecond: GENERATED_CHART.tempoModel?.naturalGridBps ?? 2.47,
  tempoModel: GENERATED_CHART.tempoModel,
  totalBeats: GENERATED_CHART.totalBeats,
  difficulty: 'medium',
  difficultyLabel: '经典抒情',
  previewRange: {
    startBeat: 0,
    endBeat: 16,
  },
  themeColors: {
    primary: '#3B82F6',
    secondary: '#6366F1',
    accent: '#38BDF8',
  },
  tiles: GENERATED_CHART.tiles,
  rhythmReport: GENERATED_CHART.rhythmReport,
  sourceUrl: 'https://www.bilibili.com/video/BV1Px4y1X7RM/',
};
