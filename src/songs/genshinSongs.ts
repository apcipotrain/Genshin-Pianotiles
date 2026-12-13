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
  private readonly songId: string;
  private readonly beatsPerBar: number;

  constructor(songId: string, beatsPerBar: number) {
    this.songId = songId;
    this.beatsPerBar = beatsPerBar;
  }

  section(name: string, expectedBeat: number): this {
    this.assertBeat(expectedBeat, `section "${name}"`);
    if (expectedBeat % this.beatsPerBar !== 0) {
      throw new Error(
        `[${this.songId}] Section "${name}" beat ${expectedBeat} is not a multiple of ${this.beatsPerBar}`
      );
    }
    this.currentSection = name;
    return this;
  }

  bar(expectedBeat: number): this {
    this.assertBeat(expectedBeat, `bar @ ${expectedBeat}`);
    if (expectedBeat % this.beatsPerBar !== 0) {
      throw new Error(
        `[${this.songId}] Bar beat ${expectedBeat} is not a multiple of ${this.beatsPerBar}`
      );
    }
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

  build(expectedEndBeat: number): RawMusicEvent[] {
    this.assertBeat(expectedEndBeat, 'end of score');
    return this.events;
  }

  private assertBeat(expectedBeat: number, label: string): void {
    if (Math.abs(this.cursor - expectedBeat) > 1e-6) {
      throw new Error(
        `[${this.songId}] Beat alignment mismatch at ${label}: expected ${expectedBeat}, got ${this.cursor}`
      );
    }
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
// 1. 皎洁的笑颜 (Moonlike Smile) — 蒙德 · 龙脊雪山
// Key: E Minor / G Major | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: 0 | 16 | 32 | 48 | 64 | 80
// ============================================================================
const MOONLIKE_SMILE_SCORE: RawMusicEvent[] = new ScoreBuilder('moonlike-smile', 8)
  // Intro (0..16): Crystal falling snow bell-like motif (Em -> C -> G -> D/F#)
  .section('Intro', 0)
  // Bar 1 (0..8): Em (0) -> C (4)
  .add('B5', 1.0, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.5, 2.5, 0.03) })
  .add('A5', 1.0, { vel: 0.74 })
  .add('G5', 1.0, { vel: 0.76, accomp: [n('B3', 0.44, 1.8)] })
  .add('F#5', 1.0, { vel: 0.72 })
  .add('E5', 2.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.5, 2.5, 0.03) })
  .add('B4', 2.0, { vel: 0.76, phraseEnd: true, accomp: [n('G3', 0.44, 2.2)] })

  // Bar 2 (8..16): G (8) -> D/F# (12)
  .bar(8)
  .add('E5', 1.0, { vel: 0.78, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.03) })
  .add('F#5', 1.0, { vel: 0.74 })
  .add('G5', 1.0, { vel: 0.8, accomp: [n('D4', 0.46, 1.8)] })
  .add('B5', 1.0, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.78, accomp: rolledChord(['F#2', 'D3', 'A3'], 0.52, 2.5, 0.03) })
  .add('G5', 1.0, { vel: 0.74 })
  .add('F#5', 2.0, { vel: 0.78, phraseEnd: true, accomp: [n('A3', 0.46, 2.3)] })

  // Theme A (16..32): Tender Dragonspine winter melody
  .section('Theme A', 16)
  // Bar 3 (16..24): Em (16) -> C (20)
  .add('B4', 1.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'G3'], 0.52, 2.4, 0.028) })
  .add('E5', 1.0, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.8, accomp: [n('B3', 0.46, 1.8)] })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.74 })
  .add('E5', 1.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.52, 2.5, 0.028) })
  .add('D5', 1.0, { vel: 0.76 })
  .add('E5', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('G3', 0.46, 2.2)] })

  // Bar 4 (24..32): G (24) -> D/F# (28)
  .bar(24)
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.5, 0.028) })
  .add('A5', 1.0, { vel: 0.84 })
  .add('B5', 1.0, { vel: 0.86, accomp: [n('D4', 0.48, 1.9)] })
  .add('G5', 1.0, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.8, accomp: rolledChord(['F#2', 'D3', 'A3'], 0.54, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.76 })
  .add('D5', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('A3', 0.46, 2.4)] })

  // Theme A' (32..48): Shimmering snowflakes with gentle 16th turns
  .section("Theme A'", 32)
  // Bar 5 (32..40): Em (32) -> C (36)
  .add('B5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.56, 2.5, 0.026),
  })
  .add('A5', 1.0, { vel: 0.78 })
  .add('G5', 0.5, { vel: 0.78, accomp: [n('B3', 0.46, 1.7)] })
  .add('A5', 0.5, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.76 })
  .add('E5', 1.0, {
    harmony: 'G4',
    emphasis: true,
    vel: 0.84,
    accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.56, 2.5, 0.026),
  })
  .add('D5', 1.0, { vel: 0.76 })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('G3', 0.46, 2.3)] })

  // Bar 6 (40..48): G (40) -> D/F# (44)
  .bar(40)
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.5, 0.026) })
  .add('A5', 1.0, { vel: 0.84 })
  .add('B5', 1.0, { vel: 0.86, accomp: [n('D4', 0.48, 1.8)] })
  .add('A5', 0.5, { vel: 0.8 })
  .add('G5', 0.5, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.82, accomp: rolledChord(['F#2', 'D3', 'A3'], 0.56, 2.5, 0.026) })
  .add('G5', 1.0, { vel: 0.8 })
  .add('F#5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('A3', 0.48, 2.4)] })

  // Hearth Glow (48..64): Warm hearth glow in G Major with flowing arpeggios
  .section('Hearth Glow', 48)
  // Bar 7 (48..56): G (48) -> D (52)
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.5, 0.024),
  })
  .add('A5', 1.0, { vel: 0.82 })
  .add('B5', 1.0, { vel: 0.86, accomp: [n('D4', 0.48, 1.7)] })
  .add('D6', 1.0, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.58, 2.5, 0.024) })
  .add('B5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.82 })
  .add('F#5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('A3', 0.48, 2.3)] })

  // Bar 8 (56..64): Em7 (56) -> C (60) -> D (62)
  .bar(56)
  .add('E5', 1.0, {
    harmony: 'G4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.58, 2.5, 0.024),
  })
  .add('G5', 1.0, { vel: 0.82 })
  .add('B5', 0.5, { vel: 0.86, accomp: [n('B3', 0.48, 1.7)] })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.58, 2.4, 0.024),
  })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.58, 2.4, 0.024) })
  .add('F#5', 1.0, { vel: 0.82 })

  // Snowfall Peak (64..80): High crystalline snowfield peak
  .section('Snowfall Peak', 64)
  // Bar 9 (64..72): G (64) -> C (68)
  .add('B5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.6, 2.5, 0.024),
  })
  .add('C6', 0.5, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.84, accomp: [n('D4', 0.5, 1.7)] })
  .add('G5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.6, 2.5, 0.024),
  })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.84, accomp: [n('G3', 0.48, 1.7)] })
  .add('B5', 1.0, { vel: 0.88 })

  // Bar 10 (72..80): Am (72) -> D (76)
  .bar(72)
  .add('C6', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.6, 2.5, 0.024),
  })
  .add('B5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.82, accomp: [n('E3', 0.48, 1.7)] })
  .add('E5', 1.0, { vel: 0.8 })
  .add('F#5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.58, 2.5, 0.024),
  })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('F#5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('A3', 0.48, 2.4)] })

  // Outro (80..96): Delicate snow-bell reprise & warm snowdrift hold
  .section('Outro', 80)
  // Bar 11 (80..88): Em (80) -> C (84)
  .add('B5', 1.0, { vel: 0.78, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.5, 2.5, 0.032) })
  .add('A5', 1.0, { vel: 0.72 })
  .add('G5', 1.0, { vel: 0.74, accomp: [n('B3', 0.44, 1.8)] })
  .add('F#5', 1.0, { vel: 0.7 })
  .add('E5', 1.0, { vel: 0.74, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.5, 2.5, 0.032) })
  .add('D5', 1.0, { vel: 0.7 })
  .add('B4', 2.0, { vel: 0.72, phraseEnd: true, accomp: [n('G3', 0.42, 2.2)] })

  // Bar 12 (88..96): D (88) -> Em (92..95.5 + 0.5 tail = 96.0)
  .bar(88)
  .add('E5', 1.0, { vel: 0.74, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.48, 2.3, 0.032) })
  .add('F#5', 1.0, { vel: 0.76 })
  .add('G5', 1.0, { vel: 0.78, accomp: [n('A3', 0.44, 1.8)] })
  .add('F#5', 1.0, { vel: 0.74 })
  .add('E5', 3.5, {
    vel: 0.84,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['E2', 'B2', 'G3', 'B3'], 0.52, 3.6, 0.034),
      n('E4', 0.62, 3.5, 0.14),
      n('B4', 0.68, 3.5, 0.18),
    ],
  })
  .build(95.5);

