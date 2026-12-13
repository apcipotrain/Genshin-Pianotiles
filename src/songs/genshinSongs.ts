import type {
  PianoNoteSpec,
  RawMusicEvent,
  SongDefinition,
} from '../types/game';
import { generatePianoTilesChart } from './rhythmChartGenerator';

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

  section(name: string): this {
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

  build(): RawMusicEvent[] {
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
    gridQuantum: 0.5,
    minHoldDuration: 1.6,
    maxHoldDuration: 3.2,
    enableDoubles: true,
    loopTailBeats: 1.5,
  });

  return {
    id: meta.id,
    playlistId: 'genshin',
    tag: meta.tag,
    title: meta.title,
    subtitle: meta.subtitle,
    artist: meta.artist,
    bpm: meta.bpm,
    baseBeatsPerSecond: meta.baseBeatsPerSecond,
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
// Key: E Minor / G Major (Em9 - Cmaj7 - G - D/F#)
// ============================================================================
const MOONLIKE_SMILE_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Crystal falling snow bell-like motif
  .section('Intro')
  .add('B5', 1.0, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.5, 2.6, 0.032) })
  .add('A5', 1.0, { vel: 0.74 })
  .add('G5', 1.0, { vel: 0.76, accomp: [n('B3', 0.44, 1.8)] })
  .add('F#5', 1.0, { vel: 0.72 })
  .add('E5', 1.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'B2', 'E3'], 0.5, 2.6, 0.032) })
  .add('B4', 2.0, { vel: 0.76, phraseEnd: true, accomp: [n('G3', 0.44, 2.2)] })

  .add('E5', 1.0, { vel: 0.78, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.5, 0.03) })
  .add('F#5', 1.0, { vel: 0.74 })
  .add('G5', 1.0, { vel: 0.8, accomp: [n('D4', 0.46, 1.8)] })
  .add('B5', 1.0, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.78, accomp: rolledChord(['F#2', 'D3', 'A3'], 0.52, 2.6, 0.03) })
  .add('G5', 1.0, { vel: 0.74 })
  .add('F#5', 2.5, { vel: 0.78, phraseEnd: true, accomp: [n('D3', 0.44, 2.6), n('A3', 0.46, 2.6)] })

  // Theme A: Tender Dragonspine winter melody
  .section('Theme A')
  .add('B4', 1.0, { vel: 0.74, accomp: rolledChord(['E2', 'B2', 'G3'], 0.52, 2.4, 0.028) })
  .add('E5', 1.0, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.8, accomp: [n('B3', 0.46, 1.8)] })
  .add('G5', 1.5, { vel: 0.82, step: 1.5 })
  .add('F#5', 0.5, { vel: 0.72 })
  .add('E5', 1.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.52, 2.5, 0.028) })
  .add('D5', 1.0, { vel: 0.76 })
  .add('E5', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('B3', 0.46, 2.2), n('G3', 0.44, 2.2)] })

  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.54, 2.5, 0.028) })
  .add('A5', 1.0, { vel: 0.84 })
  .add('B5', 1.0, { vel: 0.86, accomp: [n('D4', 0.48, 1.9)] })
  .add('G5', 1.0, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.8, accomp: rolledChord(['F#2', 'D3', 'A3'], 0.54, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.76 })
  .add('D5', 2.5, { vel: 0.8, phraseEnd: true, accomp: [n('A3', 0.46, 2.6), n('F#3', 0.44, 2.6)] })

  // Theme A': Shimmering snowflakes with gentle 8th-note motion
  .section("Theme A'")
  .add('B5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.56, 2.6, 0.026),
  })
  .add('A5', 1.0, { vel: 0.78, accomp: [n('B3', 0.46, 1.7)] })
  .add('G5', 0.5, { vel: 0.78 })
  .add('A5', 0.5, { vel: 0.8 })
  .add('G5', 1.0, { vel: 0.78, accomp: [n('E3', 0.46, 1.7)] })
  .add('F#5', 1.0, { vel: 0.76 })
  .add('E5', 1.0, {
    harmony: 'G4',
    emphasis: true,
    vel: 0.84,
    accomp: rolledChord(['C2', 'G2', 'B2', 'E3'], 0.56, 2.5, 0.026),
  })
  .add('D5', 1.0, { vel: 0.76, accomp: [n('G3', 0.46, 1.7)] })
  .add('E5', 1.0, { vel: 0.8 })
  .add('G5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('C3', 0.46, 2.3), n('B3', 0.48, 2.3)] })

  // Theme B: Warm hearth glow in G Major with flowing arpeggios
  .section('Hearth Glow')
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.5, 0.024),
  })
  .add('A5', 1.0, { vel: 0.82, accomp: [n('D4', 0.48, 1.7)] })
  .add('B5', 1.0, { vel: 0.86, accomp: [n('G3', 0.48, 1.7)] })
  .add('D6', 1.0, { vel: 0.9, accomp: rolledChord(['F#2', 'D3', 'A3'], 0.58, 2.5, 0.024) })
  .add('C6', 0.5, { vel: 0.84 })
  .add('B5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.82, accomp: [n('D4', 0.48, 1.7)] })
  .add('G5', 1.0, { vel: 0.8 })
  .add('F#5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.56, 2.6, 0.026) })

  .add('E5', 1.0, {
    harmony: 'G4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.58, 2.5, 0.024),
  })
  .add('G5', 1.0, { vel: 0.82, accomp: [n('B3', 0.48, 1.7)] })
  .add('B5', 1.0, { vel: 0.86, accomp: [n('E3', 0.48, 1.7)] })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.8 })
  .add('G5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.58, 2.5, 0.024),
  })
  .add('F#5', 1.0, { vel: 0.82, accomp: [n('G3', 0.48, 1.7)] })
  .add('E5', 0.5, { vel: 0.78 })
  .add('D5', 0.5, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'C4'], 0.56, 2.4, 0.026) })
  .add('G5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.56, 2.4, 0.026) })
  .add('F#5', 2.5, { vel: 0.84, phraseEnd: true, accomp: [n('D3', 0.48, 2.6), n('A3', 0.5, 2.6)] })

  // High crystalline peak
  .section('Snowfall Peak')
  .add('B5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.6, 2.5, 0.024),
  })
  .add('C6', 0.5, { vel: 0.84 })
  .add('B5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.84, accomp: [n('D4', 0.5, 1.7)] })
  .add('G5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.58, 2.5, 0.024),
  })
  .add('F#5', 1.0, { vel: 0.8, accomp: [n('G3', 0.48, 1.7)] })
  .add('G5', 1.0, { vel: 0.82 })
  .add('B5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.58, 2.4, 0.026) })
  .add('A5', 1.0, { vel: 0.82 })
  .add('F#5', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('D3', 0.46, 2.4), n('A3', 0.46, 2.4)] })

  // Outro: Delicate snow-bell reprise & warm snowdrift hold
  .section('Outro')
  .add('B5', 1.0, { vel: 0.78, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.5, 2.6, 0.032) })
  .add('A5', 1.0, { vel: 0.72 })
  .add('G5', 1.0, { vel: 0.74, accomp: [n('B3', 0.44, 1.8)] })
  .add('F#5', 1.0, { vel: 0.7 })
  .add('E5', 1.0, { vel: 0.74, accomp: rolledChord(['C2', 'G2', 'B2', 'E3'], 0.5, 2.6, 0.032) })
  .add('D5', 1.0, { vel: 0.7 })
  .add('B4', 1.5, { vel: 0.72, step: 1.5, accomp: [n('G3', 0.42, 1.9)] })
  .add('E5', 0.5, { vel: 0.72 })
  .add('F#5', 1.0, { vel: 0.76, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.48, 2.3, 0.032) })
  .add('G5', 1.0, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.74 })
  .add('E5', 3.0, {
    vel: 0.84,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['E2', 'B2', 'F#3', 'G3', 'B3'], 0.52, 3.6, 0.034),
      n('E4', 0.62, 3.5, 0.17),
      n('B4', 0.68, 3.5, 0.21),
    ],
  })
  .build();

