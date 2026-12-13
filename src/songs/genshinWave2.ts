import type {
  PianoNoteSpec,
  RawMusicEvent,
  SongDefinition,
} from '../types/game';
import { generatePianoTilesChart } from '../algorithms';

const GENSHIN_SOURCE_URL = 'https://www.bilibili.com/video/BV1uHCmBdEhh/';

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
  pitches: readonly string[],
  velocity = 0.56,
  duration = 2.2,
  stepDelay = 0.028
): PianoNoteSpec[] {
  return pitches.map((pitch, idx) =>
    n(
      pitch,
      Math.max(0.34, Number((velocity - idx * 0.02).toFixed(2))),
      duration,
      Number((idx * stepDelay).toFixed(3))
    )
  );
}

interface NoteOpts {
  harmony?: string;
  accomp?: PianoNoteSpec[];
  vel?: number;
  phraseEnd?: boolean;
  emphasis?: boolean;
  /** Advance beat cursor by this amount (defaults to durationBeats) */
  step?: number;
}

class ScoreBuilder {
  private readonly events: RawMusicEvent[] = [];
  private cursor = 0;
  private currentSection = 'Intro';

  section(name: string, expectedBeat?: number): this {
    if (expectedBeat !== undefined && Math.abs(this.cursor - expectedBeat) > 0.001) {
      throw new Error(
        `Bar alignment mismatch at section "${name}": expected beat ${expectedBeat}, got ${this.cursor}`
      );
    }
    this.currentSection = name;
    return this;
  }

  add(pitch: string, durationBeats: number, opts: NoteOpts = {}): this {
    const event: RawMusicEvent = {
      beat: this.cursor,
      durationBeats,
      melodyPitch: pitch,
      velocity: opts.vel ?? 0.8,
      section: this.currentSection,
    };
    if (opts.harmony) event.harmonyPitch = opts.harmony;
    if (opts.accomp && opts.accomp.length > 0) event.accompaniment = opts.accomp;
    if (opts.phraseEnd) event.phraseEnd = true;
    if (opts.emphasis) event.emphasis = true;
    this.events.push(event);

    const advance = opts.step ?? durationBeats;
    this.cursor = Math.round((this.cursor + advance) * 100) / 100;
    return this;
  }

  build(expectedEndBeat?: number): RawMusicEvent[] {
    if (expectedEndBeat !== undefined && Math.abs(this.cursor - expectedEndBeat) > 0.001) {
      throw new Error(
        `Score end alignment mismatch: expected ${expectedEndBeat}, got ${this.cursor}`
      );
    }
    return this.events;
  }
}

interface GenshinSongMeta {
  id: string;
  title: string;
  subtitle: string;
  artist: string;
  tag: string;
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
}

function buildGenshinSong(
  meta: GenshinSongMeta,
  rawScore: readonly RawMusicEvent[]
): SongDefinition {
  const chart = generatePianoTilesChart(rawScore, {
    bpm: meta.bpm,
    gridQuantum: 0.5,
    minHoldDuration: 1.6,
    maxHoldDuration: 3.5,
    enableDoubles: true,
    loopTailBeats: 0.5,
  });

  return {
    id: meta.id,
    playlistId: 'genshin',
    tag: meta.tag,
    title: meta.title,
    subtitle: meta.subtitle,
    artist: meta.artist,
    bpm: meta.bpm,
    baseBeatsPerSecond: chart.tempoModel?.naturalGridBps ?? meta.baseBeatsPerSecond,
    tempoModel: chart.tempoModel,
    totalBeats: chart.totalBeats,
    difficulty: meta.difficulty,
    difficultyLabel: meta.difficultyLabel,
    previewRange: meta.previewRange,
    themeColors: meta.themeColors,
    tiles: chart.tiles,
    rhythmReport: chart.rhythmReport,
    sourceUrl: GENSHIN_SOURCE_URL,
  };
}

// ============================================================================
// 1. 轻策之夜 (Night in Qingce) — 璃月 · 轻策庄
// Key: G Major Pentatonic (G-A-B-D-E) | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: Intro (0) | Theme A (16) | Theme A2 (32) | Bridge (48) | Climax (64) | Coda (80)
// ============================================================================
const QINGCE_NIGHT_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro (Bars 1-2, 0..16): Open-fifth bamboo moonlight shimmer
  .section('Intro', 0)
  // Bar 1 (0..8): Gadd9 (0) -> Em7 (4)
  .add('D5', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'A3'], 0.46, 2.6, 0.034) })
  .add('E5', 1.0, { vel: 0.72 })
  .add('B4', 1.0, { vel: 0.74, accomp: [n('D4', 0.42, 1.9)] })
  .add('A4', 1.0, { vel: 0.7 })
  .add('G4', 2.0, { vel: 0.76, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.48, 2.8, 0.034) })
  .add('A4', 1.0, { vel: 0.72 })
  .add('B4', 1.0, { vel: 0.74 })

  // Bar 2 (8..16): Cadd9 (8) -> Dsus2 (12)
  .add('D5', 1.0, { vel: 0.76, accomp: rolledChord(['C2', 'G2', 'E3', 'D4'], 0.48, 2.6, 0.032) })
  .add('E5', 1.0, { vel: 0.78 })
  .add('G5', 1.0, { vel: 0.8, accomp: [n('B3', 0.44, 1.9)] })
  .add('E5', 1.0, { vel: 0.76 })
  .add('D5', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.48, 2.9, 0.034) })
  .add('B4', 1.0, { vel: 0.74 })
  .add('A4', 1.0, { vel: 0.72 })

  // Theme A (Bars 3-4, 16..32): Qingce bamboo-forest lullaby
  .section('Theme A', 16)
  // Bar 3 (16..24): G (16) -> Em7 (20)
  .add('B4', 1.0, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.6, 0.03) })
  .add('D5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: [n('G3', 0.44, 1.9)] })
  .add('G5', 1.0, { vel: 0.86 })
  .add('E5', 1.0, { vel: 0.84, harmony: 'G4', emphasis: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.5, 2.7, 0.03) })
  .add('D5', 0.5, { vel: 0.76 })
  .add('E5', 0.5, { vel: 0.78 })
  .add('B4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('G3', 0.45, 2.4)] })

  // Bar 4 (24..32): C (24) -> Dsus2 (28) -> G (30)
  .add('A4', 1.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'E3'], 0.5, 2.6, 0.03) })
  .add('B4', 1.0, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.84, harmony: 'G4', emphasis: true, accomp: [n('G3', 0.46, 2.0)] })
  .add('B4', 1.0, { vel: 0.78 })
  .add('A4', 0.5, { vel: 0.74, accomp: rolledChord(['D2', 'A2', 'E3'], 0.48, 2.5, 0.028) })
  .add('B4', 0.5, { vel: 0.76 })
  .add('A4', 1.0, { vel: 0.74 })
  .add('G4', 2.0, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.9, 0.032) })

  // Theme A2 (Bars 5-6, 32..48): Answering lullaby in higher moonlight register
  .section('Theme A2', 32)
  // Bar 5 (32..40): G (32) -> Em (36)
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.52, 2.7, 0.03) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.88, harmony: 'B4', emphasis: true, accomp: [n('D4', 0.46, 2.0)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.5, 2.7, 0.03) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('B3', 0.46, 2.5)] })

  // Bar 6 (40..48): C (40) -> Dsus2 (44) -> G (46)
  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.5, 2.7, 0.03) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('B4', 1.0, { vel: 0.78, accomp: [n('G3', 0.44, 1.9)] })
  .add('A4', 0.5, { vel: 0.74 })
  .add('G4', 0.5, { vel: 0.74 })
  .add('A4', 1.0, { vel: 0.78, accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.5, 2.6, 0.03) })
  .add('B4', 1.0, { vel: 0.8 })
  .add('G4', 2.0, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.52, 2.9, 0.032) })

  // Bridge (Bars 7-8, 48..64): Rippling lantern reflections on terraced waters
  .section('Bridge', 48)
  // Bar 7 (48..56): Cadd9 (48) -> G (52)
  .add('E5', 1.0, { vel: 0.84, harmony: 'G4', emphasis: true, accomp: rolledChord(['C2', 'G2', 'E3', 'D4'], 0.54, 2.7, 0.028) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84, accomp: [n('E4', 0.46, 1.8)] })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.52, 2.7, 0.03) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('B4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('D4', 0.46, 2.4)] })

  // Bar 8 (56..64): Am9-open (56) -> D (60)
  .add('A4', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'B3'], 0.5, 2.6, 0.03) })
  .add('B4', 0.5, { vel: 0.8 })
  .add('D5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.86, accomp: [n('G3', 0.46, 1.9)] })
  .add('G5', 1.0, { vel: 0.88 })
  .add('A5', 1.0, { vel: 0.9, harmony: 'D5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.8, 0.028) })
  .add('B5', 1.0, { vel: 0.9 })
  .add('A5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('D4', 0.48, 2.6)] })

  // Climax (Bars 9-10, 64..80): Soaring bamboo canopy under full moon
  .section('Climax', 64)
  // Bar 9 (64..72): G (64) -> Em7 (68)
  .add('B5', 1.0, { vel: 0.9, harmony: 'D5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.56, 2.8, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.86, accomp: [n('D4', 0.48, 1.9)] })
  .add('D5', 1.0, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.88, harmony: 'G4', emphasis: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.56, 2.8, 0.028) })
  .add('G5', 1.0, { vel: 0.88 })
  .add('E5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('B3', 0.48, 2.5)] })

  // Bar 10 (72..80): C (72) -> Dsus2 (76) -> G (78)
  .add('D5', 1.0, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.52, 2.7, 0.03) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.82, accomp: [n('G3', 0.46, 1.9)] })
  .add('D5', 1.0, { vel: 0.8 })
  .add('B4', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.5, 2.6, 0.03) })
  .add('A4', 1.0, { vel: 0.76 })
  .add('G4', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.52, 2.9, 0.032) })

  // Coda (Bars 11-12, 80..96): Drifting wind chimes in the mist
  .section('Coda', 80)
  // Bar 11 (80..88): Gadd9 (80) -> Em (84)
  .add('B4', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'A3'], 0.46, 2.6, 0.034) })
  .add('D5', 1.0, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.74, accomp: [n('B3', 0.42, 1.9)] })
  .add('D5', 1.0, { vel: 0.72 })
  .add('B4', 2.0, { vel: 0.74, accomp: rolledChord(['E2', 'B2', 'G3'], 0.44, 2.7, 0.034) })
  .add('A4', 1.0, { vel: 0.7 })
  .add('G4', 1.0, { vel: 0.7 })

  // Bar 12 (88..96): C (88) -> G final hold (92..95.5 + 0.5 tail = 96.0)
  .add('A4', 1.0, { vel: 0.72, accomp: rolledChord(['C2', 'G2', 'E3'], 0.44, 2.6, 0.034) })
  .add('B4', 1.0, { vel: 0.74 })
  .add('D5', 2.0, { vel: 0.76, accomp: [n('A3', 0.42, 2.2)] })
  .add('G5', 3.5, {
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'B3', 'D4', 'G4'], 0.48, 3.6, 0.04),
    step: 4.0,
  })
  .build(96);