// ============================================================================
// 2. 梦之咏叹 (Genshin Impact Main Theme) — 提瓦特 · 登录主旋律
// Key: D Major / B Minor | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: 0 | 16 | 32 | 48 | 64 | 80
// ============================================================================
const GENSHIN_MAIN_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder('genshin-main-theme', 8)
  // Intro (0..16): Floating title-screen cloud-sea theme (D5-C#5-A4-F#4-G4-A4)
  .section('Intro', 0)
  // Bar 1 (0..8): Bm7 (0) -> G (4)
  .add('D5', 1.5, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.52, 2.6, 0.032) })
  .add('C#5', 0.5, { vel: 0.74 })
  .add('A4', 1.0, { vel: 0.76, accomp: [n('F#3', 0.44, 1.8)] })
  .add('F#4', 1.0, { vel: 0.72 })
  .add('G4', 2.0, { vel: 0.76, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.6, 0.032) })
  .add('A4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('D3', 0.44, 2.3)] })

  // Bar 2 (8..16): D (8) -> A/C# (12)
  .bar(8)
  .add('B4', 1.0, { vel: 0.78, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.52, 2.5, 0.03) })
  .add('D5', 1.0, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82, accomp: [n('A3', 0.46, 1.8)] })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.76 })
  .add('D5', 2.0, { vel: 0.8, accomp: rolledChord(['C#2', 'A2', 'E3'], 0.52, 2.6, 0.03) })
  .add('C#5', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('E3', 0.46, 2.3)] })

  // Theme A (16..32): Gateway of Celestia — soaring lyrical expansion
  .section('Theme A', 16)
  // Bar 3 (16..24): Bm7 (16) -> G (20)
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'B3', 'D4'], 0.54, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.84, accomp: [n('A3', 0.46, 1.8)] })
  .add('G5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.6, 0.028) })
  .add('F#5', 1.0, { vel: 0.82, accomp: [n('D3', 0.46, 1.8)] })
  .add('E5', 1.0, { vel: 0.8 })

  // Bar 4 (24..32): D (24) -> A (28) -> D (30)
  .bar(24)
  .add('F#5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.5, 0.028) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: [n('D4', 0.48, 1.8)] })
  .add('A5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.54, 2.5, 0.028) })
  .add('D5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.6, 0.028) })

  // Theme A' (32..48): Shimmering celestial echo over rising broken triads
  .section("Theme A'", 32)
  // Bar 5 (32..40): Bm7 (32) -> G (36)
  .add('F#5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.56, 2.5, 0.026),
  })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D5', 0.5, { vel: 0.8, accomp: [n('F#3', 0.46, 1.7)] })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.5, 0.026),
  })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8, accomp: [n('D4', 0.48, 1.7)] })
  .add('D5', 1.0, { vel: 0.8 })

  // Bar 6 (40..48): D (40) -> A (44)
  .bar(40)
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.56, 2.4, 0.026) })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('F#3', 0.48, 1.7)] })
  .add('G5', 1.0, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.56, 2.4, 0.026) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('C#5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.5, 0.026) })

  // Starlit Bridge (48..64): Rising through Bm7 -> Em -> A7sus4 -> A
  .section('Starlit Bridge', 48)
  // Bar 7 (48..56): Bm7 (48) -> Em (52)
  .add('B4', 1.0, { vel: 0.78, accomp: rolledChord(['B2', 'F#3', 'D4'], 0.54, 2.4, 0.028) })
  .add('C#5', 1.0, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: [n('A3', 0.46, 1.7)] })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('E5', 1.0, {
    harmony: 'G4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.56, 2.5, 0.026),
  })
  .add('D5', 1.0, { vel: 0.8 })
  .add('C#5', 1.0, { vel: 0.8, accomp: [n('B3', 0.48, 1.7)] })
  .add('B4', 1.0, { vel: 0.78 })

  // Bar 8 (56..64): A7sus4 (56) -> A (60)
  .bar(56)
  .add('A4', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'A3', 'D4'], 0.56, 2.5, 0.026) })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.84, accomp: [n('E3', 0.48, 1.7)] })
  .add('G5', 1.0, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'C#4', 'E4'], 0.58, 2.6, 0.026) })
  .add('B5', 1.0, { vel: 0.88, accomp: [n('E3', 0.48, 1.7)] })
  .add('C#6', 1.0, { vel: 0.9 })

  // Cloud-Sea Reprise (64..80): Luminous octave climax
  .section('Cloud-Sea Reprise', 64)
  // Bar 9 (64..72): Bm7 (64) -> G (68)
  .add('D6', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.6, 2.6, 0.024),
  })
  .add('C#6', 1.0, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('F#4', 0.5, 1.7)] })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.6, 2.6, 0.024),
  })
  .add('A5', 1.0, { vel: 0.84 })
  .add('B5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('D4', 0.5, 2.3)] })

  // Bar 10 (72..80): D (72) -> A (76) -> D (78)
  .bar(72)
  .add('B5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.6, 2.6, 0.024),
  })
  .add('D6', 1.0, { vel: 0.9 })
  .add('E6', 0.5, { vel: 0.92, accomp: [n('F#4', 0.5, 1.7)] })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C#6', 1.0, { vel: 0.86 })
  .add('A5', 1.0, {
    harmony: 'C#5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.5, 0.024),
  })
  .add('G5', 1.0, { vel: 0.82 })
  .add('F#5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.56, 2.6, 0.026) })

  // Outro (80..96): Ethereal skyward cadence
  .section('Outro', 80)
  // Bar 11 (80..88): Bm7 (80) -> G (84)
  .add('D5', 1.5, { vel: 0.78, accomp: rolledChord(['B2', 'F#3', 'A3'], 0.5, 2.5, 0.032) })
  .add('C#5', 0.5, { vel: 0.72 })
  .add('A4', 1.0, { vel: 0.74, accomp: [n('F#3', 0.44, 1.8)] })
  .add('F#4', 1.0, { vel: 0.7 })
  .add('G4', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.5, 0.032) })
  .add('A4', 1.0, { vel: 0.76 })
  .add('B4', 2.0, { vel: 0.78, phraseEnd: true, accomp: [n('D3', 0.44, 2.2)] })

  // Bar 12 (88..96): A (88) -> D (92..95.5 + 0.5 tail = 96.0)
  .bar(88)
  .add('C#5', 1.0, { vel: 0.78, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.5, 2.4, 0.032) })
  .add('D5', 1.0, { vel: 0.78 })
  .add('E5', 1.0, { vel: 0.8, accomp: [n('E3', 0.46, 1.8)] })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('D5', 3.5, {
    vel: 0.86,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['D2', 'A2', 'F#3', 'A3', 'D4'], 0.54, 3.7, 0.034),
      n('F#4', 0.66, 3.6, 0.175),
      n('A4', 0.72, 3.6, 0.21),
    ],
  })
  .build(95.5);

