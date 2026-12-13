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
// 1. 轻策之夜 (Night in Qingce) — 璃月 · 轻策庄
// Key: G Major Pentatonic (G-A-B-D-E), serene bamboo moonlight nocturne
// ============================================================================
const QINGCE_NIGHT_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Open-fifth bamboo moonlight shimmer
  .section('Intro')
  .add('D5', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'A3'], 0.46, 2.8, 0.036) })
  .add('E5', 1.0, { vel: 0.72 })
  .add('B4', 1.0, { vel: 0.74, accomp: [n('D4', 0.42, 2.0)] })
  .add('A4', 1.0, { vel: 0.7 })
  .add('G4', 2.0, { vel: 0.76, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3'], 0.48, 3.0, 0.035) })

  .add('A4', 1.0, { vel: 0.74, accomp: rolledChord(['C2', 'G2', 'D3'], 0.48, 2.8, 0.034) })
  .add('B4', 1.0, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.78, accomp: [n('A3', 0.44, 2.0)] })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D5', 2.5, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.48, 3.1, 0.036) })

  // Theme A: Qingce bamboo-forest lullaby
  .section('Theme A')
  .add('B4', 1.0, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.8, 0.032) })
  .add('D5', 1.0, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: [n('G3', 0.45, 2.0)] })
  .add('G5', 1.0, { vel: 0.86 })
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.5, 2.8, 0.032) })
  .add('D5', 0.5, { vel: 0.76 })
  .add('E5', 0.5, { vel: 0.78 })
  .add('B4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('G3', 0.46, 2.5)] })

  .add('A4', 1.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.5, 2.8, 0.032) })
  .add('B4', 1.0, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.84, harmony: 'G4', emphasis: true, accomp: [n('G3', 0.48, 2.2)] })
  .add('B4', 1.0, { vel: 0.78 })
  .add('A4', 0.5, { vel: 0.74, accomp: rolledChord(['D2', 'A2', 'E3'], 0.48, 2.6, 0.03) })
  .add('B4', 0.5, { vel: 0.76 })
  .add('A4', 1.0, { vel: 0.74 })
  .add('G4', 2.5, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.5, 3.2, 0.035) })

  // Theme A2: Answering lullaby phrase in higher moonlight register
  .section('Theme A2')
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.52, 2.8, 0.032) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.88, harmony: 'B4', emphasis: true, accomp: [n('D4', 0.48, 2.2)] })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.5, 2.8, 0.03) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('B3', 0.46, 2.6)] })

  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.5, 2.8, 0.032) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('B4', 1.0, { vel: 0.78, accomp: [n('G3', 0.44, 2.0)] })
  .add('A4', 0.5, { vel: 0.74 })
  .add('G4', 0.5, { vel: 0.74 })
  .add('A4', 1.0, { vel: 0.78, accomp: rolledChord(['D2', 'A2', 'D3', 'E3'], 0.5, 2.8, 0.032) })
  .add('B4', 1.0, { vel: 0.8 })
  .add('G4', 2.5, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'G3', 'B3'], 0.52, 3.2, 0.035) })

  // Bridge: Rippling lantern reflections on terraced waters
  .section('Bridge')
  .add('E5', 1.0, { vel: 0.84, harmony: 'G4', emphasis: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.54, 2.9, 0.03) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84, accomp: [n('E4', 0.46, 1.8)] })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.52, 2.8, 0.032) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('B4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('D4', 0.46, 2.4)] })

  .add('A4', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'B3'], 0.5, 2.7, 0.032) })
  .add('B4', 0.5, { vel: 0.8 })
  .add('D5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.86, accomp: [n('G3', 0.46, 2.0)] })
  .add('G5', 1.0, { vel: 0.9, harmony: 'B4', emphasis: true, accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.54, 3.0, 0.03) })
  .add('A5', 1.0, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9, accomp: [n('D4', 0.5, 2.2)] })
  .add('A5', 2.5, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.52, 3.2, 0.036) })

  // Climax: Soaring bamboo canopy under full moon
  .section('Climax')
  .add('B5', 1.0, { vel: 0.9, harmony: 'D5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.56, 3.0, 0.03) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.86, accomp: [n('D4', 0.48, 2.0)] })
  .add('D5', 1.0, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.88, harmony: 'G4', emphasis: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.56, 3.0, 0.03) })
  .add('G5', 1.0, { vel: 0.88 })
  .add('E5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('B3', 0.48, 2.6)] })

  .add('D5', 1.0, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.52, 2.8, 0.032) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.82, accomp: [n('G3', 0.46, 2.0)] })
  .add('D5', 1.0, { vel: 0.8 })
  .add('B4', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'E3', 'A3'], 0.5, 2.8, 0.032) })
  .add('A4', 1.0, { vel: 0.76 })
  .add('G4', 2.5, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.52, 3.2, 0.036) })

  // Coda: Drifting wind chimes in the mist
  .section('Coda')
  .add('B4', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'A3'], 0.46, 2.8, 0.036) })
  .add('D5', 1.0, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.74, accomp: [n('B3', 0.42, 2.0)] })
  .add('D5', 1.0, { vel: 0.72 })
  .add('B4', 1.0, { vel: 0.72, accomp: rolledChord(['E2', 'B2', 'G3'], 0.44, 2.8, 0.036) })
  .add('A4', 1.0, { vel: 0.7 })
  .add('D5', 1.0, { vel: 0.74, accomp: [n('A3', 0.42, 2.2)] })
  .add('G5', 3.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'A3', 'B3', 'D4'], 0.48, 3.6, 0.042) })
  .build();