// ============================================================================
// 2. 晨曦酒庄 (Dawn Winery Theme) — 蒙德 · 晨曦酒庄
// Key: E Minor / G Major | 3/4 Waltz (6.0 beats/bar) | 20 bars = 120.0 beats
// Sections: Intro (0) | Theme A (12) | Theme A2 (36) | Theme B (60) | Climax (84) | Coda (108)
// ============================================================================
const DAWN_WINERY_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro (Bars 1-2, 0..12): Warm baroque lute/piano waltz welcome
  .section('Intro', 0)
  // Bar 1 (0..6): Em
  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.48, 2.6, 0.032) })
  .add('B4', 1.0, { vel: 0.72 })
  .add('G4', 1.0, { vel: 0.74, accomp: [n('B3', 0.42, 1.8)] })
  .add('B4', 1.0, { vel: 0.74 })
  .add('E5', 1.0, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.74 })

  // Bar 2 (6..12): B7 -> pickup E5 into Greensleeves Theme A
  .add('B4', 2.0, { vel: 0.76, accomp: rolledChord(['B2', 'F#3', 'D#4'], 0.48, 2.7, 0.032) })
  .add('F#4', 1.0, { vel: 0.72 })
  .add('B4', 2.0, { vel: 0.78, phraseEnd: true, accomp: [n('D#4', 0.42, 2.0)] })
  .add('E5', 1.0, { vel: 0.8 })

  // Theme A (Bars 3-6, 12..36): Iconic Greensleeves-inspired Dawn Winery verse 1
  .section('Theme A', 12)
  // Bar 3 (12..18): Em
  .add('G5', 2.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.52, 2.8, 0.03) })
  .add('A5', 1.0, { vel: 0.82 })
  .add('B5', 1.5, { vel: 0.88, accomp: [n('G3', 0.46, 1.9)] })
  .add('C6', 0.5, { vel: 0.84 })
  .add('B5', 1.0, { vel: 0.82 })

  // Bar 4 (18..24): D
  .add('A5', 2.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.52, 2.8, 0.03) })
  .add('F#5', 1.0, { vel: 0.8 })
  .add('D5', 1.5, { vel: 0.8, accomp: [n('A3', 0.45, 1.9)] })
  .add('E5', 0.5, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.8 })

  // Bar 5 (24..30): C
  .add('G5', 2.0, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.52, 2.8, 0.03) })
  .add('E5', 1.0, { vel: 0.8 })
  .add('E5', 1.5, { vel: 0.8, accomp: [n('G3', 0.44, 1.8)] })
  .add('D#5', 0.5, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.8 })

  // Bar 6 (30..36): B7 -> pickup E5 into Theme A2
  .add('F#5', 2.0, { vel: 0.84, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.52, 2.8, 0.03) })
  .add('D#5', 1.0, { vel: 0.8 })
  .add('B4', 2.0, { vel: 0.78, phraseEnd: true, accomp: [n('F#3', 0.45, 2.2)] })
  .add('E5', 1.0, { vel: 0.82 })

  // Theme A2 (Bars 7-10, 36..60): Answering verse closing onto E minor home cadence
  .section('Theme A2', 36)
  // Bar 7 (36..42): Em
  .add('G5', 2.0, { vel: 0.86, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.54, 2.8, 0.028) })
  .add('A5', 1.0, { vel: 0.84 })
  .add('B5', 1.0, { vel: 0.9, harmony: 'E5', emphasis: true, accomp: [n('G3', 0.48, 2.0)] })
  .add('C6', 1.0, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.84 })

  // Bar 8 (42..48): D
  .add('A5', 2.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.8, 0.028) })
  .add('F#5', 1.0, { vel: 0.8 })
  .add('D5', 1.5, { vel: 0.8, accomp: [n('A3', 0.46, 1.9)] })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.82 })

  // Bar 9 (48..54): C -> leading tone B into Em
  .add('G5', 1.0, { vel: 0.86, harmony: 'C5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.52, 2.7, 0.028) })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D#5', 1.0, { vel: 0.82, accomp: [n('B2', 0.48, 2.0)] })
  .add('C#5', 1.0, { vel: 0.78 })
  .add('D#5', 1.0, { vel: 0.8 })

  // Bar 10 (54..60): Em home cadence
  .add('E5', 3.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.54, 3.1, 0.032) })
  .add('G5', 1.0, { vel: 0.8 })
  .add('A5', 1.0, { vel: 0.82 })
  .add('B5', 1.0, { vel: 0.84 })

  // Theme B (Bars 11-14, 60..84): Radiant soaring vineyard chorus
  .section('Theme B', 60)
  // Bar 11 (60..66): G
  .add('D6', 2.0, { vel: 0.9, accomp: rolledChord(['G2', 'D3', 'B3', 'G4'], 0.56, 2.9, 0.028) })
  .add('D6', 1.0, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.88, harmony: 'G5', emphasis: true, accomp: [n('D4', 0.48, 2.0)] })
  .add('B5', 1.0, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.84 })

  // Bar 12 (66..72): D
  .add('A5', 2.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.56, 2.8, 0.028) })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('D5', 1.5, { vel: 0.82, accomp: [n('A3', 0.46, 1.9)] })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.82 })

  // Bar 13 (72..78): C
  .add('G5', 2.0, { vel: 0.86, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.54, 2.8, 0.028) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('E5', 1.5, { vel: 0.8, accomp: [n('G3', 0.46, 1.9)] })
  .add('D#5', 0.5, { vel: 0.78 })
  .add('E5', 1.0, { vel: 0.82 })

  // Bar 14 (78..84): B7
  .add('F#5', 2.0, { vel: 0.86, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.54, 2.8, 0.028) })
  .add('D#5', 1.0, { vel: 0.82 })
  .add('B4', 3.0, { vel: 0.82, phraseEnd: true, accomp: [n('F#3', 0.48, 2.6)] })

  // Climax (Bars 15-18, 84..108): Golden afternoon climax resolving home to Em
  .section('Climax', 84)
  // Bar 15 (84..90): G
  .add('D6', 1.0, { vel: 0.92, harmony: 'G5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3', 'G4'], 0.58, 3.0, 0.026) })
  .add('D6', 1.0, { vel: 0.88 })
  .add('D6', 1.0, { vel: 0.9 })
  .add('C6', 1.0, { vel: 0.88, accomp: [n('D4', 0.5, 2.0)] })
  .add('B5', 1.0, { vel: 0.88 })
  .add('A5', 1.0, { vel: 0.86 })

  // Bar 16 (90..96): D
  .add('A5', 2.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.56, 2.9, 0.026) })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('D5', 1.0, { vel: 0.84, harmony: 'F#4', emphasis: true, accomp: [n('A3', 0.48, 2.0)] })
  .add('E5', 1.0, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.84 })

  // Bar 17 (96..102): C -> B leading tone
  .add('G5', 1.0, { vel: 0.88, harmony: 'C5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.56, 2.8, 0.026) })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.84 })
  .add('D#5', 1.0, { vel: 0.84, accomp: [n('B2', 0.5, 2.1)] })
  .add('C#5', 1.0, { vel: 0.8 })
  .add('D#5', 1.0, { vel: 0.82 })

  // Bar 18 (102..108): Em
  .add('E5', 3.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.56, 3.2, 0.032) })
  .add('G5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.82 })
  .add('B5', 1.0, { vel: 0.84 })

  // Coda (Bars 19-20, 108..120): Gentle manor fireplace closing cadence
  .section('Coda', 108)
  // Bar 19 (108..114): Am
  .add('A5', 1.0, { vel: 0.78, accomp: rolledChord(['A2', 'E3', 'C4'], 0.48, 2.7, 0.034) })
  .add('G5', 1.0, { vel: 0.76 })
  .add('F#5', 1.0, { vel: 0.76, accomp: [n('D3', 0.44, 1.9)] })
  .add('G5', 1.0, { vel: 0.76 })
  .add('F#5', 1.0, { vel: 0.74 })
  .add('D#5', 1.0, { vel: 0.72, accomp: [n('B2', 0.44, 1.9)] })

  // Bar 20 (114..120): Em downbeat chord (114) + high octave bell chime (117..119.5 + 0.5 = 120.0)
  .add('E5', 3.0, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'G3', 'B3', 'E4'], 0.5, 3.5, 0.038) })
  .add('E6', 2.5, { vel: 0.78, phraseEnd: true, accomp: [n('B4', 0.38, 2.8)], step: 3.0 })
  .build(120);