// ============================================================================
// 2. 梦之咏叹 (Genshin Impact Main Theme) — 提瓦特 · 登录主旋律
// Key: D Major / B Minor (Bm7 - Gmaj7 - D - A/C#)
// ============================================================================
const GENSHIN_MAIN_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Floating title-screen cloud-sea theme
  .section('Intro')
  .add('D5', 1.5, { vel: 0.82, step: 1.5, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.52, 2.7, 0.032) })
  .add('C#5', 0.5, { vel: 0.74 })
  .add('A4', 1.0, { vel: 0.76, accomp: [n('F#3', 0.44, 1.8)] })
  .add('F#4', 1.0, { vel: 0.72 })
  .add('G4', 1.0, { vel: 0.76, accomp: rolledChord(['G2', 'D3', 'F#3', 'B3'], 0.52, 2.6, 0.032) })
  .add('A4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('D3', 0.44, 2.3)] })

  .add('B4', 1.0, { vel: 0.78, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.52, 2.6, 0.03) })
  .add('D5', 1.0, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82, accomp: [n('A3', 0.46, 1.8)] })
  .add('F#5', 1.5, { vel: 0.84, step: 1.5 })
  .add('E5', 0.5, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['C#2', 'A2', 'E3'], 0.52, 2.6, 0.03) })
  .add('C#5', 2.5, { vel: 0.8, phraseEnd: true, accomp: [n('E3', 0.46, 2.6), n('A3', 0.48, 2.6)] })

  // Theme A: Gateway of Celestia — soaring lyrical expansion
  .section('Theme A')
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'B3', 'D4'], 0.54, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.84, accomp: [n('A3', 0.46, 1.8)] })
  .add('A5', 2.0, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.6, 0.028) })
  .add('G5', 1.0, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.82, accomp: [n('D3', 0.46, 1.8)] })
  .add('E5', 2.0, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.54, 2.5, 0.028) })

  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.5, 0.028) })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('D4', 0.48, 1.8)] })
  .add('B5', 1.5, { vel: 0.88, step: 1.5 })
  .add('A5', 0.5, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.78 })
  .add('D5', 2.5, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.54, 2.7, 0.028) })

  // Theme A': Shimmering celestial echo over rising broken triads
  .section("Theme A'")
  .add('F#5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.56, 2.5, 0.026),
  })
  .add('E5', 1.0, { vel: 0.8, accomp: [n('F#3', 0.46, 1.7)] })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.5, 0.026),
  })
  .add('F#5', 1.0, { vel: 0.82, accomp: [n('D4', 0.48, 1.7)] })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.56, 2.4, 0.026) })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.5, 0.026) })
  .add('F#5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('E3', 0.48, 2.4), n('A3', 0.48, 2.4)] })

  // Bridge: Starlit bridge rising through Bm7 -> Em7 -> A7sus4
  .section('Starlit Bridge')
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
  .add('D5', 1.0, { vel: 0.8, accomp: [n('B3', 0.48, 1.7)] })
  .add('C#5', 1.0, { vel: 0.8 })
  .add('B4', 1.0, { vel: 0.78 })
  .add('A4', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'A3', 'D4'], 0.56, 2.5, 0.026) })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'C#4', 'E4'], 0.58, 2.6, 0.026) })

  // Climax: Cloud-sea luminous octave reprise
  .section('Cloud-Sea Reprise')
  .add('D6', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.6, 2.6, 0.024),
  })
  .add('C#6', 1.0, { vel: 0.86, accomp: [n('F#4', 0.5, 1.7)] })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('A3', 0.48, 1.7)] })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'F#3', 'B3'], 0.6, 2.6, 0.024),
  })
  .add('A5', 1.0, { vel: 0.84, accomp: [n('D4', 0.5, 1.7)] })
  .add('B5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('G3', 0.5, 2.3), n('F#4', 0.5, 2.3)] })

  .add('B5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.6, 2.6, 0.024),
  })
  .add('D6', 1.0, { vel: 0.9, accomp: [n('F#4', 0.5, 1.7)] })
  .add('E6', 0.5, { vel: 0.92 })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C#6', 1.0, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.5, 0.024) })
  .add('B5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.82 })
  .add('F#5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.5, 0.024),
  })
  .add('E5', 1.0, { vel: 0.82, accomp: [n('A3', 0.48, 1.7)] })
  .add('D5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.56, 2.6, 0.026) })

  // Outro: Ethereal skyward cadence
  .section('Outro')
  .add('D5', 1.5, { vel: 0.78, step: 1.5, accomp: rolledChord(['B2', 'F#3', 'A3'], 0.5, 2.5, 0.032) })
  .add('C#5', 0.5, { vel: 0.72 })
  .add('A4', 1.0, { vel: 0.74, accomp: [n('F#3', 0.44, 1.8)] })
  .add('F#4', 1.0, { vel: 0.7 })
  .add('G4', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.5, 0.032) })
  .add('A4', 1.0, { vel: 0.76 })
  .add('B4', 1.0, { vel: 0.78, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.5, 2.4, 0.032) })
  .add('C#5', 1.0, { vel: 0.78 })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D5', 3.0, {
    vel: 0.86,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['D2', 'A2', 'F#3', 'A3', 'D4'], 0.54, 3.7, 0.034),
      n('E4', 0.58, 3.6, 0.17),
      n('F#4', 0.66, 3.6, 0.21),
      n('A4', 0.72, 3.6, 0.25),
    ],
  })
  .build();