// ============================================================================
// 3. 璃月 (Liyue) — 璃月 · 岩港山水
// Key: D Major Pentatonic (D-E-F#-A-B) | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: 0 | 16 | 32 | 48 | 64 | 80
// ============================================================================
const LIYUE_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder('liyue-theme', 8)
  // Intro (0..16): Guzheng-rolled ink-wash pentatonic opening
  .section('Intro', 0)
  // Bar 1 (0..8): D (0) -> Bm (4)
  .add('F#5', 1.5, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.54, 2.6, 0.03) })
  .add('E5', 0.5, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.8, accomp: [n('A3', 0.46, 1.8)] })
  .add('B4', 1.0, { vel: 0.76 })
  .add('A4', 2.0, { vel: 0.8, accomp: rolledChord(['B2', 'F#3', 'D4'], 0.54, 2.6, 0.03) })
  .add('B4', 2.0, { vel: 0.78, phraseEnd: true, accomp: [n('F#3', 0.46, 2.2)] })

  // Bar 2 (8..16): G (8) -> A (12)
  .bar(8)
  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'A3'], 0.54, 2.5, 0.03) })
  .add('E5', 1.0, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.84, accomp: [n('D4', 0.48, 1.8)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: rolledChord(['A2', 'E3', 'B3'], 0.54, 2.5, 0.03) })
  .add('A5', 0.5, { vel: 0.8 })
  .add('F#5', 0.5, { vel: 0.78 })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('E3', 0.48, 2.3)] })

  // Harbor Theme (16..32): Flowing Chinese pentatonic elegance
  .section('Harbor Theme', 16)
  // Bar 3 (16..24): D (16) -> Bm (20)
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.56, 2.5, 0.03) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.84, accomp: [n('A3', 0.48, 1.8)] })
  .add('A5', 0.5, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'B3', 'D4'], 0.56, 2.5, 0.03) })
  .add('B4', 0.5, { vel: 0.76 })
  .add('D5', 0.5, { vel: 0.78 })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('F#3', 0.48, 2.3)] })

  // Bar 4 (24..32): G (24) -> A (28) -> D (30)
  .bar(24)
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'A3'], 0.56, 2.5, 0.03) })
  .add('E5', 0.5, { vel: 0.78 })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('D4', 0.5, 1.8)] })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'B3'], 0.56, 2.5, 0.03) })
  .add('D5', 0.5, { vel: 0.78 })
  .add('B4', 0.5, { vel: 0.76 })
  .add('D5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.56, 2.6, 0.03) })

  // Mountain Mist (32..48): Guzheng cascades across mountain mist
  .section('Mountain Mist', 32)
  // Bar 5 (32..40): Bm (32) -> G (36)
  .add('A4', 0.5, { vel: 0.76, accomp: rolledChord(['B2', 'F#3', 'D4'], 0.56, 2.3, 0.028) })
  .add('B4', 0.5, { vel: 0.78 })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.86, accomp: [n('F#3', 0.48, 1.7)] })
  .add('A5', 1.0, { vel: 0.88 })
  .add('B5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['G2', 'D3', 'A3'], 0.58, 2.5, 0.026),
  })
  .add('A5', 1.0, { vel: 0.84 })
  .add('F#5', 0.5, { vel: 0.82, accomp: [n('D4', 0.48, 1.7)] })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82 })

  // Bar 6 (40..48): G (40) -> A (44)
  .bar(40)
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'A3'], 0.58, 2.4, 0.026) })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: [n('D4', 0.5, 1.8)] })
  .add('A5', 1.0, { vel: 0.84 })
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'B3'], 0.58, 2.5, 0.026) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('F#5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('E3', 0.5, 2.4)] })

  // Lantern Reflections (48..64): Lantern-lit river reflections in pentatonic grace
  .section('Lantern Reflections', 48)
  // Bar 7 (48..56): D (48) -> Bm (52)
  .add('A5', 1.0, {
    harmony: 'F#5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.58, 2.5, 0.028),
  })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8, accomp: [n('A3', 0.48, 1.7)] })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.58, 2.5, 0.028),
  })
  .add('A5', 1.0, { vel: 0.84 })
  .add('F#5', 1.0, { vel: 0.82, accomp: [n('F#3', 0.48, 1.7)] })
  .add('E5', 1.0, { vel: 0.82 })

  // Bar 8 (56..64): G (56) -> A (60)
  .bar(56)
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'A3'], 0.58, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.86, accomp: [n('D4', 0.5, 1.7)] })
  .add('A5', 1.0, { vel: 0.88 })
  .add('B5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['A2', 'E3', 'B3'], 0.58, 2.5, 0.028),
  })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('E3', 0.5, 2.4)] })

  // Jade Climax (64..80): Sweeping Liyue Harbor grandeur with octave doubles
  .section('Jade Climax', 64)
  // Bar 9 (64..72): D (64) -> Bm (68)
  .add('D6', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.62, 2.6, 0.024),
  })
  .add('B5', 1.0, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86, accomp: [n('F#4', 0.52, 1.7)] })
  .add('B5', 0.5, { vel: 0.88 })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('B5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.62, 2.6, 0.024),
  })
  .add('A5', 1.0, { vel: 0.86 })
  .add('F#5', 0.5, { vel: 0.84, accomp: [n('F#4', 0.5, 1.7)] })
  .add('E5', 0.5, { vel: 0.82 })
  .add('D5', 1.0, { vel: 0.84 })

  // Bar 10 (72..80): G (72) -> A (76)
  .bar(72)
  .add('A5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['G2', 'D3', 'A3'], 0.62, 2.6, 0.024),
  })
  .add('B5', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.92 })
  .add('E6', 1.0, { vel: 0.94, accomp: [n('D4', 0.54, 1.8)] })
  .add('D6', 0.5, { vel: 0.88 })
  .add('B5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'B3'], 0.6, 2.5, 0.024) })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('D5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['A2', 'E3', 'B3'], 0.58, 2.3, 0.024),
  })
  .add('F#5', 1.0, { vel: 0.86 })

  // Outro (80..96): Serene misty harbor resolution
  .section('Outro', 80)
  // Bar 11 (80..88): D (80) -> G (84)
  .add('F#5', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'E3'], 0.52, 2.5, 0.032) })
  .add('E5', 1.0, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.78, accomp: [n('A3', 0.46, 1.8)] })
  .add('B4', 1.0, { vel: 0.74 })
  .add('A4', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'A3'], 0.5, 2.5, 0.032) })
  .add('B4', 1.0, { vel: 0.76 })
  .add('D5', 2.0, { vel: 0.78, phraseEnd: true, accomp: [n('D3', 0.44, 2.2)] })

  // Bar 12 (88..96): A (88) -> D (92..95.5 + 0.5 tail = 96.0)
  .bar(88)
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'B3'], 0.5, 2.4, 0.032) })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.84, accomp: [n('E3', 0.46, 1.8)] })
  .add('F#5', 1.0, { vel: 0.8 })
  .add('D5', 3.5, {
    vel: 0.88,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['D2', 'A2', 'E3', 'F#3', 'A3'], 0.56, 3.7, 0.032),
      n('D4', 0.64, 3.6, 0.165),
      n('F#4', 0.68, 3.6, 0.2),
      n('A4', 0.74, 3.6, 0.235),
    ],
  })
  .build(95.5);