// ============================================================================
// 3. 蒲公英的国度 (A Day in Mondstadt / City of Wind) — 蒙德 · 风之城
// Key: F Major | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: Intro (0) | Theme A (16) | Theme A2 (32) | Bridge (48) | Climax (64) | Coda (80)
// ============================================================================
const DANDELION_PROMISE_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro (Bars 1-2, 0..16): Sunlit breeze over Mondstadt plaza
  .section('Intro', 0)
  // Bar 1 (0..8): F (0) -> C7 (4)
  .add('C5', 1.0, { vel: 0.76, accomp: rolledChord(['F2', 'C3', 'A3'], 0.48, 2.6, 0.03) })
  .add('F5', 1.0, { vel: 0.8 })
  .add('G5', 1.0, { vel: 0.82, accomp: [n('C4', 0.44, 1.9)] })
  .add('A5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.8, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.48, 2.7, 0.03) })
  .add('A5', 1.0, { vel: 0.8 })
  .add('F5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('A3', 0.44, 2.4)] })

  // Bar 2 (8..16): Bb (8) -> C (12) -> F (14)
  .add('D5', 1.0, { vel: 0.78, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.48, 2.6, 0.03) })
  .add('F5', 1.0, { vel: 0.8 })
  .add('G5', 1.0, { vel: 0.82, accomp: [n('D4', 0.44, 1.9)] })
  .add('A5', 0.5, { vel: 0.8 })
  .add('G5', 0.5, { vel: 0.78 })
  .add('E5', 1.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'E3'], 0.48, 2.5, 0.03) })
  .add('G5', 1.0, { vel: 0.8 })
  .add('F5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.5, 2.9, 0.032) })

  // Theme A (Bars 3-4, 16..32): Joyful pastoral Mondstadt daytime theme
  .section('Theme A', 16)
  // Bar 3 (16..24): F (16) -> Bb (20)
  .add('C5', 1.0, { vel: 0.8, accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.6, 0.028) })
  .add('F5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.86, accomp: [n('C4', 0.46, 1.8)] })
  .add('A5', 1.0, { vel: 0.88, harmony: 'F5', emphasis: true })
  .add('Bb5', 0.5, { vel: 0.84, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.5, 2.6, 0.028) })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.82 })
  .add('F5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('D4', 0.46, 2.4)] })

  // Bar 4 (24..32): Gm (24) -> C7 (26) -> Dm (28) -> C (30)
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.5, 2.5, 0.028) })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.8 })
  .add('F5', 1.0, { vel: 0.82, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.52, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.78 })
  .add('F5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3'], 0.5, 2.5, 0.028) })
  .add('G5', 1.0, { vel: 0.84 })
  .add('C5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.5, 2.8, 0.03) })

  // Theme A2 (Bars 5-6, 32..48): Soaring windmill melody
  .section('Theme A2', 32)
  // Bar 5 (32..40): F (32) -> Bb (36)
  .add('F5', 1.0, { vel: 0.84, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.54, 2.7, 0.028) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('C6', 1.0, { vel: 0.9, accomp: [n('A3', 0.48, 2.0)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('Bb5', 1.0, { vel: 0.88, harmony: 'D5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.52, 2.6, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('D4', 0.46, 2.4)] })

  // Bar 6 (40..48): Gm (40) -> C7 (42) -> C (44) -> F (46)
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.5, 2.5, 0.028) })
  .add('F5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.86, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.52, 2.5, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['C2', 'G2', 'E3'], 0.5, 2.5, 0.028) })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.54, 2.9, 0.032) })

  // Bridge (Bars 7-8, 48..64): Dandelion seeds lifted by Anemo winds
  .section('Bridge', 48)
  // Bar 7 (48..56): Bb (48) -> F (50) -> Gm (52) -> Dm (54)
  .add('Bb5', 1.0, { vel: 0.88, harmony: 'D5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.6, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F5', 1.0, { vel: 0.84, accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.5, 0.028) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.52, 2.5, 0.028) })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F3'], 0.5, 2.7, 0.03) })

  // Bar 8 (56..64): Gm7 (56) -> C7 (60)
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'Bb3', 'F4'], 0.54, 2.7, 0.028) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('Bb5', 1.0, { vel: 0.88, accomp: [n('D4', 0.48, 2.0)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.92, harmony: 'E5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.56, 2.8, 0.028) })
  .add('D6', 1.0, { vel: 0.9 })
  .add('C6', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('G3', 0.48, 2.5)] })

  // Climax (Bars 9-10, 64..80): Joyous soaring chorus over Cider Lake
  .section('Climax', 64)
  // Bar 9 (64..72): F (64) -> Dm7 (68) -> Bb (70)
  .add('C6', 1.0, { vel: 0.92, harmony: 'F5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'F4'], 0.58, 2.9, 0.026) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('C4', 0.5, 2.0)] })
  .add('G5', 1.0, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.9, harmony: 'D5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.56, 2.7, 0.026) })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.8, 0.03) })

  // Bar 10 (72..80): Gm (72) -> C7 (74) -> C (76) -> F (78)
  .add('F5', 1.0, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.54, 2.5, 0.028) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.56, 2.6, 0.028) })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['C2', 'G2', 'E3'], 0.52, 2.5, 0.028) })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.56, 2.9, 0.032) })

  // Coda (Bars 11-12, 80..96): Dandelion fluff drifting into golden sky
  .section('Coda', 80)
  // Bar 11 (80..88): Bb (80) -> Am (84)
  .add('A5', 1.0, { vel: 0.78, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.48, 2.6, 0.034) })
  .add('G5', 1.0, { vel: 0.76 })
  .add('F5', 1.0, { vel: 0.76, accomp: [n('D4', 0.44, 1.9)] })
  .add('D5', 1.0, { vel: 0.74 })
  .add('C5', 2.0, { vel: 0.74, accomp: rolledChord(['A2', 'E3', 'C4'], 0.46, 2.7, 0.034) })
  .add('D5', 1.0, { vel: 0.74 })
  .add('F5', 1.0, { vel: 0.76 })

  // Bar 12 (88..96): Gm (88) -> C (90) -> F final hold (92..95.5 + 0.5 tail = 96.0)
  .add('G5', 1.0, { vel: 0.76, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.46, 2.5, 0.034) })
  .add('A5', 1.0, { vel: 0.78 })
  .add('G5', 2.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'E3'], 0.46, 2.6, 0.034) })
  .add('F5', 3.5, {
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['F2', 'C3', 'A3', 'C4', 'F4'], 0.5, 3.6, 0.04),
    step: 4.0,
  })
  .build(96);