// ============================================================================
// 2. 晨曦酒庄 (Dawn Winery Theme) — 蒙德 · 晨曦酒庄
// Key: E Minor / G Major, warm Greensleeves-tinged baroque manor theme
// ============================================================================
const DAWN_WINERY_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Warm baroque lute/piano arpeggio welcome
  .section('Intro')
  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.48, 2.6, 0.032) })
  .add('B4', 1.0, { vel: 0.72 })
  .add('G4', 1.0, { vel: 0.74, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.46, 2.6, 0.032) })
  .add('F#4', 1.0, { vel: 0.7 })
  .add('G4', 1.0, { vel: 0.74, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.48, 2.6, 0.032) })
  .add('A4', 1.0, { vel: 0.76 })
  .add('B4', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['B2', 'F#3', 'D#4'], 0.48, 2.9, 0.034) })

  // Theme A: Iconic Greensleeves-inspired Dawn Winery melody
  .section('Theme A')
  .add('E5', 1.0, { vel: 0.82, harmony: 'G4', emphasis: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.52, 2.8, 0.03) })
  .add('G5', 1.5, { vel: 0.86, accomp: [n('B3', 0.46, 2.0)] })
  .add('A5', 0.5, { vel: 0.82 })
  .add('B5', 1.0, { vel: 0.88, harmony: 'G4', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.6, 0.03) })
  .add('C6', 0.5, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.82 })
  .add('A5', 1.5, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.52, 2.7, 0.03) })
  .add('F#5', 0.5, { vel: 0.78 })
  .add('D5', 1.0, { vel: 0.8, accomp: [n('A3', 0.46, 1.9)] })
  .add('E5', 0.5, { vel: 0.78 })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('G5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.52, 2.9, 0.032) })

  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['E2', 'B2', 'G3'], 0.5, 2.6, 0.03) })
  .add('E5', 0.5, { vel: 0.78 })
  .add('D#5', 0.5, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.5, 2.7, 0.03) })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('D#5', 1.0, { vel: 0.8, accomp: [n('F#3', 0.46, 2.0)] })
  .add('B4', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['B2', 'F#3', 'B3'], 0.5, 2.8, 0.032) })

  // Theme A2: Answering phrase closing onto E minor home cadence
  .section('Theme A2')
  .add('E5', 1.0, { vel: 0.84, harmony: 'B4', emphasis: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.52, 2.8, 0.03) })
  .add('G5', 1.5, { vel: 0.86, accomp: [n('E3', 0.46, 2.0)] })
  .add('A5', 0.5, { vel: 0.84 })
  .add('B5', 1.0, { vel: 0.9, harmony: 'E5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3'], 0.54, 2.7, 0.03) })
  .add('C6', 0.5, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.84 })
  .add('A5', 1.5, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.52, 2.7, 0.03) })
  .add('F#5', 0.5, { vel: 0.78 })
  .add('D5', 1.0, { vel: 0.8, accomp: [n('A3', 0.46, 1.9)] })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('G5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3'], 0.52, 2.8, 0.03) })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.78 })
  .add('D#5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'D#4'], 0.52, 2.7, 0.03) })
  .add('C#5', 0.5, { vel: 0.76 })
  .add('D#5', 0.5, { vel: 0.78 })
  .add('E5', 2.5, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.54, 3.2, 0.034) })

  // Theme B: Radiant soaring vineyard chorus
  .section('Theme B')
  .add('D6', 1.5, { vel: 0.9, accomp: rolledChord(['G2', 'D3', 'B3', 'G4'], 0.56, 2.9, 0.028) })
  .add('D6', 0.5, { vel: 0.84 })
  .add('C6', 1.0, { vel: 0.86, accomp: [n('D4', 0.48, 2.0)] })
  .add('B5', 1.0, { vel: 0.88, harmony: 'G5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.56, 2.8, 0.028) })
  .add('A5', 1.5, { vel: 0.86 })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: [n('A3', 0.46, 1.9)] })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('G5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.54, 2.9, 0.03) })
  .add('E5', 1.0, { vel: 0.82, harmony: 'G4', emphasis: true })
  .add('E5', 0.5, { vel: 0.78 })
  .add('D#5', 0.5, { vel: 0.76 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.52, 2.7, 0.03) })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('D#5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('F#3', 0.48, 2.5)] })

  // Theme B2: Golden afternoon climax
  .section('Climax')
  .add('D6', 1.0, { vel: 0.92, harmony: 'G5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3', 'G4'], 0.58, 3.0, 0.028) })
  .add('D6', 0.5, { vel: 0.86 })
  .add('C6', 0.5, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: [n('D4', 0.5, 2.0)] })
  .add('A5', 1.0, { vel: 0.86, harmony: 'F#4', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.56, 2.8, 0.028) })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('D5', 1.0, { vel: 0.84, accomp: [n('A3', 0.48, 2.0)] })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.88, harmony: 'C5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.56, 2.8, 0.028) })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.7, 0.03) })
  .add('D#5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'D#4'], 0.52, 2.7, 0.03) })
  .add('E5', 2.5, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3'], 0.56, 3.3, 0.034) })

  // Coda: Gentle manor fireplace closing cadence
  .section('Coda')
  .add('B5', 1.0, { vel: 0.8, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.48, 2.8, 0.034) })
  .add('A5', 1.0, { vel: 0.76 })
  .add('G5', 1.0, { vel: 0.78, accomp: rolledChord(['C2', 'G2', 'E3'], 0.46, 2.7, 0.034) })
  .add('F#5', 1.0, { vel: 0.74 })
  .add('G5', 1.0, { vel: 0.76, accomp: rolledChord(['D2', 'A2', 'F#3'], 0.46, 2.7, 0.034) })
  .add('F#5', 1.0, { vel: 0.74 })
  .add('D#5', 1.0, { vel: 0.72, accomp: rolledChord(['B2', 'F#3', 'B3'], 0.46, 2.7, 0.034) })
  .add('E5', 3.0, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'B3', 'E4'], 0.5, 3.6, 0.04) })
  .build();