// ============================================================================
// 4. 稻妻 (Inazuma) — 稻妻 · 永恒群岛
// Key: A Minor Modal (Am - F - Dm - E7) | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: 0 | 16 | 32 | 48 | 64 | 80
// ============================================================================
const INAZUMA_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder('inazuma-theme', 8)
  // Intro (0..16): Poignant sakura-petal koto ripples
  .section('Intro', 0)
  // Bar 1 (0..8): Am (0) -> F (4)
  .add('E5', 1.5, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.6, 0.03) })
  .add('F5', 0.5, { vel: 0.78 })
  .add('E5', 1.0, { vel: 0.8, accomp: [n('E3', 0.46, 1.8)] })
  .add('B4', 1.0, { vel: 0.76 })
  .add('C5', 2.0, { vel: 0.8, accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.6, 0.03) })
  .add('A4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('C3', 0.44, 2.3)] })

  // Bar 2 (8..16): Dm (8) -> Esus4 (12) -> E (14)
  .bar(8)
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F3'], 0.54, 2.6, 0.03) })
  .add('G5', 1.0, { vel: 0.8 })
  .add('F5', 1.0, { vel: 0.82, accomp: [n('A3', 0.46, 1.8)] })
  .add('E5', 1.0, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['E2', 'B2', 'E3', 'A3'], 0.54, 2.5, 0.03) })
  .add('C5', 1.0, { vel: 0.78 })
  .add('B4', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.6, 0.03) })

  // Sakura Ballad (16..32): Yearning modal leaps (A-B-C-E-F)
  .section('Sakura Ballad', 16)
  // Bar 3 (16..24): Am (16) -> F (20)
  .add('A4', 1.0, { vel: 0.78, accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.5, 0.028) })
  .add('B4', 0.5, { vel: 0.76 })
  .add('C5', 0.5, { vel: 0.8 })
  .add('E5', 1.5, { vel: 0.84, accomp: [n('A3', 0.48, 1.8)] })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.5, 0.028) })
  .add('C5', 1.0, { vel: 0.78 })
  .add('A4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('C3', 0.46, 2.3)] })

  // Bar 4 (24..32): Dm (24) -> E7 (28)
  .bar(24)
  .add('C5', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'F3', 'A3'], 0.56, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F5', 1.0, { vel: 0.86, accomp: [n('A3', 0.48, 1.8)] })
  .add('A5', 0.5, { vel: 0.88 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G#3', 'D4'], 0.56, 2.6, 0.028) })
  .add('C5', 0.5, { vel: 0.78 })
  .add('B4', 0.5, { vel: 0.76 })
  .add('E5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('B2', 0.48, 2.4)] })

  // Thunderclouds (32..48): Koto arpeggios rising into thunderclouds
  .section('Thunderclouds', 32)
  // Bar 5 (32..40): Am (32) -> F (36)
  .add('A4', 0.5, { vel: 0.78, accomp: rolledChord(['A2', 'E3', 'C4'], 0.58, 2.3, 0.024) })
  .add('B4', 0.5, { vel: 0.8 })
  .add('C5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.84 })
  .add('F5', 1.0, { vel: 0.86, accomp: [n('E3', 0.48, 1.7)] })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.58, 2.5, 0.024),
  })
  .add('E5', 1.0, { vel: 0.84 })
  .add('C5', 1.0, { vel: 0.82, accomp: [n('C4', 0.48, 1.7)] })
  .add('B4', 1.0, { vel: 0.8 })

  // Bar 6 (40..48): Dm (40) -> E (44)
  .bar(40)
  .add('C5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3'], 0.58, 2.4, 0.024) })
  .add('E5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('A3', 0.48, 1.7)] })
  .add('F5', 1.0, { vel: 0.84 })
  .add('B5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.6, 2.5, 0.024),
  })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G#5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('B3', 0.5, 2.4)] })

  // Sakura Drift (48..64): Poignant weeping motif before the storm breaks
  .section('Sakura Drift', 48)
  // Bar 7 (48..56): Am (48) -> F (52)
  .add('E5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.58, 2.5, 0.026),
  })
  .add('F5', 1.0, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82, accomp: [n('E3', 0.48, 1.7)] })
  .add('C5', 0.5, { vel: 0.8 })
  .add('B4', 1.0, { vel: 0.8 })
  .add('C5', 1.0, {
    harmony: 'F4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.58, 2.5, 0.026),
  })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('C4', 0.48, 2.3)] })

  // Bar 8 (56..64): Dm (56) -> E (60)
  .bar(56)
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F3'], 0.58, 2.5, 0.026) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: [n('A3', 0.48, 1.7)] })
  .add('D5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G#3'], 0.58, 2.5, 0.026) })
  .add('C5', 1.0, { vel: 0.8 })
  .add('B4', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('G#3', 0.5, 2.4)] })

  // Storm Climax (64..80): Dramatic runs & double chords over Tenshukaku
  .section('Storm Climax', 64)
  // Bar 9 (64..72): Am (64) -> F (68)
  .add('A5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4'], 0.64, 2.6, 0.022),
  })
  .add('B5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.92 })
  .add('B5', 0.5, { vel: 0.88, accomp: [n('E4', 0.52, 1.6)] })
  .add('A5', 0.5, { vel: 0.86 })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.64, 2.6, 0.022),
  })
  .add('A5', 1.0, { vel: 0.88 })
  .add('G5', 0.5, { vel: 0.84, accomp: [n('C4', 0.52, 1.7)] })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84 })

  // Bar 10 (72..80): Dm (72) -> E7 (76)
  .bar(72)
  .add('D5', 1.0, {
    harmony: 'F4',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['D2', 'A2', 'F3', 'A3'], 0.62, 2.5, 0.022),
  })
  .add('E5', 0.5, { vel: 0.86 })
  .add('F5', 0.5, { vel: 0.88 })
  .add('A5', 1.0, { vel: 0.9, accomp: [n('A3', 0.52, 1.7)] })
  .add('C6', 1.0, { vel: 0.94 })
  .add('B5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'D4'], 0.64, 2.6, 0.022),
  })
  .add('A5', 0.5, { vel: 0.86 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82, accomp: [n('B3', 0.5, 1.7)] })
  .add('C5', 0.5, { vel: 0.8 })
  .add('B4', 1.0, { vel: 0.84 })

  // Outro (80..96): Wistful fading sakura cadence
  .section('Outro', 80)
  // Bar 11 (80..88): Am (80) -> F (84)
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.5, 0.032) })
  .add('F5', 1.0, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.78, accomp: [n('E3', 0.44, 1.8)] })
  .add('C5', 1.0, { vel: 0.74 })
  .add('C5', 1.0, { vel: 0.76, accomp: rolledChord(['F2', 'C3', 'A3'], 0.5, 2.5, 0.032) })
  .add('A4', 1.0, { vel: 0.74 })
  .add('C5', 2.0, { vel: 0.76, phraseEnd: true, accomp: [n('C3', 0.44, 2.2)] })

  // Bar 12 (88..96): E (88) -> Am (92..95.5 + 0.5 tail = 96.0)
  .bar(88)
  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'G#3'], 0.48, 2.4, 0.032) })
  .add('C5', 1.0, { vel: 0.74 })
  .add('B4', 1.0, { vel: 0.74, accomp: [n('G#3', 0.44, 1.8)] })
  .add('G#4', 1.0, { vel: 0.72 })
  .add('A4', 3.5, {
    vel: 0.84,
    phraseEnd: true,
    emphasis: true,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C4', 'E4'], 0.54, 3.7, 0.034),
  })
  .build(95.5);

