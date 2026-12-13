import type { PianoNoteSpec, RawMusicEvent, TileType } from '../types/game';

/**
 * ============================================================================
 * 曲目节奏切分与乐句归并算法 (Musical Phrase-Folding Rhythm Segmentation)
 * ============================================================================
 *
 * 以「原曲音乐美感 + 钢琴块 2 均匀修长视觉」为核心准则：
 *
 * 1. 不强行把每一个十六分装饰音/快音符都塞进单独一个方块：
 *    - 凡是间距小于 1.0 拍的快速经过音、十六分音符跑动或弱起装饰音，
 *      会自动归并到前一个主拍音块内，并保留精确的相对拍点延迟 `delayBeats`；
 *    - 玩家点击这一个标准修长黑块时，引擎会按当前实时速率自动顺滑奏出完整的连音/花音，
 *      100% 保留原曲流畅美感，同时彻底消灭丑陋的「半高小方块」与「50% 错位重叠」！
 * 2. 统一优雅的视觉比例：
 *    - 所有短块（`single`）与双键（`double`）高度严格统一为标准 `1.0`；
 *    - 长块（`hold`）高度为 `2.0 ~ 3.5` 且严格 `<= ioi`；
 *    - 数学保证任意相邻两块满足 `tile[i].beat + tile[i].durationBeats <= tile[i+1].beat`（0 纵向重叠）。
 */

export interface RhythmSegmentOptions {
  /** Onset quantization resolution in score beats (default: 0.5) */
  gridQuantum?: number;
  /** Minimum spacing between consecutive physical tiles in beats (default: 1.0) */
  minTileSpacing?: number;
  /** Minimum musical sustain in score beats to qualify as a long hold tile (default: 1.6) */
  minHoldScoreDuration?: number;
  /** Alias for minHoldScoreDuration */
  minHoldDuration?: number;
  /** Maximum visual hold length in beats (default: 3.5) */
  maxHoldGridUnits?: number;
  /** Alias for maxHoldGridUnits */
  maxHoldDuration?: number;
  /** Whether to emit simultaneous double tiles on emphasized chords (default: true) */
  enableDoubles?: boolean;
  /** Clean musical breath at the end of each loop in beats (default: 0.5) */
  loopTailBeats?: number;
}

export interface SegmentedRhythmEvent {
  /** Exact musical onset position of this physical tile in score beats (>= 0) */
  beat: number;
  /** Same as beat */
  rawBeat: number;
  /** Uniform playable tile length: ALWAYS 1.0 for short/double; 2.0..3.5 for hold */
  durationBeats: number;
  /** Distance to next physical tile in score beats (guaranteed >= 1.0) */
  ioi: number;
  /** Classified tile type */
  type: TileType;
  /** Primary anchor melody pitch & MIDI number */
  melodyPitch: string;
  melodyMidi: number;
  /** Secondary harmony pitch for double tiles */
  harmonyPitch?: string;
  harmonyMidi?: number;
  /** Full note payload (may include folded sub-beat ornamental notes with `delayBeats`!) */
  notes: PianoNoteSpec[];
  /** Left-hand harmony+accompaniment payload for double tiles */
  doubleLeftNotes?: PianoNoteSpec[];
  /** Right-hand melody (+ any folded ornament) payload for double tiles */
  doubleRightNotes?: PianoNoteSpec[];
  phraseEnd: boolean;
  emphasis: boolean;
  section?: string;
}

export interface RhythmSegmentationResult {
  events: SegmentedRhythmEvent[];
  /** Unified musical beat scale (1.0 = 1 standard tile height) */
  gridUnit: number;
  /** Total span in score beats */
  totalScoreBeats: number;
  /** Total span in playable beats */
  totalGridBeats: number;
  /** Number of detected musical phrases */
  phraseCount: number;
  /** Average physical tile onsets per score beat */
  notesPerScoreBeat: number;
}

const NOTE_BASE_SEMITONES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const SEMITONE_NAMES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

export function pitchToMidi(pitch: string): number {
  const match = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(pitch.trim());
  if (!match) {
    throw new Error(`Invalid pitch notation: "${pitch}"`);
  }
  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = Number.parseInt(match[3], 10);
  const base = NOTE_BASE_SEMITONES[letter];
  const accOffset = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (octave + 1) * 12 + base + accOffset;
}

export function midiToPitch(midi: number): string {
  const clamped = Math.max(0, Math.min(127, Math.round(midi)));
  const octave = Math.floor(clamped / 12) - 1;
  const noteName = SEMITONE_NAMES[clamped % 12];
  return `${noteName}${octave}`;
}