// ============================================================================
// 3. 璃月 (Liyue) — 璃月 · 岩港山水
// Key: D Major Pentatonic / B Minor Pentatonic (D-E-F#-A-B over open fifths)
// ============================================================================
const LIYUE_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Guzheng-rolled ink-wash pentatonic opening
  .section('Intro')
  .add('F#5', 1.5, {
    vel: 0.84,
    step: 1.5,
    accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.54, 2.7, 0.03),
  })
  .add('E5', 0.5, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.8, accomp: [n('A3', 0.46, 1.8)] })
  .add('B4', 1.0, { vel: 0.76 })
  .add('A4', 2.0, {
    vel: 0.8,
    phraseEnd: true,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.54, 2.7, 0.03),
  })

  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'A3'], 0.54, 2.6, 0.03) })
  .add('E5', 1.0, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.84, accomp: [n('D4', 0.48, 1.8)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: rolledChord(['A2', 'E3', 'B3'], 0.54, 2.6, 0.03) })
  .add('A5', 0.5, { vel: 0.8 })
  .add('F#5', 0.5, { vel: 0.78 })
  .add('E5', 2.0, {
    vel: 0.82,
    phraseEnd: true,
    accomp: [n('A2', 0.48, 2.5), n('E3', 0.48, 2.5), n('B3', 0.5, 2.5)],
  })

  // Theme A: Harbor sunrise — flowing Chinese pentatonic elegance
  .section('Harbor Theme')
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3'], 0.56, 2.5, 0.03) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.82, accomp: [n('A3', 0.48, 1.8)] })
  .add('E5', 1.0, { vel: 0.78 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'B3', 'D4'], 0.56, 2.5, 0.03) })
  .add('B4', 0.5, { vel: 0.76 })
  .add('D5', 0.5, { vel: 0.78 })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('F#3', 0.48, 2.4), n('A3', 0.48, 2.4)] })

  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'A3'], 0.56, 2.5, 0.03) })
  .add('E5', 0.5, { vel: 0.78 })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('D4', 0.5, 1.8)] })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'B3'], 0.56, 2.5, 0.03) })
  .add('D5', 0.5, { vel: 0.78 })
  .add('B4', 0.5, { vel: 0.76 })
  .add('D5', 2.5, {
    vel: 0.84,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'E3', 'D4'], 0.56, 2.8, 0.03),
  })

  // Bridge: Guzheng cascades across mountain mist
  .section('Mountain Mist')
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
  .add('A5', 1.0, { vel: 0.84, accomp: [n('D4', 0.48, 1.7)] })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'B3'], 0.58, 2.4, 0.026) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F#5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('A2', 0.5, 2.4), n('E3', 0.52, 2.4)] })

  // Interlude: Lantern-lit river reflections in pentatonic grace
  .section('Lantern Reflections')
  .add('A5', 1.0, {
    harmony: 'F#5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'E3', 'F#3'], 0.58, 2.5, 0.028),
  })
  .add('F#5', 1.0, { vel: 0.82, accomp: [n('A3', 0.48, 1.7)] })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.58, 2.5, 0.028),
  })
  .add('A5', 1.0, { vel: 0.84, accomp: [n('F#3', 0.48, 1.7)] })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'A3'], 0.58, 2.5, 0.028) })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'B3'], 0.58, 2.6, 0.028) })

  // Climax: Sweeping Liyue Harbor grandeur with octave doubles & pentatonic waterfalls
  .section('Jade Climax')
  .add('D6', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.62, 2.6, 0.024),
  })
  .add('B5', 1.0, { vel: 0.88, accomp: [n('F#4', 0.52, 1.7)] })
  .add('A5', 0.5, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.88 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('D4', 0.5, 1.7)] })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('B5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['B2', 'F#3', 'D4'], 0.62, 2.6, 0.024),
  })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('F#4', 0.5, 1.7)] })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('D5', 1.0, { vel: 0.84 })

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
  .add('E5', 0.5, { vel: 0.82 })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.88,
    accomp: [n('A2', 0.56, 2.0), n('E3', 0.54, 2.0)],
  })
  .add('F#5', 1.0, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3'], 0.6, 2.7, 0.026) })

  // Outro: Serene misty harbor resolution
  .section('Outro')
  .add('F#5', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'E3'], 0.52, 2.6, 0.032) })
  .add('E5', 1.0, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.78, accomp: [n('A3', 0.46, 1.8)] })
  .add('B4', 1.0, { vel: 0.74 })
  .add('A4', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'A3'], 0.5, 2.5, 0.032) })
  .add('B4', 1.0, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.78, accomp: rolledChord(['A2', 'E3', 'B3'], 0.5, 2.5, 0.032) })
  .add('E5', 1.0, { vel: 0.8 })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('D5', 3.0, {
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
  .build();

// ============================================================================
// 4. 稻妻 (Inazuma) — 稻妻 · 永恒群岛
// Key: A Minor / Japanese Modal Colors (Am - Fmaj7 - Dm7 - E7sus4 - E7)
// ============================================================================
const INAZUMA_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Poignant sakura-petal koto ripples (E-F-E-C-B-A)
  .section('Intro')
  .add('E5', 1.5, {
    vel: 0.84,
    step: 1.5,
    accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.54, 2.6, 0.03),
  })
  .add('F5', 0.5, { vel: 0.78 })
  .add('E5', 1.0, { vel: 0.8, accomp: [n('E3', 0.46, 1.8)] })
  .add('C5', 1.0, { vel: 0.78 })
  .add('B4', 1.0, { vel: 0.76, accomp: rolledChord(['F2', 'C3', 'E3', 'A3'], 0.52, 2.6, 0.03) })
  .add('A4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('C3', 0.44, 2.3)] })

  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F3'], 0.54, 2.6, 0.03) })
  .add('G5', 1.0, { vel: 0.8 })
  .add('F5', 1.0, { vel: 0.82, accomp: [n('A3', 0.46, 1.8)] })
  .add('E5', 1.0, { vel: 0.8 })
  .add('C5', 1.0, { vel: 0.78, accomp: rolledChord(['E2', 'B2', 'E3', 'A3'], 0.54, 2.6, 0.03) })
  .add('B4', 2.5, {
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['E2', 'B2', 'G#3'], 0.54, 2.7, 0.03),
  })

  // Theme A: Sakura Ballad — yearning modal leaps (A-B-C-E-F)
  .section('Sakura Ballad')
  .add('A4', 1.0, { vel: 0.78, accomp: rolledChord(['A2', 'E3', 'C4'], 0.54, 2.5, 0.028) })
  .add('B4', 0.5, { vel: 0.76 })
  .add('C5', 0.5, { vel: 0.8 })
  .add('E5', 1.5, { vel: 0.84, step: 1.5, accomp: [n('A3', 0.48, 1.8)] })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['F2', 'C3', 'A3'], 0.54, 2.5, 0.028) })
  .add('C5', 1.0, { vel: 0.78 })
  .add('B4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('E3', 0.46, 2.3), n('A3', 0.46, 2.3)] })

  .add('C5', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.56, 2.5, 0.028) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F5', 1.0, { vel: 0.86, accomp: [n('A3', 0.48, 1.8)] })
  .add('A5', 1.5, { vel: 0.88, step: 1.5 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G#3', 'D4'], 0.56, 2.6, 0.028) })
  .add('C5', 0.5, { vel: 0.78 })
  .add('B4', 0.5, { vel: 0.76 })
  .add('E5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('E2', 0.5, 2.5), n('B2', 0.5, 2.5), n('G#3', 0.5, 2.5)] })

  // Bridge: Koto arpeggios rising into thunderclouds
  .section('Thunderclouds')
  .add('A4', 0.5, { vel: 0.78, accomp: rolledChord(['A2', 'E3', 'C4'], 0.58, 2.3, 0.024) })
  .add('B4', 0.5, { vel: 0.8 })
  .add('C5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.84 })
  .add('F5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.58, 2.5, 0.024),
  })
  .add('E5', 1.0, { vel: 0.84, accomp: [n('C4', 0.48, 1.7)] })
  .add('C5', 0.5, { vel: 0.82 })
  .add('B4', 0.5, { vel: 0.8 })
  .add('C5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3'], 0.58, 2.4, 0.024) })
  .add('E5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9, accomp: rolledChord(['E2', 'B2', 'G#3'], 0.6, 2.5, 0.024) })
  .add('G#5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('E3', 0.52, 2.4), n('B3', 0.52, 2.4)] })

  // Sakura Interlude: Poignant weeping motif before the storm breaks
  .section('Sakura Drift')
  .add('E5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['A2', 'E3', 'C4'], 0.58, 2.5, 0.026),
  })
  .add('F5', 1.0, { vel: 0.84, accomp: [n('E3', 0.48, 1.7)] })
  .add('E5', 0.5, { vel: 0.82 })
  .add('C5', 0.5, { vel: 0.8 })
  .add('B4', 1.0, { vel: 0.8 })
  .add('C5', 1.0, {
    harmony: 'F4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'A3'], 0.58, 2.5, 0.026),
  })
  .add('E5', 1.0, { vel: 0.84, accomp: [n('C4', 0.48, 1.7)] })
  .add('F5', 1.0, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F3'], 0.58, 2.5, 0.026) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G#3'], 0.58, 2.5, 0.026) })
  .add('C5', 1.0, { vel: 0.8 })
  .add('B4', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('E2', 0.5, 2.5), n('B2', 0.5, 2.5), n('G#3', 0.52, 2.5)] })

  // Climax: Storm over Tenshukaku — dramatic runs & double chords
  .section('Storm Climax')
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
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['F2', 'C3', 'F3', 'A3'], 0.64, 2.6, 0.022),
  })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('C4', 0.52, 1.7)] })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84 })

  .add('D5', 1.0, {
    harmony: 'F4',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['D2', 'A2', 'F3', 'A3'], 0.62, 2.5, 0.022),
  })
  .add('E5', 0.5, { vel: 0.86 })
  .add('F5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.94 })
  .add('B5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['E2', 'B2', 'G#3', 'D4'], 0.64, 2.6, 0.022),
  })
  .add('A5', 0.5, { vel: 0.86 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('C5', 0.5, { vel: 0.8 })
  .add('B4', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'E3', 'G#3'], 0.6, 2.7, 0.026) })

  // Outro: Wistful fading sakura cadence
  .section('Outro')
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.52, 2.6, 0.032) })
  .add('F5', 1.0, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.78, accomp: [n('A3', 0.44, 1.8)] })
  .add('C5', 1.0, { vel: 0.74 })
  .add('B4', 1.0, { vel: 0.74, accomp: rolledChord(['F2', 'C3', 'A3'], 0.5, 2.5, 0.032) })
  .add('C5', 1.0, { vel: 0.76 })
  .add('B4', 1.0, { vel: 0.74, accomp: rolledChord(['E2', 'B2', 'G#3'], 0.48, 2.4, 0.032) })
  .add('A4', 3.0, {
    vel: 0.84,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['A2', 'E3', 'B3', 'C4', 'E4'], 0.52, 3.7, 0.034),
      n('A4', 0.64, 3.6, 0.175),
      n('B4', 0.62, 3.6, 0.21),
      n('E5', 0.7, 3.6, 0.245),
    ],
  })
  .build();

