import type { PianoNoteSpec, RawMusicEvent, TileType } from '../types/game';

/**
 * ============================================================================
 * 曲目节奏切分与无重叠网格算法 (Rhythm Segmentation & Non-Overlapping Grid)
 * ============================================================================
 *
 * 将纯音乐事件流 `RawMusicEvent[]`（仅包含拍点、时值、音高、伴奏与乐句标记）
 * 转换为严格无纵向错位重叠的钢琴块节奏序列：
 *
 * 1. 拍点量化与同拍和弦折叠（Onset Quantization & Chord Folding）
 * 2. 基元节奏网格推导（Fundamental Grid Unit Inference）：
 *    自动识别曲目最小主导起音间隔 gridUnit（如 0.5 拍十六分音符 / 1.0 拍八分音符），
 *    并将全曲投影到整数网格槽位 `gridBeat = round(beat / gridUnit)`，
 *    从数学上消除相邻短块 50% 纵向错位重叠的现象。
 * 3. 长块 / 短块 / 双键分类与严格无重叠约束：
 *    对所有非同拍的相邻音块强制满足 `tile[i].gridBeat + tile[i].durationGrid <= tile[i+1].gridBeat`。
 */

export interface RhythmSegmentOptions {
  /** Onset quantization resolution in score beats (default: 0.5) */
  gridQuantum?: number;
  /** Minimum musical sustain in score beats to qualify as a long hold tile (default: 1.6) */
  minHoldScoreDuration?: number;
  /** Alias for minHoldScoreDuration */
  minHoldDuration?: number;
  /** Maximum visual hold length in normalized grid units (default: 4.0) */
  maxHoldGridUnits?: number;
  /** Maximum musical hold duration in score beats (converted to grid units if provided) */
  maxHoldDuration?: number;
  /** Whether to emit simultaneous double tiles on emphasized chords (default: true) */
  enableDoubles?: boolean;
  /** Clean musical breath at the end of each loop in score beats (default: 1.5) */
  loopTailBeats?: number;
}

export interface SegmentedRhythmEvent {
  /** Normalized non-overlapping onset position in grid units (exact integer >= 0) */
  beat: number;
  /** Original score beat before grid normalization */
  rawBeat: number;
  /** Playable tile visual length in grid units (1.0 for short/double; 2.0..maxHold for hold) */
  durationBeats: number;
  /** Distance to next onset in grid units */
  ioi: number;
  /** Classified tile type */
  type: TileType;
  /** Primary melody pitch & MIDI number */
  melodyPitch: string;
  melodyMidi: number;
  /** Secondary harmony pitch for double tiles */
  harmonyPitch?: string;
  harmonyMidi?: number;
  /** Full note payload for single/hold tiles */
  notes: PianoNoteSpec[];
  /** Left-hand harmony+accompaniment payload for double tiles */
  doubleLeftNotes?: PianoNoteSpec[];
  /** Right-hand melody payload for double tiles */
  doubleRightNotes?: PianoNoteSpec[];
  phraseEnd: boolean;
  emphasis: boolean;
  section?: string;
}