// ============================================================================
// 4. 绀田日和 (Konda Village) — 稻妻 · 绀田村
// Key: C Major / A Minor Pentatonic | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: Intro (0) | Theme A (16) | Theme A2 (32) | Bridge (48) | Climax (64) | Coda (80)
// ============================================================================
const KONDA_VILLAGE_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro (Bars 1-2, 0..16): Gentle shamisen-tinged twilight chords
  .section('Intro', 0)
  // Bar 1 (0..8): Am7 (0) -> Fmaj7 (4)
  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'C4', 'G4'], 0.48, 2.6, 0.032) })
  .add('G5', 1.0, { vel: 0.78 })
  .add('A5', 1.0, { vel: 0.8, accomp: [n('E3', 0.44, 1.9)] })
  .add('G5', 0.5, { vel: 0.76 })
  .add('E5', 0.5, { vel: 0.74 })
  .add('D5', 2.0, { vel: 0.76, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.48, 2.8, 0.034) })
  .add('C5', 1.0, { vel: 0.74 })
  .add('D5', 1.0, { vel: 0.76 })

  // Bar 2 (8..16): G (8) -> C (12)
  .add('E5', 1.0, { vel: 0.78, accomp: rolledChord(['G2', 'D3', 'B3'], 0.48, 2.6, 0.032) })
  .add('G5', 1.0, { vel: 0.8 })
  .add('A5', 1.0, { vel: 0.82, accomp: [n('D4', 0.44, 1.9)] })
  .add('G5', 1.0, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.5, 2.9, 0.034) })
  .add('D5', 1.0, { vel: 0.76 })
  .add('C5', 1.0, { vel: 0.76 })

  // Theme A (Bars 3-4, 16..32): Warm countryside sunset ballad
  .section('Theme A', 16)
  // Bar 3 (16..24): F (16) -> G (18) -> Em (20) -> Am (22)
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.5, 0.03) })
  .add('G5', 1.0, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.88, harmony: 'C5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.03) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'G3'], 0.5, 2.5, 0.03) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('C5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.8, 0.032) })

  // Bar 4 (24..32): Dm7 (24) -> G (28) -> C (30)
  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.52, 2.6, 0.03) })
  .add('E5', 0.5, { vel: 0.8 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('C4', 0.46, 1.9)] })
  .add('G5', 1.0, { vel: 0.84 })
  .add('C6', 1.0, { vel: 0.9, harmony: 'E5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.6, 0.03) })
  .add('A5', 1.0, { vel: 0.84 })
  .add('G5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.52, 2.9, 0.032) })

  // Theme A2 (Bars 5-6, 32..48): Poignant wistful leaps over rice paddies
  .section('Theme A2', 32)
  // Bar 5 (32..40): Fmaj7 (32) -> Em7 (34) -> Am (36)
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.54, 2.6, 0.028) })
  .add('C6', 1.0, { vel: 0.9 })
  .add('A5', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.52, 2.6, 0.03) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.7, 0.03) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('C4', 0.46, 2.5)] })

  // Bar 6 (40..48): Dm7 (40) -> G (42) -> G (44) -> C (46)
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.52, 2.5, 0.03) })
  .add('C5', 0.5, { vel: 0.78 })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.03) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.5, 0.03) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('C5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.54, 2.9, 0.032) })

  // Bridge (Bars 7-8, 48..64): Dusk lanterns lighting along the stone lane
  .section('Bridge', 48)
  // Bar 7 (48..56): Fmaj7 (48) -> G7 (50) -> Em7 (52)
  .add('A5', 1.0, { vel: 0.88, harmony: 'C5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.56, 2.6, 0.028) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.9, accomp: rolledChord(['G2', 'D3', 'B3', 'F4'], 0.56, 2.6, 0.028) })
  .add('D6', 1.0, { vel: 0.92 })
  .add('C6', 1.0, { vel: 0.9, harmony: 'E5', emphasis: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.54, 2.7, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('G5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('B3', 0.48, 2.5)] })

  // Bar 8 (56..64): Am (56) -> Dm7 (58) -> G (60)
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.5, 0.028) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.54, 2.5, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.54, 2.7, 0.028) })
  .add('D5', 1.0, { vel: 0.82 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('B3', 0.48, 2.5)] })

  // Climax (Bars 9-10, 64..80): Nostalgic twilight glow over Narukami hills
  .section('Climax', 64)
  // Bar 9 (64..72): Fmaj7 (64) -> G (66) -> Am7 (68)
  .add('C6', 1.0, { vel: 0.92, harmony: 'E5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.58, 2.7, 0.026) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.6, 0.028) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('E5', 1.0, { vel: 0.9, harmony: 'A4', emphasis: true, accomp: rolledChord(['A2', 'E3', 'C4', 'G4'], 0.58, 2.8, 0.026) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('C4', 0.48, 2.5)] })

  // Bar 10 (72..80): Dm7 (72) -> G (74) -> G (76) -> C (78)
  .add('D5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.54, 2.5, 0.028) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.5, 0.028) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.028) })
  .add('D5', 1.0, { vel: 0.8 })
  .add('C5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.56, 2.9, 0.032) })

  // Coda (Bars 11-12, 80..96): Fireflies settling over quiet eaves
  .section('Coda', 80)
  // Bar 11 (80..88): F (80) -> Em (84)
  .add('G5', 1.0, { vel: 0.78, accomp: rolledChord(['F2', 'C3', 'A3'], 0.48, 2.6, 0.034) })
  .add('E5', 1.0, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.74, accomp: [n('A3', 0.44, 1.9)] })
  .add('C5', 1.0, { vel: 0.74 })
  .add('E5', 2.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'G3'], 0.46, 2.7, 0.034) })
  .add('D5', 1.0, { vel: 0.74 })
  .add('C5', 1.0, { vel: 0.74 })

  // Bar 12 (88..96): Am (88) -> C final hold (92..95.5 + 0.5 tail = 96.0)
  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'C4'], 0.46, 2.6, 0.034) })
  .add('G5', 1.0, { vel: 0.78 })
  .add('A5', 2.0, { vel: 0.78, accomp: [n('E3', 0.44, 2.2)] })
  .add('C6', 3.5, {
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'E3', 'G3', 'C4'], 0.5, 3.6, 0.04),
    step: 4.0,
  })
  .build(96);