// ============================================================================
// 5. 须弥 (Sumeru) — 须弥 · 智慧雨林
// Key: D Harmonic / Dorian-tinged Minor (Dm - C - Bb - A7)
// ============================================================================
const SUMERU_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Sparkling rainforest turns with harmonic-minor spice
  .section('Intro')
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
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['Bb1', 'F2', 'D3'], 0.56, 2.3, 0.022) })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F5', 0.5, { vel: 0.8 })
  .add('E5', 2.0, {
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['A2', 'E3', 'C#4', 'G4'], 0.56, 2.5, 0.024),
  })

  // Theme A: Grand Bazaar playful rhythmic lilt
  .section('Rainforest Dance')
  .add('D5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F3', 'A3'], 0.58, 2.3, 0.022) })
  .add('F5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('D4', 0.5, 1.7)] })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('G5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.58, 2.3, 0.022),
  })
  .add('F5', 1.0, { vel: 0.82, accomp: [n('G3', 0.48, 1.7)] })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 0.5, { vel: 0.78 })
  .add('C5', 1.0, { vel: 0.82 })

  .add('Bb4', 1.0, { vel: 0.82, accomp: rolledChord(['Bb1', 'F2', 'D3', 'F3'], 0.58, 2.4, 0.022) })
  .add('D5', 0.5, { vel: 0.82 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('Bb3', 0.5, 1.7)] })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.58, 2.4, 0.022) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('C#5', 0.5, { vel: 0.78 })
  .add('D5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F3', 'D4'], 0.58, 2.6, 0.024) })

  // Lyrical Oasis: Lush rainforest reflection with expressive sustained holds
  .section('Emerald Oasis')
  .add('F5', 1.0, {
    harmony: 'A4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.58, 2.6, 0.026),
  })
  .add('G5', 1.0, { vel: 0.84, accomp: [n('A3', 0.48, 1.8)] })
  .add('A5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.58, 2.6, 0.026) })
  .add('G5', 1.0, { vel: 0.84, accomp: [n('G3', 0.48, 1.8)] })
  .add('F5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, {
    harmony: 'Bb4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['Bb1', 'F2', 'D3', 'F3'], 0.58, 2.6, 0.026),
  })
  .add('F5', 1.0, { vel: 0.82, accomp: [n('D4', 0.48, 1.8)] })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'C#4', 'G4'], 0.58, 2.7, 0.026) })
  .add('F5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3'], 0.58, 2.4, 0.024) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('A5', 2.0, { vel: 0.9, phraseEnd: true, accomp: [n('D3', 0.5, 2.4), n('A3', 0.52, 2.4)] })

  // Theme B: Desert Mirage — Dorian lift into sparkling 16th-style cascades
  .section('Desert Mirage')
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
  .add('A5', 2.0, { vel: 0.9, phraseEnd: true, accomp: [n('A2', 0.56, 2.4), n('E3', 0.54, 2.4), n('C#4', 0.54, 2.4)] })

  // Climax: Akademiya Grand Finale
  .section('Akademiya Climax')
  .add('D6', 1.0, {
    harmony: 'F5',
    emphasis: true,
    vel: 0.95,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F3'], 0.64, 2.5, 0.02),
  })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88, accomp: [n('A3', 0.54, 1.6)] })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('C6', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.64, 2.5, 0.02),
  })
  .add('B5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.86, accomp: [n('G3', 0.52, 1.6)] })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.84 })

  .add('Bb5', 1.0, {
    harmony: 'D5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['Bb1', 'F2', 'Bb2', 'D3'], 0.64, 2.5, 0.02),
  })
  .add('A5', 0.5, { vel: 0.88 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('F5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.88 })
  .add('A5', 1.0, {
    harmony: 'C#5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.64, 2.5, 0.02),
  })
  .add('G5', 0.5, { vel: 0.86 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('C#5', 0.5, { vel: 0.8 })

  // Outro: Nimble rainforest flourish into emerald hold
  .section('Outro')
  .add('D5', 0.5, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3'], 0.56, 2.4, 0.024) })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('G#5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('A3', 0.48, 1.8)] })
  .add('F5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.78 })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.52, 2.3, 0.026) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('D5', 3.0, {
    vel: 0.9,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['D2', 'A2', 'E3', 'F3', 'A3'], 0.56, 3.6, 0.03),
      n('D4', 0.64, 3.5, 0.16),
      n('F4', 0.68, 3.5, 0.195),
      n('A4', 0.74, 3.5, 0.23),
    ],
  })
  .build();

// ============================================================================
// 6. 轻涟 (La vaguelette) — 枫丹 · 欧庇克歌剧院
// Key: C Minor / Eb Major (Cm - Ab - Eb - Bb / Fm7 - G7 - Cm)
// ============================================================================
const LA_VAGUELETTE_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Bittersweet French waltz piano motif (3/4-inspired sway)
  .section('Intro')
  .add('G5', 1.5, {
    vel: 0.84,
    step: 1.5,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.54, 2.6, 0.028),
  })
  .add('Ab5', 0.5, { vel: 0.8 })
  .add('G5', 1.0, { vel: 0.82, accomp: [n('Eb3', 0.46, 1.8), n('G3', 0.46, 1.8)] })
  .add('F5', 1.0, { vel: 0.78, accomp: rolledChord(['Ab1', 'Eb2', 'C3', 'Eb3'], 0.54, 2.6, 0.028) })
  .add('Eb5', 1.0, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.78, accomp: [n('G2', 0.46, 1.8), n('B2', 0.46, 1.8)] })
  .add('C5', 2.0, {
    vel: 0.82,
    phraseEnd: true,
    accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.54, 2.7, 0.028),
  })

  .add('Eb5', 1.0, { vel: 0.8, accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.54, 2.5, 0.028) })
  .add('F5', 1.0, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.86, accomp: [n('Bb3', 0.48, 1.8)] })
  .add('C6', 1.5, { vel: 0.9, step: 1.5, accomp: rolledChord(['Ab2', 'Eb3', 'C4'], 0.56, 2.6, 0.026) })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('Ab5', 1.0, { vel: 0.84, accomp: [n('Eb3', 0.48, 1.8)] })
  .add('G5', 2.0, {
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.56, 2.6, 0.028),
  })

  // Theme A: Furina's Aria — graceful French romantic lyricism
  .section('Aria Verse')
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.56, 2.5, 0.026) })
  .add('F5', 0.5, { vel: 0.8 })
  .add('Eb5', 0.5, { vel: 0.78 })
  .add('D5', 1.0, { vel: 0.8, accomp: [n('G3', 0.48, 1.7)] })
  .add('Eb5', 1.0, { vel: 0.82 })
  .add('F5', 1.0, {
    harmony: 'Ab4',
    emphasis: true,
    vel: 0.86,
    accomp: rolledChord(['F2', 'C3', 'Ab3'], 0.56, 2.5, 0.026),
  })
  .add('G5', 1.0, { vel: 0.84, accomp: [n('C4', 0.48, 1.7)] })
  .add('Ab5', 1.0, { vel: 0.86 })
  .add('G5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'B3', 'F4'], 0.56, 2.6, 0.026) })

  .add('Eb5', 1.0, { vel: 0.82, accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.56, 2.5, 0.026) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('Ab5', 0.5, { vel: 0.86 })
  .add('Bb5', 1.0, { vel: 0.88, accomp: [n('Eb4', 0.5, 1.8)] })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['F2', 'C3', 'Ab3'], 0.58, 2.5, 0.024),
  })
  .add('Eb5', 1.0, { vel: 0.82, accomp: [n('G3', 0.48, 1.7)] })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.5, 0.026) })
  .add('C5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'Eb3', 'C4'], 0.56, 2.6, 0.026) })

  // Theme A': Fontaine Waltz — yearning soprano rise over flowing left-hand chords
  .section('Fontaine Waltz')
  .add('G5', 1.0, {
    harmony: 'Eb5',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['C2', 'G2', 'Eb3', 'G3'], 0.58, 2.5, 0.026),
  })
  .add('Ab5', 1.0, { vel: 0.84, accomp: [n('Eb3', 0.48, 1.7)] })
  .add('Bb5', 1.0, { vel: 0.88 })
  .add('C6', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['Ab1', 'Eb2', 'C3', 'Eb3'], 0.58, 2.6, 0.026) })
  .add('Bb5', 1.0, { vel: 0.86, accomp: [n('Eb3', 0.48, 1.7)] })
  .add('Ab5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, {
    harmony: 'Bb4',
    emphasis: true,
    vel: 0.88,
    accomp: rolledChord(['Eb2', 'Bb2', 'G3'], 0.58, 2.5, 0.026),
  })
  .add('F5', 1.0, { vel: 0.82, accomp: [n('Bb3', 0.48, 1.7)] })
  .add('Eb5', 0.5, { vel: 0.8 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F5', 1.0, { vel: 0.82, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.58, 2.5, 0.026) })
  .add('D5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('G2', 0.5, 2.4), n('D3', 0.5, 2.4), n('B3', 0.52, 2.4)] })

  // Pre-Climax: Swirling theatrical wave ascent
  .section('Stage Swell')
  .add('C5', 0.5, { vel: 0.8, accomp: rolledChord(['Ab2', 'Eb3', 'C4'], 0.58, 2.4, 0.022) })
  .add('D5', 0.5, { vel: 0.82 })
  .add('Eb5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.88, accomp: [n('Eb4', 0.5, 1.6)] })
  .add('Ab5', 0.5, { vel: 0.9 })
  .add('Bb5', 1.0, { vel: 0.9, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.6, 2.4, 0.022) })
  .add('C6', 0.5, { vel: 0.92 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('Ab5', 0.5, { vel: 0.88 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('F5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'B3', 'F4'], 0.62, 2.5, 0.022) })
  .add('G5', 2.0, { vel: 0.9, phraseEnd: true, accomp: [n('G2', 0.54, 2.4), n('D3', 0.54, 2.4), n('B3', 0.56, 2.4)] })

  // Climax: Opera Epiclese — sweeping dramatic doubles & surging arpeggios
  .section('Opera Climax')
  .add('C6', 1.0, {
    harmony: 'Eb5',
    emphasis: true,
    vel: 0.95,
    accomp: rolledChord(['C2', 'G2', 'C3', 'Eb3'], 0.64, 2.6, 0.02),
  })
  .add('D6', 0.5, { vel: 0.92 })
  .add('Eb6', 0.5, { vel: 0.96 })
  .add('D6', 0.5, { vel: 0.9, accomp: [n('G4', 0.54, 1.7)] })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('Ab5', 0.5, { vel: 0.86 })
  .add('G5', 1.0, {
    harmony: 'Eb5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['Ab1', 'Eb2', 'Ab2', 'C3'], 0.64, 2.6, 0.02),
  })
  .add('Ab5', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.9 })
  .add('C6', 1.0, { vel: 0.92, accomp: [n('Eb4', 0.54, 1.7)] })
  .add('Bb5', 1.0, { vel: 0.88 })

  .add('Eb6', 1.0, {
    harmony: 'G5',
    emphasis: true,
    vel: 0.96,
    accomp: rolledChord(['Eb2', 'Bb2', 'Eb3', 'G3'], 0.64, 2.6, 0.02),
  })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.88, accomp: [n('Bb3', 0.52, 1.6)] })
  .add('Ab5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('Ab5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['F2', 'C3', 'F3', 'Ab3'], 0.64, 2.6, 0.02),
  })
  .add('G5', 0.5, { vel: 0.88 })
  .add('F5', 0.5, { vel: 0.86 })
  .add('Eb5', 0.5, { vel: 0.84 })
  .add('D5', 0.5, { vel: 0.82 })
  .add('G5', 2.0, {
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.62, 2.7, 0.024),
  })

  // Outro: Glistening quiet water-ripple ending
  .section('Outro')
  .add('G5', 1.0, { vel: 0.8, accomp: rolledChord(['C2', 'G2', 'Eb3'], 0.52, 2.6, 0.032) })
  .add('Ab5', 0.5, { vel: 0.76 })
  .add('G5', 0.5, { vel: 0.76 })
  .add('F5', 1.0, { vel: 0.76, accomp: rolledChord(['Ab2', 'Eb3', 'C4'], 0.5, 2.5, 0.032) })
  .add('Eb5', 1.0, { vel: 0.78 })
  .add('D5', 1.0, { vel: 0.76, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.4, 0.032) })
  .add('Eb5', 0.5, { vel: 0.76 })
  .add('F5', 0.5, { vel: 0.78 })
  .add('D5', 1.0, { vel: 0.76 })
  .add('C5', 3.0, {
    vel: 0.86,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['C2', 'G2', 'D3', 'Eb3', 'G3'], 0.54, 3.7, 0.034),
      n('C4', 0.64, 3.6, 0.175),
      n('Eb4', 0.68, 3.6, 0.21),
      n('G4', 0.74, 3.6, 0.245),
    ],
  })
  .build();