// ============================================================================
// 5. 须弥 (Sumeru) — 须弥 · 智慧雨林
// Key: D Minor / Dorian (Dm - C - Bb - A7) | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: 0 | 16 | 32 | 48 | 64 | 80
// ============================================================================
const SUMERU_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder('sumeru-theme', 8)
  // Intro (0..16): Sparkling rainforest turns with harmonic-minor spice
  .section('Intro', 0)
  // Bar 1 (0..8): Dm (0) -> C (4)
  .add('D5', 0.5, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F3'], 0.56, 2.2, 0.022) })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('G#5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.9, accomp: [n('A3', 0.5, 1.7)] })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['C2', 'G2', 'E3'], 0.56, 2.2, 0.022) })
  .add('F5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('E5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('G3', 0.48, 2.2)] })

  // Bar 2 (8..16): Bb (8) -> A7 (12)
  .bar(8)
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['Bb1', 'F2', 'D3'], 0.56, 2.3, 0.022) })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.82, accomp: [n('D3', 0.48, 1.8)] })
  .add('F5', 1.0, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'C#4', 'G4'], 0.56, 2.5, 0.024) })
  .add('C#5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('E3', 0.48, 2.3)] })

  // Rainforest Dance (16..32): Grand Bazaar playful rhythmic lilt
  .section('Rainforest Dance', 16)
  // Bar 3 (16..24): Dm (16) -> C (20)
  .add('D5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F3', 'A3'], 0.58, 2.3, 0.022) })
  .add('F5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.88, accomp: [n('D4', 0.5, 1.7)] })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.58, 2.3, 0.022),
  })
  .add('F5', 1.0, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8, accomp: [n('G3', 0.48, 1.7)] })
  .add('D5', 0.5, { vel: 0.78 })
  .add('C5', 1.0, { vel: 0.82 })

  // Bar 4 (24..32): Bb (24) -> A7 (28) -> Dm (30)
  .bar(24)
  .add('Bb4', 1.0, { vel: 0.82, accomp: rolledChord(['Bb1', 'F2', 'D3', 'F3'], 0.58, 2.4, 0.022) })
  .add('D5', 0.5, { vel: 0.82 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('F3', 0.5, 1.7)] })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.4, 0.022) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F3', 'D4'], 0.58, 2.5, 0.024) })

  // Emerald Oasis (32..48): Lush rainforest reflection with expressive sustained holds
  .section('Emerald Oasis', 32)
  // Bar 5 (32..40): Dm7 (32) -> C (36)
  .add('F5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.58, 2.6, 0.026),
  })
  .add('G5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.88, accomp: [n('A3', 0.48, 2.2)] })
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.58, 2.6, 0.026) })
  .add('F5', 1.0, { vel: 0.82 })
  .add('E5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('G3', 0.48, 2.3)] })

  // Bar 6 (40..48): Bb (40) -> A7 (44)
  .bar(40)
  .add('G5', 1.0, {
    harmony: 'Bb4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'F3'], 0.58, 2.6, 0.026),
  })
  .add('F5', 1.0, { vel: 0.82 })
  .add('D5', 2.0, { vel: 0.84, accomp: [n('F3', 0.48, 2.2)] })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'C#4', 'G4'], 0.58, 2.6, 0.026) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.9, phraseEnd: true, accomp: [n('E3', 0.5, 2.4)] })

  // Desert Mirage (48..64): Dorian lift into sparkling 16th cascades
  .section('Desert Mirage', 48)
  // Bar 7 (48..56): Dm (48) -> C (52)
  .add('A5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['D2', 'A2', 'F3'], 0.6, 2.4, 0.02),
  })
  .add('B5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.84, accomp: [n('A3', 0.52, 1.6)] })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('D5', 0.5, { vel: 0.8 })
  .add('C5', 0.5, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'E3'], 0.6, 2.3, 0.02) })
  .add('D5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.88 })
  .add('C6', 1.0, { vel: 0.92, accomp: [n('G3', 0.52, 1.7)] })
  .add('B5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84 })

  // Bar 8 (56..64): Bb (56) -> A7 (60)
  .bar(56)
  .add('Bb5', 0.5, { vel: 0.9, accomp: rolledChord(['Bb1', 'F2', 'D3'], 0.6, 2.3, 0.02) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.86, accomp: [n('D4', 0.52, 1.6)] })
  .add('A5', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.9 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G#5', 0.5, { vel: 0.88, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.6, 2.4, 0.02) })
  .add('A5', 0.5, { vel: 0.9 })
  .add('B5', 0.5, { vel: 0.9 })
  .add('C#6', 0.5, { vel: 0.92 })
  .add('A5', 2.0, { vel: 0.9, phraseEnd: true, accomp: [n('E3', 0.54, 2.4)] })

  // Akademiya Climax (64..80): Grand Finale
  .section('Akademiya Climax', 64)
  // Bar 9 (64..72): Dm (64) -> C (68)
  .add('D6', 1.0, {
    harmony: 'F5',
    emphasis: true,
    vel: 0.95,
    accomp: rolledChord(['D2', 'A2', 'F3', 'A3'], 0.64, 2.5, 0.02),
  })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88, accomp: [n('A3', 0.54, 1.6)] })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 1.0, { vel: 0.84 })
  .add('C6', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.64, 2.5, 0.02),
  })
  .add('B5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.86, accomp: [n('G3', 0.52, 1.6)] })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.84 })

  // Bar 10 (72..80): Bb (72) -> A7 (76)
  .bar(72)
  .add('Bb5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'F3'], 0.64, 2.5, 0.02),
  })
  .add('A5', 0.5, { vel: 0.88 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('F5', 1.0, { vel: 0.86, accomp: [n('F3', 0.52, 1.7)] })
  .add('G5', 1.0, { vel: 0.88 })
  .add('A5', 1.0, {
    harmony: 'C#5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.64, 2.5, 0.02),
  })
  .add('G5', 0.5, { vel: 0.86 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.82, accomp: [n('E3', 0.5, 1.7)] })
  .add('C#5', 1.0, { vel: 0.8 })

  // Outro (80..96): Nimble rainforest flourish into emerald hold
  .section('Outro', 80)
  // Bar 11 (80..88): Dm (80) -> Bb (84)
  .add('D5', 0.5, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3'], 0.56, 2.4, 0.024) })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('G#5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('A3', 0.48, 1.8)] })
  .add('F5', 1.0, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['Bb1', 'F2', 'D3'], 0.52, 2.4, 0.026) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('F5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('F3', 0.46, 2.2)] })

  // Bar 12 (88..96): A7 (88) -> Dm (92..95.5 + 0.5 tail = 96.0)
  .bar(88)
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.52, 2.3, 0.026) })
  .add('F5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.84, accomp: [n('E3', 0.46, 1.8)] })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D5', 3.5, {
    vel: 0.9,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['D2', 'A2', 'F3', 'A3', 'D4'], 0.56, 3.6, 0.03),
      n('F4', 0.68, 3.5, 0.16),
      n('A4', 0.74, 3.5, 0.195),
    ],
  })
  .build(95.5);