// ============================================================================
// 5. 皎月云间之梦 (Moon in One's Cup / Jueyun Karst) — 璃月 · 绝云间
// Key: D Major Pentatonic (D-E-F#-A-B) | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: Intro (0) | Theme A (16) | Theme A2 (32) | Bridge (48) | Climax (64) | Coda (80)
// ============================================================================
const MOON_IN_ONES_CUP_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro (Bars 1-2, 0..16): Shimmering guzheng-style pentatonic cloud ripples
  .section('Intro', 0)
  // Bar 1 (0..8): D (0) -> Bm7 (4)
  .add('F#5', 0.5, { vel: 0.76, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.5, 2.7, 0.026) })
  .add('A5', 0.5, { vel: 0.78 })
  .add('B5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.78, accomp: [n('E4', 0.44, 1.9)] })
  .add('F#5', 1.0, { vel: 0.76 })
  .add('E5', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.5, 2.8, 0.03) })
  .add('F#5', 1.0, { vel: 0.78 })
  .add('A5', 1.0, { vel: 0.8 })

  // Bar 2 (8..16): G (8) -> Asus2 (10) -> D (12)
  .add('D5', 0.5, { vel: 0.76, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.6, 0.028) })
  .add('E5', 0.5, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'B3'], 0.5, 2.6, 0.028) })
  .add('B5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.52, 2.9, 0.032) })
  .add('F#5', 1.0, { vel: 0.78 })
  .add('E5', 1.0, { vel: 0.76 })

  // Theme A (Bars 3-4, 16..32): Floating above Jueyun Karst stone spires
  .section('Theme A', 16)
  // Bar 3 (16..24): D (16) -> Bm7 (20)
  .add('A5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.7, 0.026) })
  .add('B5', 1.0, { vel: 0.86 })
  .add('D6', 1.0, { vel: 0.9, harmony: 'F#5', emphasis: true, accomp: [n('A3', 0.48, 2.1)] })
  .add('B5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.52, 2.7, 0.028) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('D5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('A3', 0.46, 2.4)] })

  // Bar 4 (24..32): G (24) -> A (28) -> D (30)
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.52, 2.7, 0.028) })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('B5', 1.0, { vel: 0.86, accomp: [n('D4', 0.46, 1.9)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('F#5', 1.0, { vel: 0.86, harmony: 'A4', emphasis: true, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.54, 2.6, 0.028) })
  .add('E5', 1.0, { vel: 0.8 })
  .add('F#5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.9, 0.032) })

  // Theme A2 (Bars 5-6, 32..48): Celestial water-mirror arpeggio sweep
  .section('Theme A2', 32)
  // Bar 5 (32..40): G (32) -> D (34) -> Bm7 (36)
  .add('D5', 0.5, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.54, 2.6, 0.026) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.56, 2.7, 0.026) })
  .add('D6', 1.0, { vel: 0.92, harmony: 'F#5', emphasis: true })
  .add('E6', 1.0, { vel: 0.9, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.54, 2.8, 0.028) })
  .add('D6', 0.5, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('F#3', 0.46, 2.5)] })

  // Bar 6 (40..48): Em7 (40) -> A (42) -> A (44) -> D (46)
  .add('B5', 1.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.52, 2.5, 0.028) })
  .add('A5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.54, 2.5, 0.028) })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.52, 2.5, 0.028) })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('D5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.9, 0.032) })

  // Bridge (Bars 7-8, 48..64): Mist parting across the adepti abode
  .section('Bridge', 48)
  // Bar 7 (48..56): Em7 (48) -> G (50) -> D (52)
  .add('E5', 1.0, { vel: 0.86, harmony: 'B4', emphasis: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.56, 2.6, 0.026) })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.56, 2.6, 0.026) })
  .add('D6', 1.0, { vel: 0.9 })
  .add('B5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.7, 0.028) })
  .add('A5', 1.0, { vel: 0.84 })
  .add('F#5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('A3', 0.48, 2.5)] })

  // Bar 8 (56..64): Bm7 (56) -> A (60)
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.54, 2.7, 0.026) })
  .add('B5', 0.5, { vel: 0.86 })
  .add('D6', 0.5, { vel: 0.88 })
  .add('E6', 1.0, { vel: 0.92, accomp: [n('A3', 0.5, 2.0)] })
  .add('D6', 1.0, { vel: 0.9 })
  .add('F#6', 1.0, { vel: 0.94, harmony: 'A5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'C#4', 'E4'], 0.58, 2.8, 0.026) })
  .add('E6', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.86 })
  .add('B5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('E3', 0.48, 2.6)] })

  // Climax (Bars 9-10, 64..80): Moon reflected in the cloud-sea chalice
  .section('Climax', 64)
  // Bar 9 (64..72): D (64) -> Bm7 (66) -> G (68)
  .add('D6', 1.0, { vel: 0.94, harmony: 'F#5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3', 'D4'], 0.6, 2.8, 0.024) })
  .add('E6', 0.5, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.88, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.56, 2.6, 0.026) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.92, harmony: 'D5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.58, 2.8, 0.024) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('B3', 0.48, 2.5)] })

  // Bar 10 (72..80): Em7 (72) -> A (74) -> Asus2 (76) -> D (78)
  .add('F#5', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.54, 2.5, 0.026) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('B5', 1.0, { vel: 0.88, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.5, 0.026) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'B3'], 0.54, 2.5, 0.026) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('D5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3', 'D4'], 0.56, 2.9, 0.03) })

  // Coda (Bars 11-12, 80..96): Ethereal high-mountain guzheng echoes
  .section('Coda', 80)
  // Bar 11 (80..88): G (80) -> Asus2 (84)
  .add('A5', 0.5, { vel: 0.78, accomp: rolledChord(['G2', 'D3', 'B3'], 0.48, 2.6, 0.032) })
  .add('B5', 0.5, { vel: 0.8 })
  .add('A5', 1.0, { vel: 0.76 })
  .add('F#5', 2.0, { vel: 0.76, accomp: [n('D4', 0.44, 2.2)] })
  .add('E5', 1.0, { vel: 0.74, accomp: rolledChord(['A2', 'E3', 'B3'], 0.46, 2.6, 0.032) })
  .add('F#5', 1.0, { vel: 0.76 })
  .add('A5', 2.0, { vel: 0.76, accomp: [n('E3', 0.44, 2.2)] })

  // Bar 12 (88..96): Bm7 (88) -> D final hold (92..95.5 + 0.5 tail = 96.0)
  .add('B5', 1.0, { vel: 0.76, accomp: rolledChord(['B2', 'F#3', 'A3'], 0.46, 2.6, 0.034) })
  .add('A5', 1.0, { vel: 0.74 })
  .add('F#5', 2.0, { vel: 0.76, accomp: [n('D4', 0.44, 2.2)] })
  .add('D6', 3.5, {
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3', 'D4'], 0.5, 3.6, 0.038),
    step: 4.0,
  })
  .build(96);