// ============================================================================
// 3. 蒲公英的国度 (A Day in Mondstadt / City of Wind) — 蒙德 · 风之城
// Key: F Major, airy sunlit pastoral breeze with buoyant waltz chords
// ============================================================================
const DANDELION_PROMISE_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Sunlit breeze over Mondstadt plaza
  .section('Intro')
  .add('C5', 1.0, { vel: 0.76, accomp: rolledChord(['F2', 'C3', 'A3'], 0.48, 2.6, 0.03) })
  .add('F5', 1.0, { vel: 0.8 })
  .add('G5', 1.0, { vel: 0.82, accomp: [n('C4', 0.44, 1.9)] })
  .add('A5', 1.5, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.48, 2.7, 0.03) })
  .add('G5', 0.5, { vel: 0.78 })
  .add('F5', 2.0, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F3', 'A3'], 0.48, 2.9, 0.032) })

  .add('D5', 1.0, { vel: 0.78, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.48, 2.6, 0.03) })
  .add('F5', 1.0, { vel: 0.8 })
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['C2', 'G2', 'E3'], 0.48, 2.6, 0.03) })
  .add('A5', 0.5, { vel: 0.8 })
  .add('G5', 0.5, { vel: 0.78 })
  .add('F5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.5, 3.0, 0.032) })

  // Theme A: Joyful pastoral Mondstadt daytime theme
  .section('Theme A')
  .add('C5', 1.0, { vel: 0.8, accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.6, 0.028) })
  .add('F5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.86, accomp: [n('C4', 0.46, 1.8)] })
  .add('A5', 1.0, { vel: 0.88, harmony: 'F5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.6, 0.028) })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.5, 2.6, 0.028) })
  .add('F5', 1.0, { vel: 0.8 })
  .add('D5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('F3', 0.46, 2.4)] })

  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.5, 2.6, 0.028) })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.8 })
  .add('F5', 1.0, { vel: 0.82, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.52, 2.6, 0.028) })
  .add('E5', 1.0, { vel: 0.78 })
  .add('F5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3'], 0.5, 2.6, 0.028) })
  .add('G5', 1.0, { vel: 0.84 })
  .add('C5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.5, 2.9, 0.03) })

  // Theme A2: Soaring windmill melody
  .section('Theme A2')
  .add('F5', 1.0, { vel: 0.84, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.54, 2.7, 0.028) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('C6', 1.0, { vel: 0.9, harmony: 'F5', emphasis: true, accomp: [n('A3', 0.48, 2.0)] })
  .add('Bb5', 1.0, { vel: 0.86, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.52, 2.6, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F5', 1.0, { vel: 0.84, accomp: [n('C4', 0.46, 1.9)] })
  .add('D5', 1.0, { vel: 0.8 })
  .add('C5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'C4'], 0.5, 2.8, 0.03) })

  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.52, 2.6, 0.028) })
  .add('F5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.5, 2.6, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.8, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.52, 2.6, 0.028) })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F5', 2.5, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.54, 3.1, 0.032) })

  // Bridge: Dandelion seeds lifted by Anemo winds
  .section('Bridge')
  .add('Bb5', 1.0, { vel: 0.88, harmony: 'D5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.8, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F5', 1.0, { vel: 0.84, accomp: rolledChord(['F2', 'C3', 'A3'], 0.52, 2.6, 0.028) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.52, 2.6, 0.028) })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F3'], 0.5, 2.8, 0.03) })

  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'Bb3', 'F4'], 0.54, 2.7, 0.028) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('Bb5', 1.0, { vel: 0.88, accomp: [n('D4', 0.48, 2.0)] })
  .add('C6', 1.0, { vel: 0.92, harmony: 'E5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.56, 2.9, 0.028) })
  .add('D6', 1.0, { vel: 0.9 })
  .add('C6', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.54, 3.0, 0.032) })

  // Climax: Joyous soaring chorus over Cider Lake
  .section('Climax')
  .add('C6', 1.0, { vel: 0.92, harmony: 'F5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'F4'], 0.58, 3.0, 0.026) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('C4', 0.5, 2.0)] })
  .add('G5', 1.0, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.9, harmony: 'D5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.56, 2.9, 0.028) })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.9, 0.03) })

  .add('F5', 1.0, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.54, 2.7, 0.028) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.56, 2.8, 0.028) })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('E3', 0.48, 2.0)] })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F5', 2.5, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.56, 3.2, 0.032) })

  // Coda: Dandelion fluff drifting into golden sky
  .section('Coda')
  .add('A5', 1.0, { vel: 0.78, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.48, 2.7, 0.034) })
  .add('G5', 1.0, { vel: 0.76 })
  .add('F5', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'C4'], 0.46, 2.7, 0.034) })
  .add('D5', 1.0, { vel: 0.74 })
  .add('C5', 1.0, { vel: 0.74, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.46, 2.7, 0.034) })
  .add('G5', 1.0, { vel: 0.76, accomp: [n('C3', 0.44, 2.1)] })
  .add('F5', 3.0, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'C4', 'F4'], 0.5, 3.6, 0.04) })
  .build();