// ============================================================================
// 6. 轻涟 (La vaguelette) — 枫丹 · 欧庇克歌剧院
// Key: C Minor / Eb Major | 3/4 Waltz (6.0 beats/bar) | 16 bars = 96.0 beats
// Sections: 0 | 12 | 24 | 48 | 72 | 84
// ============================================================================
const LA_VAGUELETTE_SCORE: RawMusicEvent[] = new ScoreBuilder('la-vaguelette', 6)
  // Intro (0..12): Bittersweet French waltz piano motif (3/4 sway)
  .section('Intro', 0)
  // Bar 1 (0..6): Cm
  .add('G5', 1.5, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.54, 2.6, 0.028) })
  .add('Ab5', 0.5, { vel: 0.8 })
  .add('G5', 2.0, { vel: 0.82, accomp: [n('Eb3', 0.46, 1.8)] })
  .add('F5', 2.0, { vel: 0.78, accomp: [n('G3', 0.46, 1.8)] })

  // Bar 2 (6..12): Ab
  .bar(6)
  .add('Eb5', 2.0, { vel: 0.8, accomp: rolledChord(['Ab1', 'Eb2', 'C3', 'Eb3'], 0.54, 2.6, 0.028) })
  .add('D5', 2.0, { vel: 0.78, accomp: [n('Eb3', 0.46, 1.8)] })
  .add('C5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('C3', 0.46, 2.2)] })

  // Aria Verse (12..24): Furina's graceful French romantic lyricism
  .section('Aria Verse', 12)
  // Bar 3 (12..18): Eb
  .add('Eb5', 1.0, { vel: 0.8, accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.54, 2.5, 0.028) })
  .add('F5', 1.0, { vel: 0.82 })
  .add('G5', 2.0, { vel: 0.86, accomp: [n('Bb3', 0.48, 1.8)] })
  .add('C6', 1.5, { vel: 0.9, accomp: [n('G3', 0.48, 1.8)] })
  .add('Bb5', 0.5, { vel: 0.84 })

  // Bar 4 (18..24): Ab
  .bar(18)
  .add('Ab5', 2.0, { vel: 0.84, accomp: rolledChord(['Ab1', 'Eb2', 'C3', 'Eb3'], 0.56, 2.6, 0.026) })
  .add('G5', 2.0, { vel: 0.86, accomp: [n('Eb3', 0.48, 1.8)] })
  .add('F5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('C3', 0.48, 2.3)] })

  // Fontaine Waltz (24..48): Yearning soprano rise over flowing 3/4 chords
  .section('Fontaine Waltz', 24)
  // Bar 5 (24..30): Cm
  .add('G5', 1.0, {
    harmony: 'Eb5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.58, 2.5, 0.026),
  })
  .add('F5', 0.5, { vel: 0.8 })
  .add('Eb5', 0.5, { vel: 0.78 })
  .add('D5', 2.0, { vel: 0.8, accomp: [n('G3', 0.48, 1.8)] })
  .add('Eb5', 2.0, { vel: 0.82, accomp: [n('Eb3', 0.48, 1.8)] })

  // Bar 6 (30..36): Fm
  .bar(30)
  .add('F5', 1.0, {
    harmony: 'Ab4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'Ab3'], 0.58, 2.5, 0.026),
  })
  .add('G5', 1.0, { vel: 0.84 })
  .add('Ab5', 2.0, { vel: 0.88, accomp: [n('C4', 0.48, 1.8)] })
  .add('G5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('Ab3', 0.48, 2.3)] })

  // Bar 7 (36..42): Eb
  .bar(36)
  .add('Eb5', 1.0, { vel: 0.82, accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.58, 2.5, 0.026) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('Ab5', 0.5, { vel: 0.86 })
  .add('Bb5', 2.0, { vel: 0.88, accomp: [n('G3', 0.5, 1.8)] })
  .add('G5', 1.0, { vel: 0.84, accomp: [n('Bb3', 0.48, 1.7)] })
  .add('F5', 1.0, { vel: 0.82 })

  // Bar 8 (42..48): G7
  .bar(42)
  .add('F5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.5, 0.026),
  })
  .add('Eb5', 1.0, { vel: 0.82 })
  .add('D5', 2.0, { vel: 0.84, accomp: [n('B3', 0.5, 1.8)] })
  .add('G5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('D3', 0.5, 2.4)] })

  // Opera Climax (48..72): Opera Epiclese — dramatic doubles & sweeping arpeggios
  .section('Opera Climax', 48)
  // Bar 9 (48..54): Cm
  .add('C6', 1.0, {
    harmony: 'Eb5',
    emphasis: true,
    vel: 0.95,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.64, 2.6, 0.02),
  })
  .add('D6', 0.5, { vel: 0.92 })
  .add('Eb6', 0.5, { vel: 0.96 })
  .add('D6', 0.5, { vel: 0.9, accomp: [n('G4', 0.54, 1.7)] })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 1.0, { vel: 0.86 })
  .add('Ab5', 1.0, { vel: 0.86, accomp: [n('Eb4', 0.52, 1.7)] })
  .add('G5', 1.0, { vel: 0.86 })

  // Bar 10 (54..60): Ab
  .bar(54)
  .add('Ab5', 1.0, {
    harmony: 'Eb5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['Ab1', 'Eb2', 'C3', 'Eb3'], 0.64, 2.6, 0.02),
  })
  .add('Bb5', 1.0, { vel: 0.9 })
  .add('C6', 2.0, { vel: 0.92, accomp: [n('Eb4', 0.54, 1.8)] })
  .add('Bb5', 1.0, { vel: 0.88, accomp: [n('C4', 0.52, 1.7)] })
  .add('Ab5', 1.0, { vel: 0.86 })

  // Bar 11 (60..66): Eb
  .bar(60)
  .add('Eb6', 1.0, {
    harmony: 'G5',
    emphasis: true,
    vel: 0.96,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.64, 2.6, 0.02),
  })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 1.0, { vel: 0.88, accomp: [n('Bb3', 0.52, 1.7)] })
  .add('Ab5', 1.0, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.86, accomp: [n('G3', 0.52, 1.7)] })
  .add('F5', 1.0, { vel: 0.84 })

  // Bar 12 (66..72): Fm
  .bar(66)
  .add('Ab5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['F2', 'C3', 'F3', 'Ab3'], 0.64, 2.6, 0.02),
  })
  .add('G5', 0.5, { vel: 0.88 })
  .add('F5', 0.5, { vel: 0.86 })
  .add('Eb5', 1.0, { vel: 0.84, accomp: [n('C4', 0.52, 1.7)] })
  .add('D5', 1.0, { vel: 0.82 })
  .add('G5', 2.0, { vel: 0.9, phraseEnd: true, accomp: [n('Ab3', 0.52, 2.4)] })

  // Stage Swell (72..84): Swirling theatrical wave ascent & dominant suspension
  .section('Stage Swell', 72)
  // Bar 13 (72..78): Ab
  .add('C5', 0.5, { vel: 0.8, accomp: rolledChord(['Ab1', 'Eb2', 'C3', 'Eb3'], 0.58, 2.5, 0.022) })
  .add('D5', 0.5, { vel: 0.82 })
  .add('Eb5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.88, accomp: [n('Eb4', 0.5, 1.7)] })
  .add('Ab5', 1.0, { vel: 0.9 })
  .add('Bb5', 1.0, { vel: 0.9, accomp: [n('C4', 0.5, 1.7)] })
  .add('C6', 1.0, { vel: 0.92 })

  // Bar 14 (78..84): G7
  .bar(78)
  .add('D6', 1.0, {
    harmony: 'F5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['G2', 'D3', 'B3', 'F4'], 0.62, 2.6, 0.022),
  })
  .add('B5', 1.0, { vel: 0.88 })
  .add('G5', 2.0, { vel: 0.88, accomp: [n('D4', 0.52, 1.8)] })
  .add('F5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('B3', 0.5, 2.4)] })

  // Outro (84..96): Glistening quiet water-ripple ending
  .section('Outro', 84)
  // Bar 15 (84..90): Cm
  .add('G5', 1.0, { vel: 0.8, accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.52, 2.6, 0.032) })
  .add('Ab5', 0.5, { vel: 0.76 })
  .add('G5', 0.5, { vel: 0.76 })
  .add('F5', 1.0, { vel: 0.76, accomp: [n('Eb3', 0.46, 1.8)] })
  .add('Eb5', 1.0, { vel: 0.78 })
  .add('D5', 1.0, { vel: 0.76, accomp: [n('G3', 0.46, 1.8)] })
  .add('Eb5', 0.5, { vel: 0.76 })
  .add('D5', 0.5, { vel: 0.74 })

  // Bar 16 (90..96): Cm tonic resolution (90..92 + 92..95.5 + 0.5 tail = 96.0)
  .bar(90)
  .add('C5', 2.0, {
    vel: 0.86,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['C2', 'G2', 'Eb3', 'G3', 'C4'], 0.54, 3.6, 0.034),
      n('Eb4', 0.66, 3.5, 0.175),
      n('G4', 0.72, 3.5, 0.21),
    ],
  })
  .add('C6', 3.5, {
    vel: 0.8,
    phraseEnd: true,
    accomp: [n('G3', 0.42, 3.0)],
  })
  .build(95.5);