export interface RhythmSegmentationResult {
  events: SegmentedRhythmEvent[];
  /** Inferred fundamental subdivision unit in original score beats (0.5 or 1.0) */
  gridUnit: number;
  /** Total span in original score beats */
  totalScoreBeats: number;
  /** Total span in normalized grid units (including clean loop breath) */
  totalGridBeats: number;
  /** Number of detected musical phrases */
  phraseCount: number;
  /** Average unique onsets per original score beat */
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

function buildNoteSpec(pitch: string, velocity: number, durationSec: number): PianoNoteSpec {
  return { pitch, velocity, duration: durationSec };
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
 * Step 2: Infer the fundamental grid unit so rapid subdivisions become exact 1-row steps
 * with ZERO vertical overlap across tiles.
 */
function inferFundamentalGridUnit(onsets: NormalizedOnset[], gridQuantum: number): number {
  let minPositiveIoi = Infinity;
  for (let i = 0; i < onsets.length - 1; i++) {
    const diff = onsets[i + 1].rawBeat - onsets[i].rawBeat;
    if (diff > 1e-4 && diff < minPositiveIoi) {
      minPositiveIoi = diff;
    }
  }

  if (!Number.isFinite(minPositiveIoi)) {
    return 1.0;
  }

  // If the piece contains 0.5-beat subdivisions (16th-note runs / pickups), use 0.5 as 1 grid row;
  // otherwise use 1.0 beat as 1 grid row.
  if (minPositiveIoi <= 0.75) {
    return Math.max(0.25, snapToStep(minPositiveIoi, gridQuantum));
  }
  return 1.0;
}

/**
 * Full Rhythm Segmentation Pipeline:
 * RawMusicEvent[] -> Non-overlapping grid-aligned SegmentedRhythmEvent[]
 */
export function segmentMusicRhythm(
  rawEvents: readonly RawMusicEvent[],
  options: RhythmSegmentOptions = {}
): RhythmSegmentationResult {
  const gridQuantum = options.gridQuantum ?? 0.5;
  const minHoldScoreDuration = options.minHoldScoreDuration ?? options.minHoldDuration ?? 1.6;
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
  const gridUnit = inferFundamentalGridUnit(onsets, gridQuantum);
  const maxHoldGridUnits =
    options.maxHoldGridUnits ??
    (options.maxHoldDuration !== undefined
      ? clamp(options.maxHoldDuration / gridUnit, 2.0, 5.0)
      : 4.0);

  // Project onto strictly monotonic integer grid rows
  const gridBeats: number[] = [];
  for (let i = 0; i < onsets.length; i++) {
    const projected = Math.round(onsets[i].rawBeat / gridUnit);
    if (i > 0 && projected <= gridBeats[i - 1]) {
      gridBeats.push(gridBeats[i - 1] + 1);
    } else {
      gridBeats.push(projected);
    }
  }

  const segmented: SegmentedRhythmEvent[] = [];
  let phraseCount = 1;
  let prevWasDouble = false;

  for (let i = 0; i < onsets.length; i++) {
    const cur = onsets[i];
    const next = onsets[i + 1];
    const gridBeat = gridBeats[i];

    const rawIoi = next
      ? Math.max(gridUnit, next.rawBeat - cur.rawBeat)
      : Math.max(cur.rawDuration, 2.0);
    const prevRawIoi = i > 0 ? Math.max(gridUnit, cur.rawBeat - onsets[i - 1].rawBeat) : 99;

    const gridIoi = next
      ? Math.max(1, gridBeats[i + 1] - gridBeat)
      : Math.max(2, Math.round(cur.rawDuration / gridUnit));

    const sectionChanged = Boolean(next && cur.section && next.section && cur.section !== next.section);
    const isPhraseBoundary = cur.phraseEnd || rawIoi >= 2.0 || sectionChanged;
    if (isPhraseBoundary && next) {
      phraseCount++;
    }

    // ---- Automatic Classification: Hold (长块) vs Double (双键) vs Single (短块) ----
    const qualifiesForHold =
      gridIoi >= 2 &&
      ((cur.rawDuration >= minHoldScoreDuration && rawIoi >= 1.5) ||
        (cur.phraseEnd && cur.rawDuration >= 1.45 && rawIoi >= 1.45));

    const qualifiesForDouble =
      enableDoubles &&
      !qualifiesForHold &&
      i > 0 &&
      Boolean(cur.harmonyPitch) &&
      cur.emphasis &&
      !prevWasDouble &&
      rawIoi >= 0.75 &&
      prevRawIoi >= 0.75;

    let type: TileType = 'single';
    let durationGrid = 1.0;

    if (qualifiesForHold) {
      type = 'hold';
      // Guarantee strict zero vertical overlap: durationGrid <= gridIoi!
      const desiredGridDur = cur.rawDuration / gridUnit;
      const maxAllowedWithoutOverlap = Math.min(maxHoldGridUnits, gridIoi);
      const clamped = clamp(Math.min(desiredGridDur, maxAllowedWithoutOverlap), 2.0, maxAllowedWithoutOverlap);
      // Snap cleanly to 0.5 grid steps while never exceeding gridIoi
      durationGrid = Math.min(gridIoi, Math.max(2.0, Math.floor(clamped * 2) / 2));
    } else if (qualifiesForDouble) {
      type = 'double';
      durationGrid = 1.0; // guaranteed <= gridIoi since gridIoi >= 1
    } else {
      type = 'single';
      durationGrid = 1.0; // guaranteed <= gridIoi since gridIoi >= 1
    }

    prevWasDouble = type === 'double';

    // Build musical audio payloads
    const melodyDurSec =
      type === 'hold'
        ? clamp(cur.rawDuration * 0.85, 1.5, 3.2)
        : clamp(cur.rawDuration * 0.72 + 0.55, 0.9, 2.2);

    const melodyNote = buildNoteSpec(cur.melodyPitch, cur.velocity, melodyDurSec);
    const allNotes: PianoNoteSpec[] = [melodyNote];
    if (cur.harmonyPitch) {
      allNotes.push(buildNoteSpec(cur.harmonyPitch, cur.velocity * 0.84, melodyDurSec));
    }
    allNotes.push(...cur.accompaniment);

    let doubleLeftNotes: PianoNoteSpec[] | undefined;
    let doubleRightNotes: PianoNoteSpec[] | undefined;
    if (type === 'double' && cur.harmonyPitch) {
      doubleLeftNotes = [
        buildNoteSpec(cur.harmonyPitch, cur.velocity * 0.88, melodyDurSec),
        ...cur.accompaniment,
      ];
      doubleRightNotes = [melodyNote];
    }

    segmented.push({
      beat: gridBeat,
      rawBeat: cur.rawBeat,
      durationBeats: durationGrid,
      ioi: gridIoi,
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
  const lastRaw = onsets[onsets.length - 1];
  const tailScoreBreath = options.loopTailBeats ?? 1.5;
  const tailGridBreath = Math.max(2, Math.round(tailScoreBreath / gridUnit));

  const totalScoreBeats = lastRaw.rawBeat + Math.max(1.0, lastRaw.rawDuration) + tailScoreBreath;
  const totalGridBeats = lastSeg.beat + lastSeg.durationBeats + tailGridBreath;
  const notesPerScoreBeat =
    totalScoreBeats > 0 ? Math.round((onsets.length / totalScoreBeats) * 1000) / 1000 : 1;

  return {
    events: segmented,
    gridUnit,
    totalScoreBeats,
    totalGridBeats,
    phraseCount,
    notesPerScoreBeat,
  };
}