// ============================================================================
// 6. 鹤观的挽歌 (Ruu's Melody / Tsurumi Lament) — 稻妻 · 阿瑠之歌
// Key: E Minor | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: Intro (0) | Theme A (16) | Theme A2 (32) | Bridge (48) | Climax (64) | Coda (80)
// ============================================================================
const TSURUMI_LAMENT_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro (Bars 1-2, 0..16): Lonely starlit bell chime in the Tsurumi fog
  .section('Intro', 0)
  // Bar 1 (0..8): Em (0) -> Cmaj7 (4)
  .add('B5', 1.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.48, 2.7, 0.034) })
  .add('E5', 1.0, { vel: 0.74 })
  .add('F#5', 1.0, { vel: 0.76, accomp: [n('B3', 0.42, 1.9)] })
  .add('G5', 1.0, { vel: 0.78 })
  .add('F#5', 2.0, { vel: 0.76, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'B3'], 0.48, 2.8, 0.034) })
  .add('E5', 1.0, { vel: 0.74 })
  .add('D5', 1.0, { vel: 0.72 })

  // Bar 2 (8..16): Am7 (8) -> B7 (10) -> Em (12)
  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'C4'], 0.48, 2.6, 0.032) })
  .add('D5', 1.0, { vel: 0.74 })
  .add('B4', 1.0, { vel: 0.74, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.48, 2.6, 0.032) })
  .add('F#5', 1.0, { vel: 0.78 })
  .add('E5', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.5, 2.9, 0.034) })
  .add('D5', 1.0, { vel: 0.74 })
  .add('B4', 1.0, { vel: 0.74 })

  // Theme A (Bars 3-4, 16..32): Ruu's heartbreakingly pure song
  .section('Theme A', 16)
  // Bar 3 (16..24): Em (16) -> C (18) -> G (20)
  .add('B4', 1.0, { vel: 0.8, accomp: rolledChord(['E2', 'B2', 'G3'], 0.52, 2.6, 0.03) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F#5', 1.0, { vel: 0.86, accomp: rolledChord(['C2', 'G2', 'E3'], 0.52, 2.6, 0.03) })
  .add('G5', 1.0, { vel: 0.88, harmony: 'B4', emphasis: true })
  .add('F#5', 0.5, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.6, 0.03) })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.8 })
  .add('B4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('G3', 0.46, 2.4)] })

  // Bar 4 (24..32): Am7 (24) -> B7 (28)
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'C4', 'G4'], 0.52, 2.7, 0.03) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('E4', 0.46, 1.9)] })
  .add('G5', 1.0, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.9, harmony: 'F#5', emphasis: true, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.54, 2.7, 0.03) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F#5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('B3', 0.48, 2.5)] })

  // Theme A2 (Bars 5-6, 32..48): Song echoing across the sea of fog
  .section('Theme A2', 32)
  // Bar 5 (32..40): Em (32) -> C (34) -> Am7 (36)
  .add('B4', 1.0, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.54, 2.6, 0.03) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.88, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.54, 2.6, 0.03) })
  .add('B5', 1.0, { vel: 0.9, harmony: 'G5', emphasis: true })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'C4', 'G4'], 0.52, 2.7, 0.03) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('C4', 0.46, 2.4)] })

  // Bar 6 (40..48): F#m7b5 (40) -> B7 (42) -> B7 (44) -> Em (46)
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['F#2', 'C3', 'A3'], 0.52, 2.5, 0.03) })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D#5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.54, 2.5, 0.03) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('F#5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'D#4'], 0.52, 2.5, 0.03) })
  .add('D#5', 1.0, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.54, 2.9, 0.032) })

  // Bridge (Bars 7-8, 48..64): Emotional swell — Thunderbirds & starlight remembrance
  .section('Bridge', 48)
  // Bar 7 (48..56): Cmaj7 (48) -> D7 (50) -> G (52) -> Em7 (54)
  .add('B5', 1.0, { vel: 0.9, harmony: 'E5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'E3', 'B3'], 0.58, 2.7, 0.028) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('B5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.56, 2.6, 0.028) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('F#5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.56, 2.6, 0.028) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('B5', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.56, 2.8, 0.03) })

  // Bar 8 (56..64): Am7 (56) -> F#m7b5 (58) -> B7 (60)
  .add('E6', 1.0, { vel: 0.94, harmony: 'G5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'C4', 'G4'], 0.6, 2.8, 0.026) })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9, accomp: rolledChord(['F#2', 'C3', 'A3', 'E4'], 0.56, 2.6, 0.028) })
  .add('A5', 1.0, { vel: 0.88 })
  .add('G5', 0.5, { vel: 0.86, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.58, 2.7, 0.028) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F#5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('B3', 0.5, 2.5)] })

  // Climax (Bars 9-10, 64..80): Tearful farewell beneath the crimson moon
  .section('Climax', 64)
  // Bar 9 (64..72): Em7 (64) -> C (66) -> Am7 (68)
  .add('B5', 1.0, { vel: 0.94, harmony: 'E5', emphasis: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.6, 2.8, 0.026) })
  .add('E6', 1.0, { vel: 0.94 })
  .add('D6', 0.5, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.58, 2.6, 0.028) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9 })
  .add('A5', 1.0, { vel: 0.9, harmony: 'C5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'C4', 'G4'], 0.58, 2.8, 0.026) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('B3', 0.48, 2.5)] })

  // Bar 10 (72..80): B7 (72) -> B7 (76) -> Em (78)
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.56, 2.7, 0.028) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('D#5', 1.0, { vel: 0.82, accomp: [n('A3', 0.46, 1.9)] })
  .add('B4', 1.0, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['B2', 'F#3', 'D#4'], 0.54, 2.6, 0.028) })
  .add('D#5', 1.0, { vel: 0.82 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.56, 2.9, 0.032) })

  // Coda (Bars 11-12, 80..96): Fragile high bell-box memory of Ruu's humming
  .section('Coda', 80)
  // Bar 11 (80..88): Em (80) -> Cmaj7 (84)
  .add('B5', 1.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'G3'], 0.46, 2.6, 0.034) })
  .add('E6', 1.0, { vel: 0.78 })
  .add('F#6', 1.0, { vel: 0.8, accomp: [n('B3', 0.42, 2.0)] })
  .add('G6', 1.0, { vel: 0.82 })
  .add('F#6', 2.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'E3', 'B3'], 0.46, 2.7, 0.036) })
  .add('E6', 1.0, { vel: 0.76 })
  .add('D6', 1.0, { vel: 0.74 })

  // Bar 12 (88..96): Am (88) -> Em final hold (92..95.5 + 0.5 tail = 96.0)
  .add('E6', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'C4'], 0.46, 2.6, 0.034) })
  .add('G6', 1.0, { vel: 0.78 })
  .add('F#6', 2.0, { vel: 0.76, accomp: [n('B3', 0.42, 2.2)] })
  .add('E6', 3.5, {
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G3', 'B3', 'E4'], 0.48, 3.6, 0.04),
    step: 4.0,
  })
  .build(96);