// ============================================================================
// 7. 纳塔 (Natlan) — 纳塔 · 炽火之原
// Key: G Major / E Minor Anthem (Em - C - G - D, spirited highland drive)
// ============================================================================
const NATLAN_THEME_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Spirited highland anthem hook
  .section('Intro')
  .add('B4', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3'], 0.56, 2.2, 0.022) })
  .add('D5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.88, accomp: [n('B3', 0.5, 1.7)] })
  .add('G5', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'E3'], 0.56, 2.2, 0.022) })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('D5', 2.0, {
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.5, 0.024),
  })

  .add('E5', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3'], 0.56, 2.2, 0.022) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('E3', 0.5, 1.7)] })
  .add('B5', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'E3'], 0.58, 2.3, 0.022) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 2.0, {
    vel: 0.86,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.58, 2.5, 0.024),
  })

  // Theme A: Vibrant syncopated highland pulse
  .section('Highland Pulse')
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['E2', 'B2', 'G3'], 0.58, 2.3, 0.022),
  })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('E5', 1.0, { vel: 0.84, accomp: [n('B3', 0.5, 1.7)] })
  .add('D5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.84 })
  .add('G5', 1.0, {
    harmony: 'C5',
    emphasis: true,
    vel: 0.9,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.58, 2.3, 0.022),
  })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('G3', 0.5, 1.7)] })
  .add('B5', 1.0, { vel: 0.9 })
  .add('A5', 1.0, { vel: 0.86 })

  .add('G5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'B3'], 0.58, 2.4, 0.022) })
  .add('B5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: [n('D4', 0.5, 1.7)] })
  .add('F#5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.58, 2.4, 0.022) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('D5', 2.0, {
    vel: 0.88,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.58, 2.5, 0.024),
  })

  // Theme A': Tribal Call & Response — spirited rhythmic groove in G Major
  .section('Tribal Chorus')
  .add('B4', 1.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3'], 0.58, 2.3, 0.022) })
  .add('D5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.86 })
  .add('G5', 1.0, {
    harmony: 'B4',
    emphasis: true,
    vel: 0.9,
    accomp: [n('E3', 0.5, 1.8), n('B3', 0.5, 1.8)],
  })
  .add('A5', 1.0, { vel: 0.88 })
  .add('B5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.6, 2.4, 0.022),
  })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('G3', 0.5, 1.7)] })
  .add('G5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'B3'], 0.6, 2.6, 0.024) })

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
  .add('F#5', 1.0, { vel: 0.86, accomp: [n('A3', 0.5, 1.7)] })
  .add('G5', 1.0, { vel: 0.88 })
  .add('A5', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.6, 2.6, 0.024) })

  // Bridge: Driving drum-like piano energy into the chorus
  .section('Blazing Ascent')
  .add('E5', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3'], 0.6, 2.2, 0.02) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9, accomp: [n('B3', 0.52, 1.7)] })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('C6', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['C2', 'G2', 'E3'], 0.62, 2.4, 0.02),
  })
  .add('B5', 1.0, { vel: 0.88, accomp: [n('G3', 0.52, 1.7)] })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 2.0, {
    vel: 0.9,
    phraseEnd: true,
    accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.62, 2.5, 0.022),
  })

  // Climax: Sacred Flame Anthem — joyful soaring chorus & celebratory doubles
  .section('Sacred Flame')
  .add('G5', 0.5, { vel: 0.9, accomp: rolledChord(['G2', 'D3', 'B3'], 0.64, 2.4, 0.02) })
  .add('A5', 0.5, { vel: 0.9 })
  .add('B5', 1.0, {
    harmony: 'G5',
    emphasis: true,
    vel: 0.94,
    accomp: [n('G2', 0.56, 2.0), n('D3', 0.54, 2.0)],
  })
  .add('D6', 1.0, { vel: 0.96, accomp: [n('B3', 0.54, 1.8)] })
  .add('C6', 0.5, { vel: 0.9 })
  .add('B5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.64, 2.4, 0.02) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.9 })

  .add('B5', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.64, 2.5, 0.02),
  })
  .add('G5', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.9 })
  .add('B5', 0.5, { vel: 0.92 })
  .add('D6', 0.5, { vel: 0.94 })
  .add('C6', 1.0, {
    harmony: 'E5',
    emphasis: true,
    vel: 0.94,
    accomp: rolledChord(['C2', 'G2', 'C3', 'E3'], 0.64, 2.5, 0.02),
  })
  .add('B5', 0.5, { vel: 0.9 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('G5', 0.5, { vel: 0.88 })
  .add('F#5', 0.5, { vel: 0.86 })

  .add('D6', 1.0, {
    harmony: 'G5',
    emphasis: true,
    vel: 0.96,
    accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.64, 2.5, 0.02),
  })
  .add('B5', 0.5, { vel: 0.9 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('G5', 1.0, { vel: 0.88, accomp: [n('D4', 0.54, 1.8)] })
  .add('A5', 1.0, {
    harmony: 'F#5',
    emphasis: true,
    vel: 0.92,
    accomp: rolledChord(['D2', 'A2', 'F#3'], 0.62, 2.5, 0.02),
  })
  .add('B5', 1.0, { vel: 0.92 })
  .add('G5', 2.0, {
    vel: 0.92,
    phraseEnd: true,
    accomp: rolledChord(['G2', 'D3', 'B3', 'D4'], 0.62, 2.7, 0.024),
  })

  // Outro: Glowing campfire-warm cadence
  .section('Outro')
  .add('B4', 0.5, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'G3'], 0.54, 2.4, 0.028) })
  .add('D5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.86, accomp: rolledChord(['C2', 'G2', 'E3'], 0.54, 2.4, 0.028) })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.54, 2.4, 0.028) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('G5', 3.0, {
    vel: 0.9,
    phraseEnd: true,
    emphasis: true,
    accomp: [
      ...rolledChord(['G2', 'D3', 'A3', 'B3', 'D4'], 0.56, 3.7, 0.03),
      n('G4', 0.66, 3.6, 0.16),
      n('B4', 0.72, 3.6, 0.195),
      n('D5', 0.76, 3.6, 0.23),
    ],
  })
  .build();