// ============================================================================
// 7. 纳塔 (Natlan) — 纳塔 · 炽火之原
// Key: G Major / E Minor Anthem (Em - C - G - D) | 4/4 (8.0 beats/bar) | 12 bars = 96.0 beats
// Sections: 0 | 16 | 32 | 48 | 64 | 80
// ============================================================================
const NATLAN_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder('natlan-theme', 8)
  // Intro (0..16): Spirited highland anthem hook
  .section('Intro', 0)
  // Bar 1 (0..8): Em (0) -> C (2) -> G (4)
  .add('B4', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3'], 0.56, 2.2, 0.022) })
  .add('D5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.88 })
  .add('G5', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'E3'], 0.56, 2.2, 0.022) })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('D5', 2.0, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.5, 0.024) })
  .add('B4', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('D3', 0.48, 2.2)] })

  // Bar 2 (8..16): Em (8) -> C (10) -> D (12)
  .bar(8)
  .add('E5', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3'], 0.56, 2.2, 0.022) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'E3'], 0.58, 2.3, 0.022) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 2.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.58, 2.5, 0.024) })
  .add('A5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('A3', 0.5, 2.3)] })

  // Highland Pulse (16..32): Vibrant syncopated highland pulse
  .section('Highland Pulse', 16)
  // Bar 3 (16..24): Em (16) -> C (20)
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.58, 2.3, 0.022),
  })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('E5', 0.5, { vel: 0.84, accomp: [n('B3', 0.5, 1.7)] })
  .add('D5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.58, 2.3, 0.022),
  })
  .add('A5', 1.0, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9, accomp: [n('G3', 0.5, 1.7)] })
  .add('A5', 1.0, { vel: 0.86 })

  // Bar 4 (24..32): G (24) -> D (28)
  .bar(24)
  .add('G5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.4, 0.022) })
  .add('B5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84, accomp: [n('D4', 0.5, 1.7)] })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F#5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.58, 2.4, 0.022) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('D5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('A3', 0.5, 2.3)] })

  // Tribal Chorus (32..48): Call & Response groove in G Major
  .section('Tribal Chorus', 32)
  // Bar 5 (32..40): Em (32) -> C (36) -> G (38)
  .add('B4', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3'], 0.58, 2.3, 0.022) })
  .add('D5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.86 })
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.56, 2.2, 0.022),
  })
  .add('A5', 1.0, { vel: 0.88 })
  .add('B5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.6, 2.4, 0.022),
  })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'B3'], 0.6, 2.6, 0.024) })

  // Bar 6 (40..48): D (40) -> C (44) -> D (46)
  .bar(40)
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.6, 2.4, 0.022) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.86, accomp: [n('A3', 0.5, 1.7)] })
  .add('D5', 1.0, { vel: 0.84 })
  .add('E5', 1.0, {
    harmony: 'G4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.6, 2.4, 0.022),
  })
  .add('F#5', 1.0, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.6, 2.6, 0.024) })

  // Blazing Ascent (48..64): Driving drum-like piano energy into the chorus
  .section('Blazing Ascent', 48)
  // Bar 7 (48..56): Em (48) -> C (52)
  .add('E5', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3'], 0.6, 2.2, 0.02) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('B5', 0.5, { vel: 0.9, accomp: [n('B3', 0.52, 1.7)] })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.84 })
  .add('C6', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.62, 2.4, 0.02),
  })
  .add('B5', 1.0, { vel: 0.88 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('G3', 0.52, 1.7)] })
  .add('G5', 1.0, { vel: 0.84 })

  // Bar 8 (56..64): G (56) -> D (60)
  .bar(56)
  .add('B5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.62, 2.4, 0.02),
  })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('D4', 0.52, 1.7)] })
  .add('B5', 1.0, { vel: 0.9 })
  .add('A5', 2.0, { vel: 0.9, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.62, 2.5, 0.022) })
  .add('F#5', 1.0, { vel: 0.86, accomp: [n('A3', 0.52, 1.7)] })
  .add('A5', 1.0, { vel: 0.88 })

  // Sacred Flame (64..80): Joyful soaring chorus & celebratory doubles
  .section('Sacred Flame', 64)
  // Bar 9 (64..72): G (64) -> D (68)
  .add('G5', 0.5, { vel: 0.9, accomp: rolledChord(['G2', 'D3', 'B3'], 0.64, 2.4, 0.02) })
  .add('A5', 0.5, { vel: 0.9 })
  .add('B5', 1.0, { vel: 0.92 })
  .add('D6', 1.0, {
    harmony: 'G5',
    emphasis: true,
    vel: 0.96,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.64, 2.5, 0.02),
  })
  .add('B5', 1.0, { vel: 0.9 })
  .add('A5', 1.0, {
    harmony: 'F#5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.64, 2.4, 0.02),
  })
  .add('G5', 0.5, { vel: 0.88 })
  .add('F#5', 0.5, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.9, phraseEnd: true, accomp: [n('A3', 0.52, 2.3)] })

  // Bar 10 (72..80): Em (72) -> C (76) -> G (78)
  .bar(72)
  .add('B5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.64, 2.5, 0.02),
  })
  .add('G5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.9 })
  .add('B5', 1.0, { vel: 0.92, accomp: [n('B3', 0.54, 1.7)] })
  .add('D6', 1.0, { vel: 0.96 })
  .add('C6', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.64, 2.5, 0.02),
  })
  .add('A5', 1.0, { vel: 0.88 })
  .add('G5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.62, 2.4, 0.02),
  })
  .add('F#5', 1.0, { vel: 0.86 })

  // Outro (80..96): Glowing campfire-warm cadence
  .section('Outro', 80)
  // Bar 11 (80..88): Em (80) -> C (84)
  .add('B4', 0.5, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'G3'], 0.54, 2.4, 0.028) })
  .add('D5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.86, accomp: [n('B3', 0.48, 1.8)] })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['C2', 'G2', 'E3'], 0.54, 2.4, 0.028) })
  .add('G5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('G3', 0.48, 2.2)] })

  // Bar 12 (88..96): D (88) -> G (92..95.5 + 0.5 tail = 96.0)
  .bar(88)
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.028) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.84, accomp: [n('A3', 0.48, 1.8)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 3.5, {
    vel: 0.9,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['G2', 'D3', 'B3', 'D4'], 0.56, 3.7, 0.03),
      n('G4', 0.66, 3.6, 0.13),
      n('B4', 0.72, 3.6, 0.165),
      n('D5', 0.76, 3.6, 0.2),
    ],
  })
  .build(95.5);