function snapToStep(value: number, step: number): number {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function buildNoteSpec(
  pitch: string,
  velocity: number,
  durationSec: number,
  delayBeats?: number
): PianoNoteSpec {
  return delayBeats && delayBeats > 0
    ? { pitch, velocity, duration: durationSec, delayBeats }
    : { pitch, velocity, duration: durationSec };
}

interface NormalizedOnset {
  rawBeat: number;
  rawDuration: number;
  melodyPitch: string;
  melodyMidi: number;
  harmonyPitch?: string;
  harmonyMidi?: number;
  accompaniment: PianoNoteSpec[];
  velocity: number;
  phraseEnd: boolean;
  emphasis: boolean;
  section?: string;
}

interface FoldedTileCluster {
  anchor: NormalizedOnset;
  /** Sub-beat ornamental/passing events folded into this physical tile with `delayBeats > 0` */
  foldedOrnaments: Array<{
    offsetBeats: number;
    onset: NormalizedOnset;
  }>;
  effectiveDuration: number;
}

/**
 * Step 1: Quantize raw onset beats and fold simultaneous duplicate-beat events into chords.
 */
function normalizeAndFoldOnsets(
  rawEvents: readonly RawMusicEvent[],
  gridQuantum: number
): NormalizedOnset[] {
  const indexed = rawEvents.map((ev, idx) => ({
    idx,
    snappedBeat: Math.max(0, snapToStep(ev.beat, gridQuantum)),
    ev,
  }));

  indexed.sort((a, b) => a.snappedBeat - b.snappedBeat || a.idx - b.idx);

  const grouped: NormalizedOnset[] = [];

  for (const item of indexed) {
    const { snappedBeat, ev } = item;
    const midi = pitchToMidi(ev.melodyPitch);
    const vel = clamp(ev.velocity ?? 0.8, 0.2, 1.0);
    const dur = Math.max(gridQuantum, ev.durationBeats);
    const acc = ev.accompaniment ? ev.accompaniment.map((n) => ({ ...n })) : [];

    const prev = grouped[grouped.length - 1];
    if (prev && Math.abs(prev.rawBeat - snappedBeat) < 1e-6) {
      if (midi > prev.melodyMidi) {
        if (!prev.harmonyPitch) {
          prev.harmonyPitch = prev.melodyPitch;
          prev.harmonyMidi = prev.melodyMidi;
        } else {
          prev.accompaniment.push(buildNoteSpec(prev.melodyPitch, prev.velocity * 0.82, 1.5));
        }
        prev.melodyPitch = ev.melodyPitch;
        prev.melodyMidi = midi;
        prev.velocity = Math.max(prev.velocity, vel);
      } else if (midi < prev.melodyMidi) {
        if (!prev.harmonyPitch || midi > (prev.harmonyMidi ?? -1)) {
          if (prev.harmonyPitch) {
            prev.accompaniment.push(buildNoteSpec(prev.harmonyPitch, prev.velocity * 0.78, 1.5));
          }
          prev.harmonyPitch = ev.melodyPitch;
          prev.harmonyMidi = midi;
        } else {
          prev.accompaniment.push(buildNoteSpec(ev.melodyPitch, vel * 0.8, 1.5));
        }
      }

      if (ev.harmonyPitch) {
        const hMidi = pitchToMidi(ev.harmonyPitch);
        if (!prev.harmonyPitch && hMidi !== prev.melodyMidi) {
          prev.harmonyPitch = ev.harmonyPitch;
          prev.harmonyMidi = hMidi;
        } else if (hMidi !== prev.melodyMidi && hMidi !== prev.harmonyMidi) {
          prev.accompaniment.push(buildNoteSpec(ev.harmonyPitch, vel * 0.78, 1.6));
        }
      }

      prev.accompaniment.push(...acc);
      prev.rawDuration = Math.max(prev.rawDuration, dur);
      prev.phraseEnd = prev.phraseEnd || Boolean(ev.phraseEnd);
      prev.emphasis = prev.emphasis || Boolean(ev.emphasis);
      if (ev.section && !prev.section) prev.section = ev.section;
    } else {
      const hMidi = ev.harmonyPitch ? pitchToMidi(ev.harmonyPitch) : undefined;
      grouped.push({
        rawBeat: snappedBeat,
        rawDuration: dur,
        melodyPitch: ev.melodyPitch,
        melodyMidi: midi,
        harmonyPitch: hMidi !== undefined && hMidi !== midi ? ev.harmonyPitch : undefined,
        harmonyMidi: hMidi !== undefined && hMidi !== midi ? hMidi : undefined,
        accompaniment: acc,
        velocity: vel,
        phraseEnd: Boolean(ev.phraseEnd),
        emphasis: Boolean(ev.emphasis),
        section: ev.section,
      });
    }
  }

  return grouped;
}

/**
 * Step 2: Musical Phrase Folding —
 * Never force sub-beat rapid 16th/ornamental notes (< minTileSpacing) into ugly half-height squares!
 * Fold sub-beat notes cleanly into their preceding anchor tile with exact `delayBeats` so every
 * physical tile stays a sleek uniform 1.0 rectangle while the full musical phrase sings gracefully.
 */
function foldRapidSubBeatsIntoPhrases(
  onsets: NormalizedOnset[],
  minTileSpacing: number
): FoldedTileCluster[] {
  const clusters: FoldedTileCluster[] = [];

  for (let i = 0; i < onsets.length; i++) {
    const cur = onsets[i];
    const lastCluster = clusters[clusters.length - 1];

    if (lastCluster && cur.rawBeat - lastCluster.anchor.rawBeat < minTileSpacing - 1e-4) {
      // Fold this rapid sub-beat note into the preceding physical tile as a timed ornament!
      const offsetBeats = Math.max(0.125, cur.rawBeat - lastCluster.anchor.rawBeat);
      lastCluster.foldedOrnaments.push({ offsetBeats, onset: cur });
      lastCluster.effectiveDuration = Math.max(
        lastCluster.effectiveDuration,
        offsetBeats + cur.rawDuration
      );
      if (cur.phraseEnd) {
        lastCluster.anchor.phraseEnd = true;
      }
    } else {
      clusters.push({
        anchor: cur,
        foldedOrnaments: [],
        effectiveDuration: cur.rawDuration,
      });
    }
  }

  return clusters;
}

/**
 * Full Musical Phrase-Folding Rhythm Segmentation Pipeline:
 * - Uniform 1.0 height for ALL short/double tiles (no stubby 0.5 squares!)
 * - Expressive 2.0..3.5 height for long hold tiles (strictly <= ioi!)
 * - Rapid 16th-note runs & ornaments gracefully folded with live tempo-locked `delayBeats`!
 */
export function segmentMusicRhythm(
  rawEvents: readonly RawMusicEvent[],
  options: RhythmSegmentOptions = {}
): RhythmSegmentationResult {
  const gridQuantum = options.gridQuantum ?? 0.5;
  const minTileSpacing = Math.max(1.0, options.minTileSpacing ?? 1.0);
  const minHoldScoreDuration = options.minHoldScoreDuration ?? options.minHoldDuration ?? 1.6;
  const maxHoldDuration = options.maxHoldDuration ?? options.maxHoldGridUnits ?? 3.5;
  const enableDoubles = options.enableDoubles ?? true;

  if (rawEvents.length === 0) {
    return {
      events: [],
      gridUnit: 1.0,
      totalScoreBeats: 4,
      totalGridBeats: 4,
      phraseCount: 0,
      notesPerScoreBeat: 1,
    };
  }

  const onsets = normalizeAndFoldOnsets(rawEvents, gridQuantum);
  const clusters = foldRapidSubBeatsIntoPhrases(onsets, minTileSpacing);

  const segmented: SegmentedRhythmEvent[] = [];
  let phraseCount = 1;
  let prevWasDouble = false;

  for (let i = 0; i < clusters.length; i++) {
    const cluster = clusters[i];
    const cur = cluster.anchor;
    const nextCluster = clusters[i + 1];

    const ioi = nextCluster
      ? Math.max(minTileSpacing, nextCluster.anchor.rawBeat - cur.rawBeat)
      : Math.max(cluster.effectiveDuration, 1.5);
    const prevIoi =
      i > 0 ? Math.max(minTileSpacing, cur.rawBeat - clusters[i - 1].anchor.rawBeat) : 99;

    const sectionChanged = Boolean(
      nextCluster &&
        cur.section &&
        nextCluster.anchor.section &&
        cur.section !== nextCluster.anchor.section
    );
    const isPhraseBoundary = cur.phraseEnd || ioi >= 2.0 || sectionChanged;
    if (isPhraseBoundary && nextCluster) {
      phraseCount++;
    }

    // ---- Automatic Classification: Hold (长块) vs Double (双键) vs Single (短块) ----
    // Hold only when this tile is genuinely sustained (no rapid ornaments turning it into a run)
    const isCleanSustain = cluster.foldedOrnaments.length === 0;
    const qualifiesForHold =
      isCleanSustain &&
      ioi >= 2.0 &&
      ((cur.rawDuration >= minHoldScoreDuration && ioi >= 2.0) ||
        (cur.phraseEnd && cur.rawDuration >= 1.5 && ioi >= 2.0));

    const qualifiesForDouble =
      enableDoubles &&
      !qualifiesForHold &&
      i > 0 &&
      Boolean(cur.harmonyPitch) &&
      cur.emphasis &&
      !prevWasDouble &&
      ioi >= 1.0 &&
      prevIoi >= 1.0;

    let type: TileType = 'single';
    let durationBeats = 1.0; // Strictly uniform 1.0 for ALL short & double tiles!

    if (qualifiesForHold) {
      type = 'hold';
      const rawHold = Math.min(cur.rawDuration, ioi, maxHoldDuration);
      durationBeats = Math.min(ioi, Math.max(2.0, Math.floor(rawHold * 2) / 2));
    } else if (qualifiesForDouble) {
      type = 'double';
      durationBeats = 1.0;
    } else {
      type = 'single';
      durationBeats = 1.0;
    }

    prevWasDouble = type === 'double';

    // Build musical audio payloads (anchor melody + harmony + accompaniment + folded sub-beat notes)
    const melodyDurSec =
      type === 'hold'
        ? clamp(cur.rawDuration * 0.82, 1.4, 2.8)
        : clamp(cur.rawDuration * 0.68 + 0.48, 0.78, 1.85);

    const melodyNote = buildNoteSpec(cur.melodyPitch, cur.velocity, melodyDurSec);
    const foldedNotes: PianoNoteSpec[] = [];

    for (const orn of cluster.foldedOrnaments) {
      const ornDur = clamp(orn.onset.rawDuration * 0.68 + 0.42, 0.65, 1.5);
      foldedNotes.push(
        buildNoteSpec(orn.onset.melodyPitch, orn.onset.velocity * 0.94, ornDur, orn.offsetBeats)
      );
      if (orn.onset.harmonyPitch) {
        foldedNotes.push(
          buildNoteSpec(
            orn.onset.harmonyPitch,
            orn.onset.velocity * 0.72,
            ornDur,
            orn.offsetBeats
          )
        );
      }
      for (const acc of orn.onset.accompaniment) {
        foldedNotes.push({
          ...acc,
          velocity: Math.min(acc.velocity ?? 0.52, orn.onset.velocity * 0.62),
          delayBeats: (acc.delayBeats ?? 0) + orn.offsetBeats,
        });
      }
    }

    const allNotes: PianoNoteSpec[] = [melodyNote];
    if (cur.harmonyPitch) {
      allNotes.push(buildNoteSpec(cur.harmonyPitch, cur.velocity * 0.84, melodyDurSec));
    }
    allNotes.push(...cur.accompaniment);
    allNotes.push(...foldedNotes);

    let doubleLeftNotes: PianoNoteSpec[] | undefined;
    let doubleRightNotes: PianoNoteSpec[] | undefined;
    if (type === 'double' && cur.harmonyPitch) {
      doubleLeftNotes = [
        buildNoteSpec(cur.harmonyPitch, cur.velocity * 0.88, melodyDurSec),
        ...cur.accompaniment,
      ];
      doubleRightNotes = [melodyNote, ...foldedNotes];
    }

    segmented.push({
      beat: cur.rawBeat,
      rawBeat: cur.rawBeat,
      durationBeats,
      ioi,
      type,
      melodyPitch: cur.melodyPitch,
      melodyMidi: cur.melodyMidi,
      harmonyPitch: cur.harmonyPitch,
      harmonyMidi: cur.harmonyMidi,
      notes: allNotes,
      doubleLeftNotes,
      doubleRightNotes,
      phraseEnd: cur.phraseEnd,
      emphasis: cur.emphasis,
      section: cur.section,
    });
  }

  const lastSeg = segmented[segmented.length - 1];
  // Tight 0.5-beat seamless loop seam (minimum 1.0 total beat spacing after last tile)
  const tailBreath = Math.min(options.loopTailBeats ?? 0.5, 0.5);
  const totalBeats = lastSeg.beat + lastSeg.durationBeats + tailBreath;
  const notesPerScoreBeat =
    totalBeats > 0 ? Math.round((clusters.length / totalBeats) * 1000) / 1000 : 1;

  return {
    events: segmented,
    gridUnit: 1.0,
    totalScoreBeats: totalBeats,
    totalGridBeats: totalBeats,
    phraseCount,
    notesPerScoreBeat,
  };
}