// ============================================================================
// 7. 净善的遐想 (For Riddles, for Wonders / Nahida Theme) — 须弥 · 梦之树
// Key: D Minor / F Major | 3/4 Waltz (6.0 beats/bar) | 18 bars = 108.0 beats
// Sections: Intro (0) | Theme A (12) | Theme B (36) | Development (60) | Climax (72) | Coda (96)
// ============================================================================
const FOREST_OF_JNANA_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro (Bars 1-2, 0..12): Crystalline music-box waltz in D minor
  .section('Intro', 0)
  // Bar 1 (0..6): Dm music box
  .add('A5', 1.0, { vel: 0.76, accomp: rolledChord(['D3', 'A3', 'F4'], 0.44, 2.6, 0.032) })
  .add('F5', 1.0, { vel: 0.74 })
  .add('G5', 1.0, { vel: 0.76, accomp: [n('D4', 0.4, 1.8)] })
  .add('A5', 1.0, { vel: 0.8 })
  .add('D6', 1.0, { vel: 0.84 })
  .add('C6', 1.0, { vel: 0.8 })

  // Bar 2 (6..12): A7
  .add('Bb5', 0.5, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.46, 2.7, 0.032) })
  .add('A5', 0.5, { vel: 0.76 })
  .add('G5', 2.0, { vel: 0.78, phraseEnd: true, accomp: [n('E4', 0.42, 2.2)] })
  .add('A5', 1.0, { vel: 0.78 })
  .add('G5', 1.0, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.74 })

  // Theme A (Bars 3-6, 12..36): Tender fairytale waltz dedicated to Lesser Lord Kusanali
  .section('Theme A', 12)
  // Bar 3 (12..18): Dm
  .add('F5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F3', 'A3'], 0.52, 2.7, 0.028) })
  .add('G5', 0.5, { vel: 0.8 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('D6', 1.0, { vel: 0.88, accomp: [n('A3', 0.46, 1.9)] })
  .add('C6', 1.0, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.84 })
  .add('F5', 1.0, { vel: 0.82 })

  // Bar 4 (18..24): Bb
  .add('C6', 1.0, { vel: 0.88, harmony: 'F5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.7, 0.028) })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.82, accomp: [n('F3', 0.46, 1.9)] })
  .add('F5', 1.0, { vel: 0.82 })
  .add('A5', 2.0, { vel: 0.84 })

  // Bar 5 (24..30): Gm
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.52, 2.6, 0.028) })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.8 })
  .add('F5', 1.0, { vel: 0.82, accomp: [n('D4', 0.45, 1.9)] })
  .add('D5', 1.0, { vel: 0.8 })
  .add('F5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.82 })

  // Bar 6 (30..36): A7
  .add('E5', 2.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.52, 2.8, 0.028) })
  .add('F5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('A3', 0.46, 2.4)] })

  // Theme B (Bars 7-10, 36..60): Bittersweet F-major dream-tree waltz bloom
  .section('Theme B', 36)
  // Bar 7 (36..42): Fmaj7
  .add('C6', 1.0, { vel: 0.88, harmony: 'E5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.56, 2.8, 0.026) })
  .add('D6', 0.5, { vel: 0.86 })
  .add('C6', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('C4', 0.48, 1.9)] })
  .add('G5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.86 })

  // Bar 8 (42..48): C7
  .add('G5', 0.5, { vel: 0.82, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.54, 2.7, 0.026) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 1.0, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.88, accomp: [n('G3', 0.46, 1.9)] })
  .add('Bb5', 1.0, { vel: 0.86 })
  .add('G5', 2.0, { vel: 0.84 })

  // Bar 9 (48..54): Dm7
  .add('A5', 1.0, { vel: 0.88, harmony: 'F5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.54, 2.8, 0.026) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.82, accomp: [n('A3', 0.46, 1.9)] })
  .add('F5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.86 })

  // Bar 10 (54..60): A7
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.56, 2.8, 0.026) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.88, accomp: [n('E4', 0.48, 2.0)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true })

  // Development (Bars 11-12, 60..72): Swirling emerald fireflies & shimmering waltz runs
  .section('Development', 60)
  // Bar 11 (60..66): Gm7
  .add('G5', 0.5, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'Bb3', 'F4'], 0.56, 2.7, 0.024) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.9 })
  .add('D6', 1.0, { vel: 0.92, accomp: [n('D4', 0.48, 1.9)] })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88 })
  .add('G5', 1.0, { vel: 0.86 })

  // Bar 12 (66..72): A7
  .add('A5', 1.0, { vel: 0.9, harmony: 'C#5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.56, 2.8, 0.024) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: [n('E4', 0.48, 1.9)] })
  .add('F5', 1.0, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.88, phraseEnd: true })

  // Climax (Bars 13-16, 72..96): Luminous sweeping finale of wisdom and farewell
  .section('Climax', 72)
  // Bar 13 (72..78): Bbmaj7
  .add('D6', 1.0, { vel: 0.94, harmony: 'F5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'D4', 'A4'], 0.62, 3.0, 0.022) })
  .add('E6', 0.5, { vel: 0.92 })
  .add('F6', 0.5, { vel: 0.94 })
  .add('E6', 1.0, { vel: 0.92, accomp: [n('F4', 0.52, 2.0)] })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('A5', 2.0, { vel: 0.9 })

  // Bar 14 (78..84): C7
  .add('C6', 1.0, { vel: 0.92, harmony: 'E5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.6, 2.9, 0.024) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.86 })
  .add('Bb5', 1.0, { vel: 0.88, accomp: [n('G3', 0.5, 2.0)] })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.9 })

  // Bar 15 (84..90): Dm7
  .add('D6', 1.0, { vel: 0.94, harmony: 'F5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.58, 2.9, 0.024) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('A3', 0.5, 2.0)] })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('F5', 2.0, { vel: 0.86 })

  // Bar 16 (90..96): A7
  .add('E5', 1.0, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.56, 2.9, 0.026) })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.86, accomp: [n('C#4', 0.48, 2.0)] })
  .add('F5', 1.0, { vel: 0.84 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true })

  // Coda (Bars 17-18, 96..108): Gentle music-box whisper returning to dream
  .section('Coda', 96)
  // Bar 17 (96..102): Dm music box
  .add('D5', 1.0, { vel: 0.78, accomp: rolledChord(['D3', 'A3', 'F4'], 0.46, 2.7, 0.034) })
  .add('F5', 1.0, { vel: 0.76 })
  .add('A5', 1.0, { vel: 0.78, accomp: [n('D4', 0.42, 1.9)] })
  .add('G5', 1.0, { vel: 0.76 })
  .add('F5', 1.0, { vel: 0.74 })
  .add('E5', 1.0, { vel: 0.72 })

  // Bar 18 (102..108): Dm downbeat chord (102) + crystalline D6 chime (105..107.5 + 0.5 = 108.0)
  .add('D5', 3.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F3', 'A3', 'D4'], 0.5, 3.5, 0.038) })
  .add('D6', 2.5, { vel: 0.8, phraseEnd: true, accomp: [n('A4', 0.38, 2.8)], step: 3.0 })
  .build(108);

// ============================================================================
// 8. 白露与黑潮的诗篇 (Fontaine Court Waltz) — 枫丹 · 枫丹廷
// Key: G Minor / Bb Major | 3/4 Waltz (6.0 beats/bar) | 20 bars = 120.0 beats
// Sections: Intro (0) | Theme A (12) | Theme B (36) | Virtuoso (60) | Climax (84) | Coda (108)
// ============================================================================
const FONTAINE_WALTZ_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro (Bars 1-2, 0..12): Sparkling ornate court waltz curtain-raiser in G minor
  .section('Intro', 0)
  // Bar 1 (0..6): Gm
  .add('D5', 0.5, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.52, 2.5, 0.022) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84, accomp: [n('D4', 0.46, 1.7)] })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86 })
  .add('Bb5', 1.0, { vel: 0.88 })
  .add('C6', 1.0, { vel: 0.9 })

  // Bar 2 (6..12): D7
  .add('D6', 1.0, { vel: 0.9, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.54, 2.6, 0.024) })
  .add('C6', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('F#3', 0.46, 1.8)] })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F#5', 2.0, { vel: 0.88, phraseEnd: true })

  // Theme A (Bars 3-6, 12..36): Elegant French neoclassical court waltz
  .section('Theme A', 12)
  // Bar 3 (12..18): Gm
  .add('D6', 1.0, { vel: 0.9, harmony: 'G5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'Bb3', 'D4'], 0.56, 2.6, 0.022) })
  .add('C6', 0.5, { vel: 0.84 })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('D4', 0.46, 1.8)] })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 2.0, { vel: 0.88 })

  // Bar 4 (18..24): Cm7
  .add('C6', 1.0, { vel: 0.88, accomp: rolledChord(['C2', 'G2', 'Eb3', 'Bb3'], 0.54, 2.6, 0.022) })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.84, accomp: [n('Eb3', 0.46, 1.8)] })
  .add('Eb5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.88 })

  // Bar 5 (24..30): D7
  .add('A5', 1.0, { vel: 0.88, harmony: 'D5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.56, 2.7, 0.022) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('D5', 1.0, { vel: 0.84, accomp: [n('A3', 0.46, 1.8)] })
  .add('F#5', 1.0, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.88 })

  // Bar 6 (30..36): Gm
  .add('Bb5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'Bb3', 'D4'], 0.56, 2.8, 0.024) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 1.0, { vel: 0.84, accomp: [n('D3', 0.46, 1.8)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 2.0, { vel: 0.88, phraseEnd: true })

  // Theme B (Bars 7-10, 36..60): Radiant Bb Major Palais Mermonia promenade
  .section('Theme B', 36)
  // Bar 7 (36..42): Bb
  .add('F5', 0.5, { vel: 0.84, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.56, 2.6, 0.022) })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 1.0, { vel: 0.88, accomp: [n('F3', 0.46, 1.8)] })
  .add('Bb5', 1.0, { vel: 0.9, harmony: 'D5', emphasis: true })
  .add('D6', 2.0, { vel: 0.9 })

  // Bar 8 (42..48): F7
  .add('C6', 1.0, { vel: 0.88, accomp: rolledChord(['F2', 'C3', 'A3', 'Eb4'], 0.56, 2.6, 0.022) })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.84, accomp: [n('C4', 0.46, 1.8)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('F5', 2.0, { vel: 0.86 })

  // Bar 9 (48..54): Ebmaj7
  .add('D6', 1.0, { vel: 0.92, harmony: 'G5', emphasis: true, accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'D4'], 0.58, 2.7, 0.022) })
  .add('Eb6', 0.5, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 1.0, { vel: 0.88, accomp: [n('Bb3', 0.48, 1.8)] })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 2.0, { vel: 0.88 })

  // Bar 10 (54..60): F7 -> resolving to Bb
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['F2', 'C3', 'A3', 'Eb4'], 0.56, 2.7, 0.022) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('F5', 1.0, { vel: 0.86, accomp: [n('C4', 0.46, 1.8)] })
  .add('A5', 1.0, { vel: 0.88 })
  .add('Bb5', 2.0, { vel: 0.9, phraseEnd: true })

  // Virtuoso (Bars 11-14, 60..84): Brisk clockwork fountains & cascading baroque runs
  .section('Virtuoso', 60)
  // Bar 11 (60..66): Gm
  .add('D6', 0.5, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.56, 2.5, 0.02) })
  .add('C6', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84, accomp: [n('D4', 0.46, 1.7)] })
  .add('A5', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.9 })
  .add('D6', 1.0, { vel: 0.92 })
  .add('Bb5', 1.0, { vel: 0.88 })

  // Bar 12 (66..72): Cm7
  .add('Eb6', 0.5, { vel: 0.92, accomp: rolledChord(['C2', 'G2', 'Eb3', 'Bb3'], 0.58, 2.6, 0.02) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.86, accomp: [n('G3', 0.48, 1.7)] })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.92 })
  .add('C6', 1.0, { vel: 0.9 })
  .add('G5', 1.0, { vel: 0.88 })

  // Bar 13 (72..78): Am7b5
  .add('C6', 1.0, { vel: 0.92, harmony: 'Eb5', emphasis: true, accomp: rolledChord(['A2', 'Eb3', 'G3', 'C4'], 0.58, 2.6, 0.022) })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.86, accomp: [n('Eb3', 0.46, 1.7)] })
  .add('A5', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.9 })
  .add('A5', 2.0, { vel: 0.88 })

  // Bar 14 (78..84): D7
  .add('D6', 1.0, { vel: 0.92, harmony: 'F#5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.58, 2.7, 0.022) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('F#5', 1.0, { vel: 0.88, accomp: [n('A3', 0.48, 1.8)] })
  .add('A5', 1.0, { vel: 0.9 })
  .add('D6', 2.0, { vel: 0.92, phraseEnd: true })

  // Climax (Bars 15-18, 84..108): Theatrical Opera Epiclese double-chord climax
  .section('Climax', 84)
  // Bar 15 (84..90): Gm
  .add('G6', 1.0, { vel: 0.96, harmony: 'Bb5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'Bb3', 'G4'], 0.62, 2.9, 0.02) })
  .add('F6', 0.5, { vel: 0.92 })
  .add('Eb6', 0.5, { vel: 0.9 })
  .add('D6', 1.0, { vel: 0.92, accomp: [n('D4', 0.5, 1.9)] })
  .add('C6', 1.0, { vel: 0.9 })
  .add('D6', 2.0, { vel: 0.92 })

  // Bar 16 (90..96): Cm7
  .add('Eb6', 1.0, { vel: 0.94, harmony: 'G5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'Eb3', 'Bb3'], 0.6, 2.8, 0.022) })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 1.0, { vel: 0.9, accomp: [n('G3', 0.5, 1.9)] })
  .add('A5', 1.0, { vel: 0.88 })
  .add('G5', 2.0, { vel: 0.9 })

  // Bar 17 (96..102): Ebmaj7
  .add('Bb5', 1.0, { vel: 0.94, harmony: 'G5', emphasis: true, accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'D4'], 0.6, 2.9, 0.022) })
  .add('C6', 0.5, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('Eb6', 1.0, { vel: 0.92, accomp: [n('Bb3', 0.5, 1.9)] })
  .add('D6', 1.0, { vel: 0.9 })
  .add('C6', 2.0, { vel: 0.9 })

  // Bar 18 (102..108): D7
  .add('D6', 1.0, { vel: 0.94, harmony: 'F#5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.6, 2.9, 0.022) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('F#5', 1.0, { vel: 0.9, accomp: [n('A3', 0.5, 1.9)] })
  .add('A5', 1.0, { vel: 0.9 })
  .add('F#5', 2.0, { vel: 0.9, phraseEnd: true })

  // Coda (Bars 19-20, 108..120): Sparkling theatrical flourish and grand bow
  .section('Coda', 108)
  // Bar 19 (108..114): Gm
  .add('G5', 0.5, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'Bb3', 'D4'], 0.56, 2.7, 0.022) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('G6', 1.0, { vel: 0.94, accomp: [n('D4', 0.5, 1.9)] })
  .add('D6', 1.0, { vel: 0.92, harmony: 'Bb5', emphasis: true })
  .add('Bb5', 1.0, { vel: 0.88 })
  .add('D6', 1.0, { vel: 0.9 })

  // Bar 20 (114..120): Gm downbeat chord (114) + sparkling high G6 bow (117..119.5 + 0.5 = 120.0)
  .add('G5', 3.0, { vel: 0.94, accomp: rolledChord(['G2', 'D3', 'Bb3', 'D4', 'G4'], 0.6, 3.5, 0.03) })
  .add('G6', 2.5, { vel: 0.96, phraseEnd: true, accomp: [n('D5', 0.44, 2.8)], step: 3.0 })
  .build(120);

// ============================================================================
// Exported Individual Wave-2 Genshin Song Definitions (Levels 8..15)
// ============================================================================
export const QINGCE_NIGHT_SONG: SongDefinition = buildGenshinSong(
  {
    id: 'qingce-night',
    title: '轻策之夜',
    subtitle: '璃月 · 轻策庄',
    artist: '陈致逸 / HOYO-MiX',
    tag: '璃月 · 轻策',
    bpm: 72,
    baseBeatsPerSecond: 2.3,
    difficulty: 'easy',
    difficultyLabel: '竹林静夜',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#14B8A6',
      secondary: '#0F766E',
      accent: '#99F6E4',
    },
  },
  QINGCE_NIGHT_SCORE
);

export const DAWN_WINERY_SONG: SongDefinition = buildGenshinSong(
  {
    id: 'dawn-winery',
    title: '晨曦酒庄',
    subtitle: '蒙德 · 晨曦酒庄',
    artist: '陈致逸 / HOYO-MiX',
    tag: '蒙德 · 酒庄',
    bpm: 78,
    baseBeatsPerSecond: 2.5,
    difficulty: 'easy',
    difficultyLabel: '暖阳民谣',
    previewRange: { startBeat: 12, endBeat: 36 },
    themeColors: {
      primary: '#D97706',
      secondary: '#92400E',
      accent: '#FDE68A',
    },
  },
  DAWN_WINERY_SCORE
);

export const DANDELION_PROMISE_SONG: SongDefinition = buildGenshinSong(
  {
    id: 'dandelion-promise',
    title: '蒲公英的国度',
    subtitle: '蒙德 · 风之城',
    artist: '陈致逸 / HOYO-MiX',
    tag: '蒙德 · 主城',
    bpm: 82,
    baseBeatsPerSecond: 2.55,
    difficulty: 'easy',
    difficultyLabel: '清风牧歌',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#38BDF8',
      secondary: '#0EA5E9',
      accent: '#FEF08A',
    },
  },
  DANDELION_PROMISE_SCORE
);

export const KONDA_VILLAGE_SONG: SongDefinition = buildGenshinSong(
  {
    id: 'konda-village',
    title: '绀田日和',
    subtitle: '稻妻 · 绀田村',
    artist: '陈致逸 / HOYO-MiX',
    tag: '稻妻 · 绀田',
    bpm: 80,
    baseBeatsPerSecond: 2.6,
    difficulty: 'medium',
    difficultyLabel: '乡间暮色',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#C084FC',
      secondary: '#7E22CE',
      accent: '#FDBA74',
    },
  },
  KONDA_VILLAGE_SCORE
);

export const MOON_IN_ONES_CUP_SONG: SongDefinition = buildGenshinSong(
  {
    id: 'moon-in-ones-cup',
    title: '皎月云间之梦',
    subtitle: '璃月 · 绝云间',
    artist: '陈致逸 / HOYO-MiX',
    tag: '璃月 · 仙境',
    bpm: 82,
    baseBeatsPerSecond: 2.65,
    difficulty: 'medium',
    difficultyLabel: '云海仙音',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#F59E0B',
      secondary: '#0D9488',
      accent: '#FEF3C7',
    },
  },
  MOON_IN_ONES_CUP_SCORE
);

export const TSURUMI_LAMENT_SONG: SongDefinition = buildGenshinSong(
  {
    id: 'tsurumi-lament',
    title: '鹤观的挽歌',
    subtitle: '稻妻 · 阿瑠之歌',
    artist: '陈致逸 / HOYO-MiX',
    tag: '稻妻 · 鹤观',
    bpm: 76,
    baseBeatsPerSecond: 2.6,
    difficulty: 'medium',
    difficultyLabel: '雾海星吟',
    previewRange: { startBeat: 16, endBeat: 32 },
    themeColors: {
      primary: '#6366F1',
      secondary: '#312E81',
      accent: '#E0E7FF',
    },
  },
  TSURUMI_LAMENT_SCORE
);

export const FOREST_OF_JNANA_SONG: SongDefinition = buildGenshinSong(
  {
    id: 'forest-of-jnana',
    title: '净善的遐想',
    subtitle: '须弥 · 梦之树',
    artist: '陈致逸 / HOYO-MiX',
    tag: '须弥 · 净善',
    bpm: 86,
    baseBeatsPerSecond: 2.8,
    difficulty: 'hard',
    difficultyLabel: '童话梦境',
    previewRange: { startBeat: 12, endBeat: 36 },
    themeColors: {
      primary: '#10B981',
      secondary: '#047857',
      accent: '#D9F99D',
    },
  },
  FOREST_OF_JNANA_SCORE
);

export const FONTAINE_WALTZ_SONG: SongDefinition = buildGenshinSong(
  {
    id: 'fontaine-waltz',
    title: '白露与黑潮的诗篇',
    subtitle: '枫丹 · 枫丹廷',
    artist: 'HOYO-MiX',
    tag: '枫丹 · 华尔兹',
    bpm: 102,
    baseBeatsPerSecond: 3.05,
    difficulty: 'hard',
    difficultyLabel: '终极华章',
    previewRange: { startBeat: 12, endBeat: 36 },
    themeColors: {
      primary: '#1D4ED8',
      secondary: '#0369A1',
      accent: '#BAE6FD',
    },
  },
  FONTAINE_WALTZ_SCORE
);

export const GENSHIN_WAVE2_SONGS: SongDefinition[] = [
  QINGCE_NIGHT_SONG,
  DAWN_WINERY_SONG,
  DANDELION_PROMISE_SONG,
  KONDA_VILLAGE_SONG,
  MOON_IN_ONES_CUP_SONG,
  TSURUMI_LAMENT_SONG,
  FOREST_OF_JNANA_SONG,
  FONTAINE_WALTZ_SONG,
];
