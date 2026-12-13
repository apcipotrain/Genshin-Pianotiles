import type {
  PianoNoteSpec,
  RawMusicEvent,
  SongDefinition,
} from '../types/game';
import { generatePianoTilesChart } from './rhythmChartGenerator';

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
 * Pure musical score of Yiruma's "River Flows In You" (Key: A Major / F# Minor).
 * Contains ONLY musical beats, durations, melody/harmony pitches, dynamics, and accompaniment.
 * Tile types ('single' / 'hold' / 'double') and 4-lane assignments are generated automatically
 * by `generatePianoTilesChart`.
 */
export const RIVER_FLOWS_RAW_SCORE: RawMusicEvent[] = [
  // =========================================================================
  // INTRO (Bars 1-4): Iconic tender A5-G#5-A5-G#5-A5-E5-A5-D5 motif
  // Harmony: F#m7 -> Dmaj7 -> A -> E
  // =========================================================================
  // Bar 1 (F#m7)
  {
    beat: 0.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.54, 2.4, 0.03),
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
    velocity: 0.8,
    accompaniment: [n('C#4', 0.45, 1.8)],
    section: 'Intro',
  },
  { beat: 5.0, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.74, section: 'Intro' },
  { beat: 6.0, durationBeats: 1.0, melodyPitch: 'A5', velocity: 0.78, section: 'Intro' },

  // Bar 2 (Dmaj7)
  {
    beat: 7.0,
    durationBeats: 2.5,
    melodyPitch: 'D5',
    velocity: 0.82,
    phraseEnd: true,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.8, 0.03),
    section: 'Intro',
  },
  {
    beat: 9.5,
    durationBeats: 1.0,
    melodyPitch: 'A4',
    velocity: 0.68,
    accompaniment: [n('A3', 0.44, 1.6)],
    section: 'Intro',
  },
  { beat: 10.5, durationBeats: 1.0, melodyPitch: 'C#5', velocity: 0.72, section: 'Intro' },

  // Bar 3 (A -> E)
  {
    beat: 11.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: rolledChord(['A2', 'E3', 'C#4'], 0.54, 2.4, 0.03),
    section: 'Intro',
  },
  { beat: 12.5, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.72, section: 'Intro' },
  {
    beat: 13.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.78,
    accompaniment: [n('E4', 0.46, 1.8)],
    section: 'Intro',
  },
  { beat: 14.5, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.72, section: 'Intro' },
  {
    beat: 15.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.8,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.52, 2.3, 0.03),
    section: 'Intro',
  },
  { beat: 16.5, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.74, section: 'Intro' },
  {
    beat: 17.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.78,
    accompaniment: [n('B3', 0.46, 1.7)],
    section: 'Intro',
  },

  // Bar 4 (E resolution)
  {
    beat: 18.5,
    durationBeats: 1.0,
    melodyPitch: 'D5',
    velocity: 0.76,
    accompaniment: [n('G#3', 0.45, 1.7)],
    section: 'Intro',
  },
  { beat: 19.5, durationBeats: 1.0, melodyPitch: 'C#5', velocity: 0.74, section: 'Intro' },
  {
    beat: 20.5,
    durationBeats: 2.5,
    melodyPitch: 'B4',
    velocity: 0.8,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'G#3', 'E4'], 0.54, 2.8, 0.03),
    section: 'Intro',
  },

  // =========================================================================
  // THEME A (Bars 5-8): Lyrical singing verse with warm broken accompaniment
  // =========================================================================
  // Bar 5 (F#m7)
  { beat: 23.5, durationBeats: 1.0, melodyPitch: 'A4', velocity: 0.7, section: 'Theme A' },
  { beat: 24.5, durationBeats: 1.0, melodyPitch: 'B4', velocity: 0.74, section: 'Theme A' },
  {
    beat: 25.5,
    durationBeats: 2.0,
    melodyPitch: 'C#5',
    velocity: 0.84,
    accompaniment: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.56, 2.6, 0.028),
    section: 'Theme A',
  },
  {
    beat: 27.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.82,
    accompaniment: [n('A3', 0.48, 1.7)],
    section: 'Theme A',
  },
  { beat: 28.5, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.74, section: 'Theme A' },
  {
    beat: 29.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.8,
    accompaniment: [n('C#4', 0.48, 1.7)],
    section: 'Theme A',
  },
  { beat: 30.5, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.76, section: 'Theme A' },

  // Bar 6 (Dmaj7)
  {
    beat: 31.5,
    durationBeats: 2.0,
    melodyPitch: 'D5',
    velocity: 0.84,
    phraseEnd: true,
    accompaniment: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.56, 2.6, 0.028),
    section: 'Theme A',
  },
  {
    beat: 33.5,
    durationBeats: 1.0,
    melodyPitch: 'A4',
    velocity: 0.72,
    accompaniment: [n('A3', 0.46, 1.6)],
    section: 'Theme A',
  },
  { beat: 34.5, durationBeats: 1.0, melodyPitch: 'C#5', velocity: 0.76, section: 'Theme A' },
  {
    beat: 35.5,
    durationBeats: 1.0,
    melodyPitch: 'D5',
    velocity: 0.78,
    accompaniment: [n('F#3', 0.48, 1.7)],
    section: 'Theme A',
  },
  { beat: 36.5, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.82, section: 'Theme A' },

  // Bar 7 (A)
  {
    beat: 37.5,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.82,
    accompaniment: rolledChord(['A2', 'E3', 'A3'], 0.56, 2.3, 0.028),
    section: 'Theme A',
  },
  { beat: 38.5, durationBeats: 1.0, melodyPitch: 'B4', velocity: 0.74, section: 'Theme A' },
  {
    beat: 39.5,
    durationBeats: 2.0,
    melodyPitch: 'A4',
    velocity: 0.8,
    accompaniment: [n('E3', 0.46, 2.2), n('C#4', 0.48, 2.2)],
    section: 'Theme A',
  },
  { beat: 41.5, durationBeats: 1.0, melodyPitch: 'B4', velocity: 0.74, section: 'Theme A' },
  {
    beat: 42.5,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.8,
    accompaniment: [n('A3', 0.48, 1.7)],
    section: 'Theme A',
  },
  { beat: 43.5, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.82, section: 'Theme A' },

  // Bar 8 (E half-cadence)
  {
    beat: 44.5,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.8,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.3, 0.028),
    section: 'Theme A',
  },
  {
    beat: 45.5,
    durationBeats: 1.0,
    melodyPitch: 'A4',
    velocity: 0.74,
    accompaniment: [n('E3', 0.46, 1.7)],
    section: 'Theme A',
  },
  {
    beat: 46.5,
    durationBeats: 2.0,
    melodyPitch: 'B4',
    velocity: 0.82,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.54, 2.6, 0.028),
    section: 'Theme A',
  },

  // =========================================================================
  // THEME A' (Bars 9-12): Expressive octave variation, warm chords & buildup
  // =========================================================================
  // Bar 9 (F#m7)
  {
    beat: 49.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    harmonyPitch: 'A4',
    emphasis: true,
    velocity: 0.88,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.58, 2.4, 0.026),
    section: "Theme A'",
  },
  {
    beat: 50.0,
    durationBeats: 1.0,
    melodyPitch: 'G#5',
    velocity: 0.78,
    accompaniment: [n('C#4', 0.48, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 51.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: rolledChord(['F#3', 'A3', 'E4'], 0.5, 1.9, 0.024),
    section: "Theme A'",
  },
  { beat: 52.0, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.76, section: "Theme A'" },
  {
    beat: 53.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.82,
    accompaniment: [n('C#4', 0.48, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 54.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.78,
    accompaniment: [n('A3', 0.46, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 55.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: [n('E4', 0.48, 1.7)],
    section: "Theme A'",
  },

  // Bar 10 (Dmaj7)
  {
    beat: 56.0,
    durationBeats: 1.0,
    melodyPitch: 'F#5',
    harmonyPitch: 'D5',
    emphasis: true,
    velocity: 0.86,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.58, 2.5, 0.026),
    section: "Theme A'",
  },
  {
    beat: 57.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.78,
    accompaniment: [n('A3', 0.48, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 58.0,
    durationBeats: 1.0,
    melodyPitch: 'F#5',
    velocity: 0.82,
    accompaniment: [n('D4', 0.5, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 59.0,
    durationBeats: 2.0,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('F#4', 0.5, 2.2)],
    section: "Theme A'",
  },
  { beat: 61.0, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.78, section: "Theme A'" },
  {
    beat: 62.0,
    durationBeats: 1.0,
    melodyPitch: 'D5',
    velocity: 0.78,
    accompaniment: [n('A3', 0.48, 1.7)],
    section: "Theme A'",
  },

  // Bar 11 (A)
  {
    beat: 63.0,
    durationBeats: 1.0,
    melodyPitch: 'C#6',
    harmonyPitch: 'C#5',
    emphasis: true,
    velocity: 0.88,
    accompaniment: rolledChord(['A2', 'E3', 'A3'], 0.58, 2.5, 0.026),
    section: "Theme A'",
  },
  {
    beat: 64.0,
    durationBeats: 1.0,
    melodyPitch: 'B5',
    velocity: 0.82,
    accompaniment: [n('E4', 0.5, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 65.0,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: [n('C#4', 0.5, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 66.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.78,
    accompaniment: [n('A3', 0.48, 1.7)],
    section: "Theme A'",
  },
  { beat: 67.0, durationBeats: 1.0, melodyPitch: 'C#5', velocity: 0.76, section: "Theme A'" },
  {
    beat: 68.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.8,
    accompaniment: [n('C#4', 0.5, 1.7)],
    section: "Theme A'",
  },

  // Bar 12 (E — Accelerating upward river run into Climax!)
  {
    beat: 69.0,
    durationBeats: 1.0,
    melodyPitch: 'G#5',
    velocity: 0.84,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.58, 2.4, 0.026),
    section: "Theme A'",
  },
  {
    beat: 70.0,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.78,
    accompaniment: [n('B3', 0.5, 1.7)],
    section: "Theme A'",
  },
  {
    beat: 71.0,
    durationBeats: 0.5,
    melodyPitch: 'A4',
    velocity: 0.72,
    accompaniment: [n('E3', 0.46, 1.5)],
    section: "Theme A'",
  },
  { beat: 71.5, durationBeats: 0.5, melodyPitch: 'B4', velocity: 0.75, section: "Theme A'" },
  {
    beat: 72.0,
    durationBeats: 0.5,
    melodyPitch: 'C#5',
    velocity: 0.78,
    accompaniment: [n('G#3', 0.48, 1.5)],
    section: "Theme A'",
  },
  { beat: 72.5, durationBeats: 0.5, melodyPitch: 'D5', velocity: 0.8, section: "Theme A'" },
  {
    beat: 73.0,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.83,
    accompaniment: [n('B3', 0.5, 1.5)],
    section: "Theme A'",
  },
  { beat: 73.5, durationBeats: 0.5, melodyPitch: 'G#5', velocity: 0.86, section: "Theme A'" },

  // =========================================================================
  // THEME B / CLIMAX (Bars 13-20): Iconic cascading 16th-note river arpeggios
  // =========================================================================
  // Bar 13 (F#m7 — Sparkling river motif cascade)
  {
    beat: 74.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.9,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { beat: 74.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.84, section: 'Climax' },
  {
    beat: 75.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: [n('F#3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 75.5, durationBeats: 0.5, melodyPitch: 'G#5', velocity: 0.8, section: 'Climax' },
  {
    beat: 76.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('C#4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 76.5, durationBeats: 0.5, melodyPitch: 'E5', velocity: 0.8, section: 'Climax' },
  {
    beat: 77.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('A3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 77.5, durationBeats: 0.5, melodyPitch: 'D5', velocity: 0.82, section: 'Climax' },

  // Bar 14 (Dmaj7 — Rising river wave)
  {
    beat: 78.0,
    durationBeats: 0.5,
    melodyPitch: 'D5',
    velocity: 0.88,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { beat: 78.5, durationBeats: 0.5, melodyPitch: 'E5', velocity: 0.82, section: 'Climax' },
  {
    beat: 79.0,
    durationBeats: 0.5,
    melodyPitch: 'F#5',
    velocity: 0.84,
    accompaniment: [n('A3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 79.5, durationBeats: 0.5, melodyPitch: 'G#5', velocity: 0.84, section: 'Climax' },
  {
    beat: 80.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.88,
    accompaniment: [n('D4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 80.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.86, section: 'Climax' },
  {
    beat: 81.0,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: [n('F#3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 81.5, durationBeats: 0.5, melodyPitch: 'F#5', velocity: 0.8, section: 'Climax' },

  // Bar 15 (A — High sparkling crest)
  {
    beat: 82.0,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.86,
    accompaniment: rolledChord(['A2', 'E3', 'C#4'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { beat: 82.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.86, section: 'Climax' },
  {
    beat: 83.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.88,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 83.5, durationBeats: 0.5, melodyPitch: 'C#6', velocity: 0.92, section: 'Climax' },
  {
    beat: 84.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.86,
    accompaniment: [n('A3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 84.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.84, section: 'Climax' },
  {
    beat: 85.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.82,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 85.5, durationBeats: 0.5, melodyPitch: 'E5', velocity: 0.8, section: 'Climax' },

  // Bar 16 (E — Shimmering crest & expressive breath before Peak)
  {
    beat: 86.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.88,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.62, 2.3, 0.02),
    section: 'Climax',
  },
  { beat: 86.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.86, section: 'Climax' },
  {
    beat: 87.0,
    durationBeats: 0.5,
    melodyPitch: 'E6',
    velocity: 0.92,
    accompaniment: [n('B3', 0.54, 1.7)],
    section: 'Climax',
  },
  { beat: 87.5, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.84, section: 'Climax' },
  {
    beat: 88.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.82,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 88.5, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.8, section: 'Climax' },
  {
    beat: 89.5,
    durationBeats: 2.0,
    melodyPitch: 'B4',
    velocity: 0.84,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'G#3', 'E4'], 0.58, 2.6, 0.026),
    section: 'Climax',
  },

  // Bar 17 (F#m7 — Climax Peak!)
  {
    beat: 92.0,
    durationBeats: 1.0,
    melodyPitch: 'C#6',
    harmonyPitch: 'C#5',
    emphasis: true,
    velocity: 0.92,
    accompaniment: rolledChord(['F#2', 'C#3', 'F#3', 'A3'], 0.64, 2.5, 0.022),
    section: 'Climax',
  },
  {
    beat: 93.0,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.86,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 93.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.84, section: 'Climax' },
  {
    beat: 94.0,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.84,
    accompaniment: [n('C#4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 94.5, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.86, section: 'Climax' },
  {
    beat: 95.0,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.82,
    accompaniment: [n('A3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 95.5, durationBeats: 1.0, melodyPitch: 'A5', velocity: 0.86, section: 'Climax' },

  // Bar 18 (Dmaj7 — Soaring D6 waterfall)
  {
    beat: 96.5,
    durationBeats: 1.0,
    melodyPitch: 'D6',
    harmonyPitch: 'F#5',
    emphasis: true,
    velocity: 0.92,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.64, 2.5, 0.022),
    section: 'Climax',
  },
  {
    beat: 97.5,
    durationBeats: 0.5,
    melodyPitch: 'C#6',
    velocity: 0.88,
    accompaniment: [n('A3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 98.0, durationBeats: 0.5, melodyPitch: 'B5', velocity: 0.84, section: 'Climax' },
  {
    beat: 98.5,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.86,
    accompaniment: [n('F#4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 99.0, durationBeats: 0.5, melodyPitch: 'F#5', velocity: 0.82, section: 'Climax' },
  {
    beat: 99.5,
    durationBeats: 0.5,
    melodyPitch: 'A5',
    velocity: 0.84,
    accompaniment: [n('D4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 100.0, durationBeats: 1.0, melodyPitch: 'D5', velocity: 0.8, section: 'Climax' },

  // Bar 19 (A — Cascading downward scale waterfall!)
  {
    beat: 101.0,
    durationBeats: 1.0,
    melodyPitch: 'E6',
    harmonyPitch: 'E5',
    emphasis: true,
    velocity: 0.92,
    accompaniment: rolledChord(['A2', 'E3', 'C#4'], 0.62, 2.4, 0.02),
    section: 'Climax',
  },
  { beat: 102.0, durationBeats: 0.5, melodyPitch: 'C#6', velocity: 0.88, section: 'Climax' },
  {
    beat: 102.5,
    durationBeats: 0.5,
    melodyPitch: 'B5',
    velocity: 0.86,
    accompaniment: [n('E4', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 103.0, durationBeats: 0.5, melodyPitch: 'A5', velocity: 0.84, section: 'Climax' },
  {
    beat: 103.5,
    durationBeats: 0.5,
    melodyPitch: 'G#5',
    velocity: 0.82,
    accompaniment: [n('A3', 0.52, 1.6)],
    section: 'Climax',
  },
  { beat: 104.0, durationBeats: 0.5, melodyPitch: 'F#5', velocity: 0.8, section: 'Climax' },
  {
    beat: 104.5,
    durationBeats: 0.5,
    melodyPitch: 'E5',
    velocity: 0.78,
    accompaniment: [n('C#4', 0.5, 1.6)],
    section: 'Climax',
  },
  { beat: 105.0, durationBeats: 0.5, melodyPitch: 'D5', velocity: 0.76, section: 'Climax' },

  // Bar 20 (E — Calming descent into Reprise)
  {
    beat: 105.5,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.8,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.56, 2.4, 0.028),
    section: 'Climax',
  },
  {
    beat: 106.5,
    durationBeats: 1.0,
    melodyPitch: 'B4',
    velocity: 0.76,
    accompaniment: [n('E3', 0.46, 1.7)],
    section: 'Climax',
  },
  {
    beat: 107.5,
    durationBeats: 2.0,
    melodyPitch: 'A4',
    velocity: 0.76,
    accompaniment: [n('G#3', 0.46, 2.2)],
    section: 'Climax',
  },
  {
    beat: 109.5,
    durationBeats: 2.5,
    melodyPitch: 'B4',
    velocity: 0.78,
    phraseEnd: true,
    accompaniment: rolledChord(['E2', 'B2', 'G#3', 'E4'], 0.54, 2.8, 0.03),
    section: 'Climax',
  },

  // =========================================================================
  // THEME C / REPRISE & OUTRO (Bars 21-24): Tender return & warm resolution
  // =========================================================================
  // Bar 21 (F#m7)
  {
    beat: 112.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.8,
    accompaniment: rolledChord(['F#2', 'C#3', 'A3'], 0.52, 2.4, 0.03),
    section: 'Outro',
  },
  { beat: 113.5, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.7, section: 'Outro' },
  {
    beat: 114.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.76,
    accompaniment: [n('F#3', 0.44, 1.8)],
    section: 'Outro',
  },
  { beat: 115.5, durationBeats: 1.0, melodyPitch: 'G#5', velocity: 0.7, section: 'Outro' },
  {
    beat: 116.5,
    durationBeats: 1.0,
    melodyPitch: 'A5',
    velocity: 0.78,
    accompaniment: [n('C#4', 0.44, 1.8)],
    section: 'Outro',
  },
  { beat: 117.5, durationBeats: 1.0, melodyPitch: 'E5', velocity: 0.72, section: 'Outro' },
  { beat: 118.5, durationBeats: 1.0, melodyPitch: 'A5', velocity: 0.76, section: 'Outro' },

  // Bar 22 (Dmaj7)
  {
    beat: 119.5,
    durationBeats: 2.0,
    melodyPitch: 'D5',
    velocity: 0.8,
    phraseEnd: true,
    accompaniment: rolledChord(['D2', 'A2', 'F#3'], 0.52, 2.7, 0.03),
    section: 'Outro',
  },
  {
    beat: 121.5,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.74,
    accompaniment: [n('A3', 0.44, 1.7)],
    section: 'Outro',
  },
  { beat: 122.5, durationBeats: 1.0, melodyPitch: 'B4', velocity: 0.72, section: 'Outro' },

  // Bar 23 (E -> A tender rise)
  {
    beat: 123.5,
    durationBeats: 1.0,
    melodyPitch: 'A4',
    velocity: 0.72,
    accompaniment: rolledChord(['E2', 'B2', 'G#3'], 0.5, 2.4, 0.03),
    section: 'Outro',
  },
  {
    beat: 124.5,
    durationBeats: 1.0,
    melodyPitch: 'C#5',
    velocity: 0.74,
    accompaniment: [n('E3', 0.44, 1.8)],
    section: 'Outro',
  },
  {
    beat: 125.5,
    durationBeats: 1.0,
    melodyPitch: 'E5',
    velocity: 0.76,
    accompaniment: [n('B3', 0.44, 1.8)],
    section: 'Outro',
  },
  {
    beat: 126.5,
    durationBeats: 2.0,
    melodyPitch: 'G#5',
    velocity: 0.78,
    accompaniment: [n('E4', 0.46, 2.2)],
    section: 'Outro',
  },

  // Bar 24 (A — Warm blooming final hold chord for seamless endless loop)
  {
    beat: 128.5,
    durationBeats: 3.0,
    melodyPitch: 'A5',
    velocity: 0.86,
    phraseEnd: true,
    emphasis: true,
    accompaniment: [
      ...rolledChord(['A2', 'E3', 'A3', 'C#4', 'E4'], 0.54, 3.6, 0.032),
      n('A4', 0.68, 3.5, 0.16),
      n('C#5', 0.74, 3.5, 0.195),
      n('E5', 0.78, 3.6, 0.23),
    ],
    section: 'Outro',
  },
];

const GENERATED_CHART = generatePianoTilesChart(RIVER_FLOWS_RAW_SCORE, {
  gridQuantum: 0.5,
  minHoldDuration: 1.6,
  maxHoldDuration: 3.2,
  enableDoubles: true,
  loopTailBeats: 1.5,
});

export const riverFlowsInYou: SongDefinition = {
  id: 'river-flows-in-you',
  playlistId: 'pure-music',
  tag: '治愈钢琴',
  title: 'River Flows In You',
  subtitle: '你的心河',
  artist: 'Yiruma',
  bpm: 80,
  baseBeatsPerSecond: 2.75,
  totalBeats: GENERATED_CHART.totalBeats,
  difficulty: 'medium',
  difficultyLabel: '经典抒情',
  previewRange: {
    startBeat: 0,
    endBeat: 23,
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