export const GENSHIN_SONGS: SongDefinition[] = [
  buildGenshinSong(
    {
      id: 'moonlike-smile',
      title: '皎洁的笑颜',
      subtitle: '蒙德 · 龙脊雪山',
      artist: '陈致逸 / HOYO-MiX',
      tag: '蒙德 · 雪山',
      bpm: 76,
      baseBeatsPerSecond: 2.53,
      difficulty: 'easy',
      difficultyLabel: '冬日治愈',
      previewRange: { startBeat: 0, endBeat: 16 },
      themeColors: {
        primary: '#38BDF8',
        secondary: '#60A5FA',
        accent: '#BAE6FD',
      },
    },
    MOONLIKE_SMILE_SCORE
  ),
  buildGenshinSong(
    {
      id: 'genshin-main-theme',
      title: '梦之咏叹',
      subtitle: '提瓦特 · 登录主旋律',
      artist: '陈致逸 / HOYO-MiX',
      tag: '提瓦特',
      bpm: 74,
      baseBeatsPerSecond: 2.47,
      difficulty: 'easy',
      difficultyLabel: '梦幻启程',
      previewRange: { startBeat: 0, endBeat: 16 },
      themeColors: {
        primary: '#6366F1',
        secondary: '#38BDF8',
        accent: '#FDE68A',
      },
    },
    GENSHIN_MAIN_THEME_SCORE
  ),
  buildGenshinSong(
    {
      id: 'liyue-theme',
      title: '璃月',
      subtitle: '璃月 · 岩港山水',
      artist: '陈致逸 / HOYO-MiX',
      tag: '璃月',
      bpm: 82,
      baseBeatsPerSecond: 2.73,
      difficulty: 'medium',
      difficultyLabel: '东方诗意',
      previewRange: { startBeat: 0, endBeat: 16 },
      themeColors: {
        primary: '#F59E0B',
        secondary: '#D97706',
        accent: '#FDE047',
      },
    },
    LIYUE_THEME_SCORE
  ),
  buildGenshinSong(
    {
      id: 'inazuma-theme',
      title: '稻妻',
      subtitle: '稻妻 · 永恒群岛',
      artist: '陈致逸 / HOYO-MiX',
      tag: '稻妻',
      bpm: 80,
      baseBeatsPerSecond: 2.67,
      difficulty: 'medium',
      difficultyLabel: '樱落物哀',
      previewRange: { startBeat: 0, endBeat: 16 },
      themeColors: {
        primary: '#A855F7',
        secondary: '#7C3AED',
        accent: '#F0ABFC',
      },
    },
    INAZUMA_THEME_SCORE
  ),
  buildGenshinSong(
    {
      id: 'sumeru-theme',
      title: '须弥',
      subtitle: '须弥 · 智慧雨林',
      artist: '陈致逸 / HOYO-MiX',
      tag: '须弥',
      bpm: 90,
      baseBeatsPerSecond: 3.0,
      difficulty: 'hard',
      difficultyLabel: '灵动秘境',
      previewRange: { startBeat: 0, endBeat: 16 },
      themeColors: {
        primary: '#10B981',
        secondary: '#059669',
        accent: '#A7F3D0',
      },
    },
    SUMERU_THEME_SCORE
  ),
  buildGenshinSong(
    {
      id: 'la-vaguelette',
      title: '轻涟',
      subtitle: '枫丹 · 欧庇克歌剧院',
      artist: 'HOYO-MiX',
      tag: '枫丹',
      bpm: 86,
      baseBeatsPerSecond: 2.87,
      difficulty: 'hard',
      difficultyLabel: '法式咏叹',
      previewRange: { startBeat: 0, endBeat: 18 },
      themeColors: {
        primary: '#2563EB',
        secondary: '#0284C7',
        accent: '#7DD3FC',
      },
    },
    LA_VAGUELETTE_SCORE
  ),
  buildGenshinSong(
    {
      id: 'natlan-theme',
      title: '纳塔',
      subtitle: '纳塔 · 炽火之原',
      artist: 'HOYO-MiX',
      tag: '纳塔',
      bpm: 96,
      baseBeatsPerSecond: 3.2,
      difficulty: 'medium',
      difficultyLabel: '炽烈律动',
      previewRange: { startBeat: 0, endBeat: 16 },
      themeColors: {
        primary: '#F97316',
        secondary: '#EF4444',
        accent: '#FACC15',
      },
    },
    NATLAN_THEME_SCORE
  ),
];