// ============================================================================
// 4. 绀田日和 (Konda Village) — 稻妻 · 绀田村
// Key: C Major / A Minor Pentatonic, warm Japanese countryside twilight ballad
// ============================================================================
const KONDA_VILLAGE_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Gentle shamisen-tinged twilight chords
  .section('Intro')
  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.48, 2.8, 0.034) })
  .add('G5', 1.0, { vel: 0.78 })
  .add('A5', 1.0, { vel: 0.8, accomp: [n('E3', 0.44, 2.0)] })
  .add('G5', 0.5, { vel: 0.76 })
  .add('E5', 0.5, { vel: 0.74 })
  .add('D5', 2.0, { vel: 0.76, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'G3', 'A3'], 0.48, 3.0, 0.034) })

  .add('C5', 1.0, { vel: 0.76, accomp: rolledChord(['G2', 'D3', 'A3'], 0.48, 2.7, 0.032) })
  .add('D5', 1.0, { vel: 0.78 })
  .add('E5', 1.0, { vel: 0.8, accomp: [n('B3', 0.44, 2.0)] })
  .add('G5', 1.0, { vel: 0.82 })
  .add('E5', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.5, 3.0, 0.034) })

  // Theme A: Warm countryside sunset ballad
  .section('Theme A')
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['F2', 'C3', 'G3', 'A3'], 0.52, 2.8, 0.03) })
  .add('G5', 1.0, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.88, harmony: 'C5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.7, 0.03) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'G3'], 0.5, 2.7, 0.03) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('C5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.52, 2.9, 0.032) })

  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['D2', 'A2', 'E3', 'F3'], 0.52, 2.7, 0.03) })
  .add('E5', 0.5, { vel: 0.8 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('C4', 0.46, 2.0)] })
  .add('C6', 1.0, { vel: 0.9, harmony: 'E5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.54, 2.8, 0.03) })
  .add('A5', 1.0, { vel: 0.84 })
  .add('G5', 2.5, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.52, 3.1, 0.034) })

  // Theme A2: Poignant wistful leaps over rice paddies
  .section('Theme A2')
  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.54, 2.8, 0.028) })
  .add('C6', 1.0, { vel: 0.9 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.52, 2.8, 0.03) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'C4'], 0.52, 2.7, 0.03) })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('B3', 0.46, 2.5)] })

  .add('D5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.52, 2.7, 0.03) })
  .add('C5', 0.5, { vel: 0.78 })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'B3'], 0.52, 2.7, 0.03) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.8, accomp: [n('A3', 0.46, 2.0)] })
  .add('C5', 2.5, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'E3', 'G3'], 0.54, 3.2, 0.034) })

  // Bridge: Dusk lanterns lighting along the stone lane
  .section('Bridge')
  .add('A5', 1.0, { vel: 0.88, harmony: 'C5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.56, 2.9, 0.028) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.9, accomp: [n('G3', 0.48, 2.0)] })
  .add('D6', 1.0, { vel: 0.92, harmony: 'G5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'B3', 'F4'], 0.56, 2.9, 0.028) })
  .add('C6', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.54, 2.9, 0.03) })

  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.54, 2.8, 0.028) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.54, 2.8, 0.028) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('E5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.54, 2.8, 0.028) })
  .add('D5', 1.0, { vel: 0.82 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('B3', 0.48, 2.6)] })

  // Climax: Nostalgic twilight glow over Narukami hills
  .section('Climax')
  .add('C6', 1.0, { vel: 0.92, harmony: 'E5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.58, 3.0, 0.026) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'B3'], 0.56, 2.8, 0.028) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('E5', 1.0, { vel: 0.9, harmony: 'A4', emphasis: true, accomp: rolledChord(['A2', 'E3', 'C4', 'G4'], 0.58, 3.0, 0.026) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('C4', 0.48, 2.6)] })

  .add('D5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.54, 2.8, 0.028) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.54, 2.8, 0.028) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('D5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82 })
  .add('C5', 2.5, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.56, 3.3, 0.034) })

  // Coda: Fireflies settling over quiet eaves
  .section('Coda')
  .add('G5', 1.0, { vel: 0.78, accomp: rolledChord(['F2', 'C3', 'G3', 'A3'], 0.48, 2.8, 0.034) })
  .add('E5', 1.0, { vel: 0.76 })
  .add('D5', 1.0, { vel: 0.74, accomp: rolledChord(['E2', 'B2', 'G3'], 0.46, 2.7, 0.034) })
  .add('C5', 1.0, { vel: 0.74 })
  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'B3'], 0.46, 2.8, 0.034) })
  .add('G5', 1.0, { vel: 0.78 })
  .add('C6', 3.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3', 'G3'], 0.5, 3.6, 0.042) })
  .build();

// ============================================================================
// 5. 皎月云间之梦 (Moon in One's Cup / Jueyun Karst) — 璃月 · 绝云间
// Key: D Major / E Minor Pentatonic, dreamy cloud-sea piano & guzheng arpeggios
// ============================================================================
const MOON_IN_ONES_CUP_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Shimmering guzheng-style pentatonic cloud ripples
  .section('Intro')
  .add('F#5', 0.5, { vel: 0.76, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3'], 0.5, 2.9, 0.026) })
  .add('A5', 0.5, { vel: 0.78 })
  .add('B5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.78, accomp: [n('E4', 0.44, 2.0)] })
  .add('F#5', 1.0, { vel: 0.76 })
  .add('E5', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.5, 3.0, 0.03) })

  .add('D5', 0.5, { vel: 0.76, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.5, 2.8, 0.028) })
  .add('E5', 0.5, { vel: 0.78 })
  .add('F#5', 1.0, { vel: 0.82 })
  .add('A5', 1.0, { vel: 0.84, accomp: rolledChord(['A2', 'E3', 'B3'], 0.5, 2.7, 0.028) })
  .add('B5', 1.0, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.52, 3.1, 0.032) })

  // Theme A: Floating above Jueyun Karst stone spires
  .section('Theme A')
  .add('A5', 1.0, { vel: 0.84, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3'], 0.54, 2.8, 0.026) })
  .add('B5', 1.0, { vel: 0.86 })
  .add('D6', 1.0, { vel: 0.9, harmony: 'F#5', emphasis: true, accomp: [n('A3', 0.48, 2.2)] })
  .add('B5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.52, 2.8, 0.028) })
  .add('E5', 1.0, { vel: 0.82 })
  .add('D5', 2.0, { vel: 0.82, phraseEnd: true, accomp: [n('A3', 0.46, 2.5)] })

  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.52, 2.8, 0.028) })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('B5', 1.0, { vel: 0.86, accomp: [n('D4', 0.46, 2.0)] })
  .add('A5', 1.0, { vel: 0.88, harmony: 'E5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'B3', 'D4'], 0.54, 2.8, 0.028) })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('F#5', 2.5, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3'], 0.54, 3.1, 0.032) })

  // Theme A2: Celestial water-mirror arpeggio sweep
  .section('Theme A2')
  .add('D5', 0.5, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.54, 2.8, 0.026) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: [n('D4', 0.48, 2.0)] })
  .add('D6', 1.0, { vel: 0.92, harmony: 'F#5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'D4'], 0.56, 2.9, 0.026) })
  .add('E6', 1.0, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.54, 3.0, 0.03) })

  .add('B5', 1.0, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.52, 2.8, 0.028) })
  .add('A5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'B3', 'C#4'], 0.54, 2.8, 0.028) })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.82 })
  .add('D5', 2.5, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3'], 0.54, 3.2, 0.032) })

  // Bridge: Mist parting across the adepti abode
  .section('Bridge')
  .add('E5', 1.0, { vel: 0.86, harmony: 'B4', emphasis: true, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.56, 2.9, 0.026) })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.88, accomp: [n('G3', 0.48, 2.0)] })
  .add('D6', 1.0, { vel: 0.9, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.56, 2.9, 0.026) })
  .add('B5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('F#5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'A3'], 0.54, 2.9, 0.03) })

  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.54, 2.8, 0.026) })
  .add('B5', 0.5, { vel: 0.86 })
  .add('D6', 0.5, { vel: 0.88 })
  .add('E6', 1.0, { vel: 0.92, accomp: [n('A3', 0.5, 2.1)] })
  .add('F#6', 1.0, { vel: 0.94, harmony: 'A5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'B3', 'E4'], 0.58, 3.0, 0.026) })
  .add('E6', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.86 })
  .add('B5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'A3', 'C#4'], 0.54, 3.0, 0.03) })

  // Climax: Moon reflected in the cloud-sea chalice
  .section('Climax')
  .add('D6', 1.0, { vel: 0.94, harmony: 'F#5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3', 'A3'], 0.6, 3.1, 0.024) })
  .add('E6', 0.5, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.88, accomp: rolledChord(['B2', 'F#3', 'A3', 'D4'], 0.56, 2.8, 0.026) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('B5', 1.0, { vel: 0.92, harmony: 'D5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'A3', 'B3', 'D4'], 0.58, 3.0, 0.024) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('B3', 0.48, 2.6)] })

  .add('F#5', 0.5, { vel: 0.84, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.54, 2.8, 0.026) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('B5', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('B5', 1.0, { vel: 0.88, accomp: rolledChord(['A2', 'E3', 'B3', 'C#4'], 0.56, 2.8, 0.026) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('F#5', 1.0, { vel: 0.84 })
  .add('D5', 2.5, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3', 'A3'], 0.56, 3.3, 0.032) })

  // Coda: Ethereal high-mountain guzheng echoes
  .section('Coda')
  .add('A5', 0.5, { vel: 0.78, accomp: rolledChord(['G2', 'D3', 'A3'], 0.48, 2.8, 0.032) })
  .add('B5', 0.5, { vel: 0.8 })
  .add('A5', 1.0, { vel: 0.76 })
  .add('F#5', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'B3'], 0.46, 2.8, 0.032) })
  .add('E5', 1.0, { vel: 0.74 })
  .add('A5', 1.0, { vel: 0.76, accomp: [n('F#3', 0.44, 2.2)] })
  .add('D6', 3.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F#3', 'A3', 'D4'], 0.5, 3.6, 0.038) })
  .build();

// ============================================================================
// 6. 鹤观的挽歌 (Ruu's Melody / Tsurumi Lament) — 稻妻 · 阿瑠之歌
// Key: E Minor, crystal-clear bell/piano song over misty minor-9th harmonies
// ============================================================================
const TSURUMI_LAMENT_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Lonely starlit bell chime in the Tsurumi fog
  .section('Intro')
  .add('B5', 1.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.48, 2.9, 0.036) })
  .add('E5', 1.0, { vel: 0.74 })
  .add('F#5', 1.0, { vel: 0.76, accomp: [n('B3', 0.42, 2.0)] })
  .add('G5', 1.0, { vel: 0.78 })
  .add('F#5', 2.0, { vel: 0.76, phraseEnd: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.48, 3.0, 0.036) })

  .add('E5', 1.0, { vel: 0.76, accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.48, 2.8, 0.034) })
  .add('D5', 1.0, { vel: 0.74 })
  .add('B4', 1.0, { vel: 0.74, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.48, 2.8, 0.034) })
  .add('F#5', 1.0, { vel: 0.78 })
  .add('E5', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.5, 3.0, 0.036) })

  // Theme A: Ruu's heartbreakingly pure song
  .section('Theme A')
  .add('B4', 1.0, { vel: 0.8, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.52, 2.9, 0.032) })
  .add('E5', 1.0, { vel: 0.84 })
  .add('F#5', 1.0, { vel: 0.86, accomp: [n('B3', 0.46, 2.0)] })
  .add('G5', 1.0, { vel: 0.88, harmony: 'B4', emphasis: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.52, 2.8, 0.032) })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D5', 1.0, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'B3'], 0.5, 2.7, 0.032) })
  .add('B4', 2.0, { vel: 0.8, phraseEnd: true, accomp: [n('F#3', 0.46, 2.5)] })

  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.52, 2.8, 0.032) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: [n('E4', 0.46, 2.0)] })
  .add('B5', 1.0, { vel: 0.9, harmony: 'E5', emphasis: true, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.54, 2.8, 0.032) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F#5', 2.5, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['B2', 'F#3', 'B3', 'D#4'], 0.52, 3.2, 0.034) })

  // Theme A2: Song echoing across the sea of fog
  .section('Theme A2')
  .add('B4', 1.0, { vel: 0.82, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.54, 2.9, 0.03) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.88, accomp: [n('B3', 0.48, 2.0)] })
  .add('B5', 1.0, { vel: 0.9, harmony: 'G5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.54, 2.9, 0.03) })
  .add('A5', 1.0, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.52, 2.9, 0.032) })

  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['F#2', 'C3', 'A3'], 0.52, 2.8, 0.03) })
  .add('F#5', 0.5, { vel: 0.8 })
  .add('E5', 0.5, { vel: 0.8 })
  .add('D#5', 1.0, { vel: 0.82, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.54, 2.8, 0.03) })
  .add('E5', 0.5, { vel: 0.82 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('D#5', 1.0, { vel: 0.8 })
  .add('E5', 2.5, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.54, 3.2, 0.034) })

  // Bridge: Emotional swell — Thunderbirds & starlight remembrance
  .section('Bridge')
  .add('B5', 1.0, { vel: 0.9, harmony: 'E5', emphasis: true, accomp: rolledChord(['C2', 'G2', 'D3', 'E3', 'B3'], 0.58, 3.0, 0.028) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('B5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.56, 2.9, 0.028) })
  .add('G5', 1.0, { vel: 0.86 })
  .add('F#5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'A3', 'B3'], 0.56, 2.9, 0.028) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.88 })
  .add('B5', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'G3', 'D4'], 0.56, 3.0, 0.03) })

  .add('E6', 1.0, { vel: 0.94, harmony: 'G5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'B3', 'C4', 'G4'], 0.6, 3.1, 0.026) })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9, accomp: rolledChord(['F#2', 'C3', 'A3', 'E4'], 0.56, 2.9, 0.028) })
  .add('A5', 1.0, { vel: 0.88 })
  .add('G5', 0.5, { vel: 0.86, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.58, 2.9, 0.028) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 1.0, { vel: 0.84 })
  .add('F#5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('B3', 0.5, 2.7)] })

  // Climax: Tearful farewell beneath the crimson moon
  .section('Climax')
  .add('B5', 1.0, { vel: 0.94, harmony: 'E5', emphasis: true, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3', 'D4'], 0.6, 3.1, 0.026) })
  .add('E6', 1.0, { vel: 0.94 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('B5', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.58, 2.9, 0.028) })
  .add('A5', 1.0, { vel: 0.88 })
  .add('G5', 1.0, { vel: 0.9, harmony: 'C5', emphasis: true, accomp: rolledChord(['A2', 'E3', 'B3', 'C4'], 0.58, 3.0, 0.028) })
  .add('F#5', 1.0, { vel: 0.86 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('B3', 0.48, 2.6)] })

  .add('F#5', 1.0, { vel: 0.84, accomp: rolledChord(['B2', 'F#3', 'A3', 'D#4'], 0.56, 2.9, 0.028) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 0.5, { vel: 0.82 })
  .add('D#5', 1.0, { vel: 0.82 })
  .add('B4', 1.0, { vel: 0.8 })
  .add('E5', 2.5, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3', 'B3'], 0.56, 3.3, 0.034) })

  // Coda: Fragile high bell-box memory of Ruu's humming
  .section('Coda')
  .add('B5', 1.0, { vel: 0.76, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3'], 0.46, 2.8, 0.036) })
  .add('E6', 1.0, { vel: 0.78 })
  .add('F#6', 1.0, { vel: 0.8, accomp: [n('B3', 0.42, 2.1)] })
  .add('G6', 1.0, { vel: 0.82 })
  .add('F#6', 1.0, { vel: 0.76, accomp: rolledChord(['C2', 'G2', 'D3', 'E3'], 0.46, 2.9, 0.038) })
  .add('E6', 3.0, { vel: 0.8, phraseEnd: true, accomp: rolledChord(['E2', 'B2', 'F#3', 'G3', 'B3', 'E4'], 0.48, 3.7, 0.042) })
  .build();

// ============================================================================
// 7. 净善的遐想 (For Riddles, for Wonders / Nahida Theme) — 须弥 · 梦之树
// Key: D Minor / F Major, bittersweet fairytale piano waltz (music box -> climax)
// ============================================================================
const FOREST_OF_JNANA_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Crystalline music-box waltz in D minor
  .section('Intro')
  .add('A5', 1.0, { vel: 0.76, accomp: rolledChord(['D3', 'A3', 'E4'], 0.44, 2.6, 0.032) })
  .add('F5', 1.0, { vel: 0.74 })
  .add('G5', 1.0, { vel: 0.76, accomp: [n('F4', 0.4, 1.8)] })
  .add('A5', 1.0, { vel: 0.8, accomp: rolledChord(['Bb2', 'F3', 'C4', 'D4'], 0.46, 2.7, 0.032) })
  .add('D6', 1.0, { vel: 0.84 })
  .add('C6', 1.0, { vel: 0.8 })
  .add('Bb5', 0.5, { vel: 0.76, accomp: rolledChord(['G2', 'D3', 'A3', 'Bb3'], 0.46, 2.6, 0.03) })
  .add('A5', 0.5, { vel: 0.76 })
  .add('G5', 2.0, { vel: 0.78, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.48, 2.9, 0.032) })

  // Theme A: Tender fairytale waltz dedicated to Lesser Lord Kusanali
  .section('Theme A')
  .add('F5', 1.0, { vel: 0.82, accomp: rolledChord(['D2', 'A2', 'E3', 'F3'], 0.52, 2.7, 0.028) })
  .add('G5', 0.5, { vel: 0.8 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('D6', 1.0, { vel: 0.88, accomp: [n('A3', 0.46, 1.9)] })
  .add('C6', 1.0, { vel: 0.88, harmony: 'F5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'C4', 'D4'], 0.54, 2.7, 0.028) })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 1.0, { vel: 0.82, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.52, 2.6, 0.028) })
  .add('A5', 0.5, { vel: 0.82 })
  .add('G5', 0.5, { vel: 0.8 })
  .add('E5', 2.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.52, 2.9, 0.03) })

  .add('F5', 1.0, { vel: 0.82, accomp: rolledChord(['Bb2', 'F3', 'C4', 'D4'], 0.52, 2.7, 0.028) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 1.0, { vel: 0.88, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.54, 2.7, 0.028) })
  .add('A5', 1.0, { vel: 0.88, harmony: 'F5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.54, 2.8, 0.028) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F5', 0.5, { vel: 0.8 })
  .add('E5', 1.0, { vel: 0.82, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.52, 2.7, 0.028) })
  .add('D5', 2.0, { vel: 0.84, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F3'], 0.54, 3.0, 0.032) })

  // Theme B: Bittersweet F-major dream-tree waltz bloom
  .section('Theme B')
  .add('C6', 1.0, { vel: 0.88, harmony: 'E5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'E4'], 0.56, 2.8, 0.026) })
  .add('D6', 0.5, { vel: 0.86 })
  .add('C6', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: [n('C4', 0.48, 1.9)] })
  .add('G5', 0.5, { vel: 0.82, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.54, 2.7, 0.026) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 1.0, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.54, 2.8, 0.026) })
  .add('F5', 2.0, { vel: 0.84, phraseEnd: true, accomp: [n('A3', 0.48, 2.5)] })

  .add('G5', 1.0, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'Bb3', 'F4'], 0.54, 2.8, 0.026) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.56, 2.8, 0.026) })
  .add('D6', 1.0, { vel: 0.92, harmony: 'F5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'C4', 'D4'], 0.58, 2.9, 0.026) })
  .add('E6', 0.5, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 1.0, { vel: 0.88, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.56, 2.8, 0.026) })
  .add('A5', 2.0, { vel: 0.88, phraseEnd: true, accomp: [n('E4', 0.5, 2.6)] })

  // Development: Swirling emerald fireflies & shimmering waltz runs
  .section('Development')
  .add('A5', 0.5, { vel: 0.84, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.6, 0.024) })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('E6', 1.0, { vel: 0.92, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.56, 2.8, 0.024) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.56, 2.8, 0.024) })
  .add('F5', 1.0, { vel: 0.84 })
  .add('G5', 1.0, { vel: 0.88, harmony: 'Bb4', emphasis: true, accomp: rolledChord(['G2', 'D3', 'Bb3', 'F4'], 0.56, 2.8, 0.026) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.56, 2.8, 0.026) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.82 })
  .add('E5', 2.0, { vel: 0.86, phraseEnd: true, accomp: [n('C#4', 0.48, 2.6)] })

  // Climax: Luminous sweeping finale of wisdom and farewell
  .section('Climax')
  .add('D6', 1.0, { vel: 0.94, harmony: 'F5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'C4', 'D4', 'A4'], 0.62, 3.1, 0.022) })
  .add('E6', 0.5, { vel: 0.92 })
  .add('F6', 0.5, { vel: 0.94 })
  .add('E6', 1.0, { vel: 0.92, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3', 'G4'], 0.6, 3.0, 0.024) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('A5', 1.0, { vel: 0.9, accomp: rolledChord(['D2', 'A2', 'F3', 'C4'], 0.58, 2.9, 0.024) })
  .add('C6', 1.0, { vel: 0.92, harmony: 'E5', emphasis: true, accomp: [n('F4', 0.52, 2.2)] })
  .add('Bb5', 1.0, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'Bb3', 'F4'], 0.58, 2.9, 0.024) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['A2', 'E3', 'G3', 'C#4'], 0.58, 3.0, 0.028) })

  .add('D6', 1.0, { vel: 0.94, harmony: 'F5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'D4', 'A4'], 0.6, 3.0, 0.024) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['C2', 'G2', 'E3', 'Bb3'], 0.58, 2.9, 0.024) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 1.0, { vel: 0.86, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.56, 2.9, 0.026) })
  .add('F5', 0.5, { vel: 0.84 })
  .add('E5', 0.5, { vel: 0.82 })
  .add('D5', 2.5, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F3', 'A3'], 0.58, 3.3, 0.032) })

  // Coda: Gentle music-box whisper returning to dream
  .section('Coda')
  .add('A5', 1.0, { vel: 0.78, accomp: rolledChord(['D3', 'A3', 'E4'], 0.46, 2.7, 0.034) })
  .add('F5', 1.0, { vel: 0.76 })
  .add('G5', 1.0, { vel: 0.76, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.46, 2.7, 0.034) })
  .add('A5', 1.0, { vel: 0.8 })
  .add('D6', 1.0, { vel: 0.8, accomp: rolledChord(['A2', 'E3', 'C#4'], 0.46, 2.8, 0.034) })
  .add('C6', 0.5, { vel: 0.76 })
  .add('A5', 0.5, { vel: 0.74 })
  .add('D6', 3.0, { vel: 0.82, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'E3', 'F3', 'A3', 'D4'], 0.5, 3.6, 0.04) })
  .build();

// ============================================================================
// 8. 白露与黑潮的诗篇 (Fontaine Court Waltz) — 枫丹 · 枫丹廷
// Key: G Minor / Bb Major, sparkling French neoclassical court waltz finale
// ============================================================================
const FONTAINE_WALTZ_SCORE: RawMusicEvent[] = new ScoreBuilder()
  // Intro: Sparkling ornate court waltz curtain-raiser in G minor
  .section('Intro')
  .add('D5', 0.5, { vel: 0.8, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.52, 2.4, 0.022) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.84, accomp: [n('D4', 0.46, 1.7)] })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F#5', 1.0, { vel: 0.86, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.54, 2.6, 0.024) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('D6', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'A3', 'Bb3'], 0.56, 2.8, 0.026) })

  // Theme A: Elegant French neoclassical court waltz
  .section('Theme A')
  .add('D6', 1.0, { vel: 0.9, harmony: 'G5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'Bb3', 'D4'], 0.56, 2.6, 0.022) })
  .add('C6', 0.5, { vel: 0.84 })
  .add('Bb5', 0.5, { vel: 0.84 })
  .add('A5', 1.0, { vel: 0.86, accomp: rolledChord(['C2', 'G2', 'Eb3', 'Bb3'], 0.54, 2.6, 0.022) })
  .add('G5', 0.5, { vel: 0.82 })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 1.0, { vel: 0.88, accomp: rolledChord(['F2', 'C3', 'A3', 'Eb4'], 0.54, 2.6, 0.022) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('G5', 0.5, { vel: 0.82 })
  .add('F5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.54, 2.8, 0.026) })

  .add('G5', 0.5, { vel: 0.84, accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'D4'], 0.54, 2.6, 0.022) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.9 })
  .add('Bb5', 1.0, { vel: 0.88, accomp: rolledChord(['C2', 'G2', 'Eb3', 'A3'], 0.54, 2.6, 0.022) })
  .add('A5', 1.0, { vel: 0.88, harmony: 'D5', emphasis: true, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.56, 2.7, 0.022) })
  .add('G5', 0.5, { vel: 0.84 })
  .add('F#5', 0.5, { vel: 0.84 })
  .add('G5', 2.0, { vel: 0.88, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'Bb3', 'D4'], 0.56, 2.9, 0.026) })

  // Theme B: Radiant Bb Major Palais Mermonia promenade
  .section('Theme B')
  .add('F5', 0.5, { vel: 0.84, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.56, 2.6, 0.022) })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 1.0, { vel: 0.88, accomp: rolledChord(['F2', 'C3', 'A3', 'Eb4'], 0.56, 2.6, 0.022) })
  .add('Bb5', 1.0, { vel: 0.9, harmony: 'D5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'Bb3', 'F4'], 0.56, 2.7, 0.022) })
  .add('A5', 0.5, { vel: 0.84 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('C6', 1.0, { vel: 0.88, accomp: rolledChord(['C2', 'G2', 'Eb3', 'Bb3'], 0.54, 2.6, 0.022) })
  .add('F5', 2.0, { vel: 0.86, phraseEnd: true, accomp: rolledChord(['F2', 'C3', 'A3', 'C4'], 0.56, 2.8, 0.026) })

  .add('D6', 1.0, { vel: 0.92, harmony: 'F5', emphasis: true, accomp: rolledChord(['Bb2', 'F3', 'D4', 'F4'], 0.58, 2.8, 0.022) })
  .add('Eb6', 0.5, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.88, accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'D4'], 0.56, 2.7, 0.022) })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 1.0, { vel: 0.88, accomp: rolledChord(['F2', 'C3', 'A3', 'Eb4'], 0.56, 2.7, 0.022) })
  .add('C6', 0.5, { vel: 0.88 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('Bb5', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['Bb2', 'F3', 'D4'], 0.58, 2.9, 0.026) })

  // Virtuoso Run: Brisk clockwork fountains & cascading baroque runs
  .section('Virtuoso')
  .add('D6', 0.5, { vel: 0.88, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.56, 2.5, 0.02) })
  .add('C6', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.86 })
  .add('G5', 0.5, { vel: 0.84, accomp: rolledChord(['C2', 'G2', 'Eb3', 'Bb3'], 0.56, 2.5, 0.02) })
  .add('A5', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.9 })
  .add('D6', 1.0, { vel: 0.92, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.58, 2.7, 0.022) })
  .add('F#5', 1.0, { vel: 0.88 })
  .add('A5', 1.0, { vel: 0.9, harmony: 'D5', emphasis: true, accomp: [n('C4', 0.5, 2.0)] })
  .add('D6', 1.0, { vel: 0.92 })

  .add('Eb6', 0.5, { vel: 0.92, accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'D4'], 0.58, 2.6, 0.02) })
  .add('D6', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 0.5, { vel: 0.86 })
  .add('A5', 0.5, { vel: 0.86, accomp: rolledChord(['A2', 'Eb3', 'G3', 'C4'], 0.58, 2.6, 0.02) })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.9 })
  .add('D6', 0.5, { vel: 0.92 })
  .add('C6', 1.0, { vel: 0.9, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.58, 2.7, 0.022) })
  .add('A5', 1.0, { vel: 0.88 })
  .add('F#5', 2.0, { vel: 0.9, phraseEnd: true, accomp: rolledChord(['D2', 'A2', 'D3', 'F#3'], 0.58, 2.9, 0.026) })

  // Grand Finale: Theatrical Opera Epiclese double-chord climax
  .section('Climax')
  .add('G6', 1.0, { vel: 0.96, harmony: 'Bb5', emphasis: true, accomp: rolledChord(['G2', 'D3', 'Bb3', 'D4', 'G4'], 0.64, 3.0, 0.02) })
  .add('F6', 0.5, { vel: 0.92 })
  .add('Eb6', 0.5, { vel: 0.9 })
  .add('D6', 1.0, { vel: 0.92, accomp: rolledChord(['C2', 'G2', 'Eb3', 'Bb3', 'G4'], 0.6, 2.8, 0.022) })
  .add('C6', 1.0, { vel: 0.9 })
  .add('D6', 1.0, { vel: 0.94, harmony: 'F5', emphasis: true, accomp: rolledChord(['F2', 'C3', 'A3', 'Eb4', 'F4'], 0.62, 2.9, 0.02) })
  .add('C6', 0.5, { vel: 0.9 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('D6', 2.0, { vel: 0.92, phraseEnd: true, accomp: rolledChord(['Bb2', 'F3', 'D4', 'F4'], 0.6, 2.9, 0.024) })

  .add('Eb6', 1.0, { vel: 0.94, harmony: 'G5', emphasis: true, accomp: rolledChord(['Eb2', 'Bb2', 'G3', 'D4'], 0.62, 2.9, 0.022) })
  .add('D6', 0.5, { vel: 0.9 })
  .add('C6', 0.5, { vel: 0.88 })
  .add('Bb5', 1.0, { vel: 0.9, accomp: rolledChord(['C2', 'G2', 'Eb3', 'A3'], 0.58, 2.8, 0.022) })
  .add('A5', 1.0, { vel: 0.9, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.6, 2.8, 0.022) })
  .add('F#5', 1.0, { vel: 0.92, harmony: 'D5', emphasis: true, accomp: [n('A3', 0.52, 2.1)] })
  .add('A5', 0.5, { vel: 0.88 })
  .add('C6', 0.5, { vel: 0.9 })
  .add('Bb5', 2.0, { vel: 0.92, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'Bb3', 'D4'], 0.6, 3.0, 0.026) })

  // Coda: Sparkling theatrical flourish and grand bow
  .section('Coda')
  .add('D5', 0.5, { vel: 0.84, accomp: rolledChord(['G2', 'D3', 'Bb3'], 0.54, 2.6, 0.022) })
  .add('G5', 0.5, { vel: 0.86 })
  .add('Bb5', 0.5, { vel: 0.88 })
  .add('D6', 0.5, { vel: 0.9 })
  .add('F#6', 1.0, { vel: 0.92, accomp: rolledChord(['D2', 'A2', 'F#3', 'C4'], 0.58, 2.8, 0.024) })
  .add('D6', 1.0, { vel: 0.9, harmony: 'F#5', emphasis: true, accomp: [n('A3', 0.52, 2.2)] })
  .add('G6', 3.0, { vel: 0.96, phraseEnd: true, accomp: rolledChord(['G2', 'D3', 'G3', 'Bb3', 'D4', 'G4'], 0.62, 3.6, 0.032) })
  .build();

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
    previewRange: { startBeat: 12.5, endBeat: 30.5 },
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
    bpm: 80,
    baseBeatsPerSecond: 2.5,
    difficulty: 'easy',
    difficultyLabel: '暖阳民谣',
    previewRange: { startBeat: 8, endBeat: 26 },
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
    bpm: 84,
    baseBeatsPerSecond: 2.55,
    difficulty: 'easy',
    difficultyLabel: '清风牧歌',
    previewRange: { startBeat: 13, endBeat: 31 },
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
    bpm: 82,
    baseBeatsPerSecond: 2.6,
    difficulty: 'medium',
    difficultyLabel: '乡间暮色',
    previewRange: { startBeat: 12, endBeat: 30 },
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
    bpm: 84,
    baseBeatsPerSecond: 2.65,
    difficulty: 'medium',
    difficultyLabel: '云海仙音',
    previewRange: { startBeat: 12, endBeat: 30 },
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
    bpm: 78,
    baseBeatsPerSecond: 2.6,
    difficulty: 'medium',
    difficultyLabel: '雾海星吟',
    previewRange: { startBeat: 12, endBeat: 30 },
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
    bpm: 90,
    baseBeatsPerSecond: 2.8,
    difficulty: 'hard',
    difficultyLabel: '童话梦境',
    previewRange: { startBeat: 9, endBeat: 29 },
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
    bpm: 108,
    baseBeatsPerSecond: 3.05,
    difficulty: 'hard',
    difficultyLabel: '终极华章',
    previewRange: { startBeat: 7, endBeat: 27 },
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