export const GENSHIN_SONGS: SongDefinition[] = [
  buildGenshinSong(
    {
      id: 'moonlike-smile',
      title: '皎洁的笑颜',
      subtitle: '蒙德 · 龙脊雪山',
      artist: '陈致逸 / HOYO-MiX',
      tag: '蒙德 · 雪山',
      bpm: 78,
      baseBeatsPerSecond: 2.5,
      difficulty: 'easy',
      difficultyLabel: '冬日治愈',
      previewRange: { startBeat: 0, endBeat: 18 },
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
      bpm: 76,
      baseBeatsPerSecond: 2.45,
      difficulty: 'easy',
      difficultyLabel: '梦幻启程',
      previewRange: { startBeat: 0, endBeat: 18 },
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
      bpm: 84,
      baseBeatsPerSecond: 2.7,
      difficulty: 'medium',
      difficultyLabel: '东方诗意',
      previewRange: { startBeat: 0, endBeat: 17 },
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
      bpm: 82,
      baseBeatsPerSecond: 2.75,
      difficulty: 'medium',
      difficultyLabel: '樱落物哀',
      previewRange: { startBeat: 0, endBeat: 17 },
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
      bpm: 92,
      baseBeatsPerSecond: 2.9,
      difficulty: 'hard',
      difficultyLabel: '灵动秘境',
      previewRange: { startBeat: 0, endBeat: 18 },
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
      bpm: 88,
      baseBeatsPerSecond: 2.85,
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
      bpm: 100,
      baseBeatsPerSecond: 2.95,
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
