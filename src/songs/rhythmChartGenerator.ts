import type {
  ChartTileSpec,
  LaneIndex,
  LaneProfile,
  PianoNoteSpec,
  RawMusicEvent,
  RhythmSegmentationReport,
  TileType,
} from '../types/game';

/**
 * Configuration for the two-stage music-to-chart pipeline:
 * Stage 1: Rhythm segmentation (short / hold / double classification)
 * Stage 2: Contour-aware ergonomic 4-lane assignment
 */
export interface RhythmGeneratorOptions {
  /** Beat grid quantization quantum in beats (default 0.5) */
  gridQuantum?: number;
  /** Minimum musical sustain (beats) required for automatic hold classification (default 1.6) */
  minHoldDuration?: number;
  /** Maximum playable hold tile length in beats (default 3.2) */
  maxHoldDuration?: number;
  /** Automatically emit double chord tiles on emphasized harmony events (default true) */
  enableDoubles?: boolean;
  /** Breathing gap appended after the final tile for seamless endless loops (default 1.5) */
  loopTailBeats?: number;
}

export interface SegmentedMusicEvent {
  beat: number;
  rawDurationBeats: number;
  tileDurationBeats: number;
  ioi: number;
  type: TileType;
  melodyPitch: string;
  melodyMidi: number;
  harmonyPitch?: string;
  harmonyMidi?: number;
  accompaniment: PianoNoteSpec[];
  velocity: number;
  phraseEnd: boolean;
  phraseIndex: number;
  emphasis: boolean;
  section?: string;
}

export interface RhythmSegmentationResult {
  events: SegmentedMusicEvent[];
  phraseCount: number;
  totalRawEvents: number;
}

export interface GeneratedPianoChart {
  tiles: ChartTileSpec[];
  totalBeats: number;
  rhythmReport: RhythmSegmentationReport;
}

interface NormalizedMusicEvent {
  beat: number;
  durationBeats: number;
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

interface PitchDistribution {
  p25: number;
  p50: number;
  p75: number;
  minMidi: number;
  maxMidi: number;
  /** Empirical percentile rank [0, 1] per MIDI value for tie-safe adaptive zoning */
  rankByMidi: Map<number, number>;
}

const ALL_LANES: readonly LaneIndex[] = [0, 1, 2, 3];
const DOUBLE_PAIRS: readonly (readonly [LaneIndex, LaneIndex])[] = [
  [0, 3],
  [0, 2],
  [1, 3],
  [1, 2],
];
const LANE_ROLE_LABELS: readonly [string, string, string, string] = [
  '低音',
  '中低音',
  '中高音',
  '高音',
];

const NOTE_SEMITONES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const SHARP_NAMES = [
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

const BEAT_EPSILON = 1e-6;
const HOLD_CLEARANCE_BEATS = 0.25;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function roundBeat(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/**
 * Convert scientific pitch notation (e.g. "F#4", "Bb3", "C#6") to MIDI note number.
 * Middle C ("C4") = 60, Concert A ("A4") = 69.
 */
export function pitchToMidi(pitch: string): number {
  const match = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(pitch.trim());
  if (!match) {
    throw new Error(`Invalid scientific pitch notation: "${pitch}"`);
  }
  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = Number.parseInt(match[3], 10);
  const baseSemitone = NOTE_SEMITONES[letter];
  const accidentalOffset = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (octave + 1) * 12 + baseSemitone + accidentalOffset;
}

/**
 * Convert a MIDI note number back to sharp scientific pitch notation (e.g. 66 -> "F#4").
 */
export function midiToPitch(midi: number): string {
  const rounded = Math.round(midi);
  const pitchClass = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  return `${SHARP_NAMES[pitchClass]}${octave}`;
}

function computeQuartile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 69;
  if (sorted.length === 1) return sorted[0];
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  const fraction = index - lower;
  return sorted[lower] + (sorted[upper] - sorted[lower]) * fraction;
}

function deduplicateNotes(notes: PianoNoteSpec[]): PianoNoteSpec[] {
  const seen = new Set<string>();
  const result: PianoNoteSpec[] = [];
  for (const note of notes) {
    const key = `${note.pitch}@${(note.delay ?? 0).toFixed(3)}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ ...note });
    }
  }
  return result;
}

function mergeBeatCollision(
  beat: number,
  group: Array<{ event: RawMusicEvent; midi: number }>
): NormalizedMusicEvent {
  if (group.length === 1) {
    const { event, midi } = group[0];
    return {
      beat,
      durationBeats: Math.max(0.25, event.durationBeats),
      melodyPitch: event.melodyPitch,
      melodyMidi: midi,
      harmonyPitch: event.harmonyPitch,
      harmonyMidi: event.harmonyPitch ? pitchToMidi(event.harmonyPitch) : undefined,
      accompaniment: event.accompaniment ? event.accompaniment.map((n) => ({ ...n })) : [],
      velocity: clamp(event.velocity ?? 0.8, 0.25, 1.0),
      phraseEnd: Boolean(event.phraseEnd),
      emphasis: Boolean(event.emphasis),
      section: event.section,
    };
  }

  // Place highest-pitched voice as primary melody; fold lower simultaneous voices into harmony & accompaniment
  const sortedByPitchDesc = [...group].sort((a, b) => b.midi - a.midi);
  const primary = sortedByPitchDesc[0];
  let harmonyPitch = primary.event.harmonyPitch;
  let harmonyMidi = harmonyPitch ? pitchToMidi(harmonyPitch) : undefined;
  const mergedAccompaniment: PianoNoteSpec[] = [];

  if (primary.event.accompaniment) {
    mergedAccompaniment.push(...primary.event.accompaniment);
  }

  let maxDuration = primary.event.durationBeats;
  let maxVelocity = primary.event.velocity ?? 0.8;
  let phraseEnd = Boolean(primary.event.phraseEnd);
  let emphasis = Boolean(primary.event.emphasis);
  let section = primary.event.section;

  for (let i = 1; i < sortedByPitchDesc.length; i += 1) {
    const item = sortedByPitchDesc[i];
    maxDuration = Math.max(maxDuration, item.event.durationBeats);
    maxVelocity = Math.max(maxVelocity, item.event.velocity ?? 0.78);
    phraseEnd = phraseEnd || Boolean(item.event.phraseEnd);
    emphasis = emphasis || Boolean(item.event.emphasis);
    if (!section && item.event.section) {
      section = item.event.section;
    }

    if (!harmonyPitch && item.midi !== primary.midi) {
      harmonyPitch = item.event.melodyPitch;
      harmonyMidi = item.midi;
    } else if (item.midi !== primary.midi) {
      mergedAccompaniment.push({
        pitch: item.event.melodyPitch,
        velocity: clamp((item.event.velocity ?? 0.74) * 0.82, 0.3, 0.95),
        duration: Math.max(1.4, item.event.durationBeats * 0.95),
      });
    }

    if (item.event.harmonyPitch && item.event.harmonyPitch !== harmonyPitch) {
      mergedAccompaniment.push({
        pitch: item.event.harmonyPitch,
        velocity: clamp((item.event.velocity ?? 0.7) * 0.75, 0.3, 0.9),
        duration: Math.max(1.4, item.event.durationBeats * 0.95),
      });
    }

    if (item.event.accompaniment) {
      mergedAccompaniment.push(...item.event.accompaniment);
    }
  }

  return {
    beat,
    durationBeats: Math.max(0.25, maxDuration),
    melodyPitch: primary.event.melodyPitch,
    melodyMidi: primary.midi,
    harmonyPitch,
    harmonyMidi,
    accompaniment: deduplicateNotes(mergedAccompaniment),
    velocity: clamp(maxVelocity, 0.25, 1.0),
    phraseEnd,
    emphasis,
    section,
  };
}

/**
 * ============================================================================
 * STAGE 1: 曲目节奏切分算法 (Music Rhythm Segmentation)
 * ============================================================================
 * 1. Beat Quantization & Onset Normalization (grid snapping + collision merge)
 * 2. Inter-Onset Interval (IOI) & Phrase Boundary Segmentation
 * 3. Automatic Short ('single') vs Long ('hold') vs Double ('double') Classification
 */
export function segmentMusicRhythm(
  rawEvents: readonly RawMusicEvent[],
  options: RhythmGeneratorOptions = {}
): RhythmSegmentationResult {
  const gridQuantum = options.gridQuantum ?? 0.5;
  const minHoldDuration = options.minHoldDuration ?? 1.6;
  const maxHoldDuration = options.maxHoldDuration ?? 3.2;
  const enableDoubles = options.enableDoubles ?? true;

  if (rawEvents.length === 0) {
    return {
      events: [],
      phraseCount: 0,
      totalRawEvents: 0,
    };
  }

  // 1. Beat quantization & stable chronological sort
  const quantized = rawEvents
    .map((event, originalIndex) => ({
      event,
      originalIndex,
      quantizedBeat: roundBeat(Math.round(event.beat / gridQuantum) * gridQuantum),
      midi: pitchToMidi(event.melodyPitch),
    }))
    .sort((a, b) => {
      if (Math.abs(a.quantizedBeat - b.quantizedBeat) > BEAT_EPSILON) {
        return a.quantizedBeat - b.quantizedBeat;
      }
      return a.originalIndex - b.originalIndex;
    });

  // Resolve accidental duplicate-beat collisions into clean single onset slots
  const normalized: NormalizedMusicEvent[] = [];
  let cursor = 0;
  while (cursor < quantized.length) {
    const slotBeat = quantized[cursor].quantizedBeat;
    const collisionGroup: Array<{ event: RawMusicEvent; midi: number }> = [
      { event: quantized[cursor].event, midi: quantized[cursor].midi },
    ];
    cursor += 1;
    while (
      cursor < quantized.length &&
      Math.abs(quantized[cursor].quantizedBeat - slotBeat) <= BEAT_EPSILON
    ) {
      collisionGroup.push({
        event: quantized[cursor].event,
        midi: quantized[cursor].midi,
      });
      cursor += 1;
    }
    normalized.push(mergeBeatCollision(slotBeat, collisionGroup));
  }

  // 2 & 3. Compute IOI, segment musical phrases, and classify tile types
  const segmented: SegmentedMusicEvent[] = [];
  let currentPhraseIndex = 0;
  let prevType: TileType | null = null;
  let prevIoi = Number.POSITIVE_INFINITY;

  for (let i = 0; i < normalized.length; i += 1) {
    const ev = normalized[i];
    const isLast = i === normalized.length - 1;
    const nextEv = isLast ? null : normalized[i + 1];

    // For the final event, provide enough virtual IOI room so sustained endings keep full hold length
    const ioi = nextEv
      ? roundBeat(nextEv.beat - ev.beat)
      : roundBeat(Math.max(ev.durationBeats + 0.5, 2.5));

    const sectionChanges =
      nextEv !== null &&
      Boolean(ev.section) &&
      Boolean(nextEv.section) &&
      ev.section !== nextEv.section;

    const isPhraseEnd = ev.phraseEnd || ioi >= 2.0 || sectionChanges || isLast;

    // Automatic Long / Double / Short classification
    const qualifiesAsHold =
      (ev.durationBeats >= minHoldDuration && ioi >= 1.5) ||
      (ev.phraseEnd && ev.durationBeats >= 1.5 && ioi >= 1.5);

    const qualifiesAsDouble =
      !qualifiesAsHold &&
      enableDoubles &&
      i > 0 &&
      Boolean(ev.harmonyPitch) &&
      ev.emphasis &&
      prevType !== 'double' &&
      ioi >= 0.75 &&
      prevIoi >= 0.75;

    let type: TileType;
    let tileDurationBeats: number;

    if (qualifiesAsHold) {
      type = 'hold';
      const availableSustain = Math.min(ev.durationBeats, ioi - HOLD_CLEARANCE_BEATS);
      const clampedHold = clamp(availableSustain, 1.75, maxHoldDuration);
      // Round to clean 0.25-beat musical subdivisions while honoring [1.75, maxHoldDuration]
      const snappedHold = Math.round(clampedHold * 4) / 4;
      tileDurationBeats = clamp(snappedHold, 1.75, maxHoldDuration);
    } else if (qualifiesAsDouble) {
      type = 'double';
      tileDurationBeats = 1.0;
    } else {
      type = 'single';
      tileDurationBeats = 1.0;
    }

    segmented.push({
      beat: ev.beat,
      rawDurationBeats: ev.durationBeats,
      tileDurationBeats,
      ioi,
      type,
      melodyPitch: ev.melodyPitch,
      melodyMidi: ev.melodyMidi,
      harmonyPitch: ev.harmonyPitch,
      harmonyMidi: ev.harmonyMidi,
      accompaniment: ev.accompaniment,
      velocity: ev.velocity,
      phraseEnd: isPhraseEnd,
      phraseIndex: currentPhraseIndex,
      emphasis: ev.emphasis,
      section: ev.section,
    });

    if (isPhraseEnd && !isLast) {
      currentPhraseIndex += 1;
    }

    prevType = type;
    prevIoi = ioi;
  }

  return {
    events: segmented,
    phraseCount: currentPhraseIndex + 1,
    totalRawEvents: rawEvents.length,
  };
}

function analyzePitchDistribution(events: readonly SegmentedMusicEvent[]): PitchDistribution {
  const midis = events.map((e) => e.melodyMidi).sort((a, b) => a - b);
  const p25 = computeQuartile(midis, 0.25);
  const p50 = computeQuartile(midis, 0.5);
  const p75 = computeQuartile(midis, 0.75);
  const minMidi = midis[0] ?? 60;
  const maxMidi = midis[midis.length - 1] ?? 72;

  // Empirical CDF midpoint per distinct MIDI value handles heavily repeated motif pitches cleanly
  const rankByMidi = new Map<number, number>();
  const n = midis.length;
  let idx = 0;
  while (idx < n) {
    const midiVal = midis[idx];
    let end = idx + 1;
    while (end < n && midis[end] === midiVal) {
      end += 1;
    }
    const midpointRank = (idx + 0.5 * (end - idx)) / n;
    rankByMidi.set(midiVal, midpointRank);
    idx = end;
  }

  return { p25, p50, p75, minMidi, maxMidi, rankByMidi };
}

function getAdaptiveTargetLane(
  midi: number,
  dist: PitchDistribution
): { targetFloat: number; targetLane: LaneIndex } {
  const rank = dist.rankByMidi.get(midi);
  let normalizedPos: number;

  if (rank !== undefined) {
    // Stretch empirical rank slightly toward [0, 1] so min pitch targets Lane 0 and max pitch targets Lane 3
    const minRank = dist.rankByMidi.get(dist.minMidi) ?? 0;
    const maxRank = dist.rankByMidi.get(dist.maxMidi) ?? 1;
    const span = Math.max(0.05, maxRank - minRank);
    const stretchedRank = clamp((rank - minRank) / span, 0, 1);

    // Blend with linear tessitura position so wide melodic leaps map cleanly across registers
    const linearPos =
      dist.maxMidi > dist.minMidi
        ? clamp((midi - dist.minMidi) / (dist.maxMidi - dist.minMidi), 0, 1)
        : 0.5;
    normalizedPos = stretchedRank * 0.7 + linearPos * 0.3;
  } else {
    // Fallback for harmony pitches not appearing in the melody set: classify via exact quartiles
    if (midi <= dist.p25) {
      normalizedPos = 0.12;
    } else if (midi <= dist.p50) {
      normalizedPos = 0.38;
    } else if (midi <= dist.p75) {
      normalizedPos = 0.65;
    } else {
      normalizedPos = 0.9;
    }
  }

  const targetFloat = clamp(normalizedPos * 3, 0, 3);
  let targetLane: LaneIndex;
  if (dist.p25 < dist.p50 && dist.p50 < dist.p75) {
    if (midi <= dist.p25) targetLane = 0;
    else if (midi <= dist.p50) targetLane = 1;
    else if (midi <= dist.p75) targetLane = 2;
    else targetLane = 3;
  } else {
    targetLane = clamp(Math.round(targetFloat), 0, 3) as LaneIndex;
  }

  return { targetFloat, targetLane };
}

function computeAudioSustain(event: SegmentedMusicEvent): number {
  if (event.type === 'hold') {
    return Number(clamp(event.tileDurationBeats * 1.15, 2.35, 3.8).toFixed(2));
  }
  if (event.type === 'double') {
    return 1.95;
  }
  if (event.ioi <= 0.6) {
    return 1.32;
  }
  return Number(clamp(1.45 + Math.min(event.ioi, 1.5) * 0.25, 1.45, 1.9).toFixed(2));
}

function buildSingleOrHoldNotes(event: SegmentedMusicEvent): PianoNoteSpec[] {
  const notes: PianoNoteSpec[] = event.accompaniment.map((note) => ({ ...note }));
  const sustain = computeAudioSustain(event);

  // If a non-double event has a harmony pitch (e.g., hold chord or closely spaced chord), preserve it musically
  if (event.harmonyPitch) {
    notes.push({
      pitch: event.harmonyPitch,
      velocity: clamp(event.velocity * 0.84, 0.35, 0.95),
      duration: sustain,
    });
  }

  const maxAccompDelay = notes.reduce((acc, item) => Math.max(acc, item.delay ?? 0), 0);
  const melodyDelay =
    event.type === 'hold' && event.accompaniment.length >= 6
      ? Number((maxAccompDelay + 0.035).toFixed(3))
      : 0;

  notes.push(
    melodyDelay > 0
      ? {
          pitch: event.melodyPitch,
          velocity: event.velocity,
          duration: sustain,
          delay: melodyDelay,
        }
      : {
          pitch: event.melodyPitch,
          velocity: event.velocity,
          duration: sustain,
        }
  );

  return notes;
}

function buildDoubleTileNotes(event: SegmentedMusicEvent): {
  leftNotes: PianoNoteSpec[];
  rightNotes: PianoNoteSpec[];
  leftPitchMidi: number;
  rightPitchMidi: number;
} {
  const sustain = computeAudioSustain(event);
  const accomp = event.accompaniment.map((note) => ({ ...note }));

  const harmonyPitch = event.harmonyPitch ?? event.melodyPitch;
  const harmonyMidi = event.harmonyMidi ?? event.melodyMidi;

  // Ensure lower voice sits on leftLane and brighter upper melody sits on rightLane
  const leftPitch = harmonyMidi <= event.melodyMidi ? harmonyPitch : event.melodyPitch;
  const rightPitch = harmonyMidi <= event.melodyMidi ? event.melodyPitch : harmonyPitch;
  const leftMidi = Math.min(harmonyMidi, event.melodyMidi);
  const rightMidi = Math.max(harmonyMidi, event.melodyMidi);

  const leftNotes: PianoNoteSpec[] = [
    ...accomp,
    {
      pitch: leftPitch,
      velocity: clamp(event.velocity * 0.82, 0.45, 0.92),
      duration: sustain,
    },
  ];

  const rightNotes: PianoNoteSpec[] = [
    {
      pitch: rightPitch,
      velocity: clamp(event.velocity, 0.55, 1.0),
      duration: Number((sustain + 0.1).toFixed(2)),
      delay: 0.022,
    },
  ];

  return {
    leftNotes,
    rightNotes,
    leftPitchMidi: leftMidi,
    rightPitchMidi: rightMidi,
  };
}

/**
 * ============================================================================
 * STAGE 2: 四轨自动键位分配算法 (Contour-Aware 4-Lane Assignment)
 * ============================================================================
 * Adaptively maps segmented events onto 4 piano lanes using pitch quartile zoning,
 * melodic contour tracking, anti-jack alternation, jump smoothness, lane balance,
 * and seamless loop wrap-around collision protection.
 */
export function assignFourLanes(
  segmentation: RhythmSegmentationResult,
  options: RhythmGeneratorOptions = {}
): GeneratedPianoChart {
  const loopTailBeats = options.loopTailBeats ?? 1.5;
  const { events, phraseCount, totalRawEvents } = segmentation;

  if (events.length === 0) {
    return {
      tiles: [],
      totalBeats: 0,
      rhythmReport: {
        totalRawEvents,
        totalTiles: 0,
        shortTileCount: 0,
        longTileCount: 0,
        doubleTileCount: 0,
        phraseCount: 0,
        avgDensityPerBeat: 0,
        laneProfiles: ALL_LANES.map((lane) => ({
          lane,
          roleLabel: LANE_ROLE_LABELS[lane],
          pitchRange: '—',
          tileCount: 0,
          ratio: 0,
        })),
      },
    };
  }

  const pitchDist = analyzePitchDistribution(events);

  // Pre-compute song totalBeats so final tiles can guard loop wrap-around collisions cleanly
  const lastEvent = events[events.length - 1];
  const lastTileEnd = roundBeat(lastEvent.beat + lastEvent.tileDurationBeats);
  const totalBeats = roundBeat(lastTileEnd + loopTailBeats);

  const laneBusyUntil: [number, number, number, number] = [-99, -99, -99, -99];
  const laneCounts: [number, number, number, number] = [0, 0, 0, 0];
  const lanePitches: [number[], number[], number[], number[]] = [[], [], [], []];

  const tiles: ChartTileSpec[] = [];

  let firstTileLane: LaneIndex | null = null;
  let firstTileBeat = events[0].beat;
  let prevLane: LaneIndex | null = null;
  let prev2Lane: LaneIndex | null = null;
  let prevLanes: LaneIndex[] = [];
  let prevBeat = -99;
  let prevMidi: number | null = null;
  let lastHoldLane: LaneIndex | null = null;
  let lastDoublePairKey: string | null = null;
  let pingPongStreak = 0;

  for (let i = 0; i < events.length; i += 1) {
    const event = events[i];
    const isLast = i === events.length - 1;
    const dt = prevLane !== null ? roundBeat(event.beat - prevBeat) : Number.POSITIVE_INFINITY;
    const totalAssigned = tiles.length;
    const avgLaneCount = totalAssigned / 4;
    const { targetFloat, targetLane } = getAdaptiveTargetLane(event.melodyMidi, pitchDist);

    if (event.type === 'double') {
      const harmonyMidi = event.harmonyMidi ?? event.melodyMidi - 12;
      const harmonyZone = getAdaptiveTargetLane(harmonyMidi, pitchDist);
      const intervalSemitones = Math.abs(event.melodyMidi - harmonyMidi);

      const freePairs = DOUBLE_PAIRS.filter(
        ([l, r]) =>
          event.beat + BEAT_EPSILON >= laneBusyUntil[l] &&
          event.beat + BEAT_EPSILON >= laneBusyUntil[r]
      );
      const candidates =
        freePairs.length > 0
          ? freePairs
          : [...DOUBLE_PAIRS].sort(
              (a, b) =>
                Math.max(laneBusyUntil[a[0]], laneBusyUntil[a[1]]) -
                Math.max(laneBusyUntil[b[0]], laneBusyUntil[b[1]])
            ).slice(0, 1);

      let bestPair: readonly [LaneIndex, LaneIndex] = candidates[0];
      let bestCost = Number.POSITIVE_INFINITY;

      for (const pair of candidates) {
        const [leftLane, rightLane] = pair;
        const pairKey = `${leftLane}-${rightLane}`;
        const spread = rightLane - leftLane;
        let cost = 0;

        // 1. Pitch interval spread alignment (wide octaves/6ths prefer (0,3) or (0,2)/(1,3))
        if (intervalSemitones >= 7) {
          if (spread === 3) cost -= 2.1;
          else if (spread === 2) cost -= 1.3;
          else cost += 1.8;
        } else {
          if (spread === 2) cost -= 1.7;
          else if (spread === 3) cost -= 0.7;
          else cost -= 0.2;
        }

        // 2. Pitch register fit for both hands
        cost += Math.abs(rightLane - targetFloat) * 1.45;
        cost += Math.abs(leftLane - Math.min(1.2, harmonyZone.targetFloat)) * 0.95;

        // 3. Anti-jack vs immediately preceding onset
        if (dt <= 1.25) {
          if (prevLanes.includes(leftLane)) cost += 5.8;
          if (prevLanes.includes(rightLane)) cost += 5.8;
        }

        // 4. Variety across successive double chords
        if (lastDoublePairKey === pairKey) {
          cost += 2.6;
        }

        // 5. 4-lane balance regularization
        cost += (laneCounts[leftLane] - avgLaneCount) * 0.65;
        cost += (laneCounts[rightLane] - avgLaneCount) * 0.65;

        // 6. Loop wrap-around safety near end of song
        if (
          firstTileLane !== null &&
          event.beat + event.tileDurationBeats + HOLD_CLEARANCE_BEATS > totalBeats + firstTileBeat
        ) {
          if (leftLane === firstTileLane || rightLane === firstTileLane) {
            cost += 120;
          }
        }

        if (cost < bestCost - 1e-9) {
          bestCost = cost;
          bestPair = pair;
        }
      }

      const [leftLane, rightLane] = bestPair;
      const { leftNotes, rightNotes, leftPitchMidi, rightPitchMidi } =
        buildDoubleTileNotes(event);

      tiles.push(
        {
          beat: event.beat,
          durationBeats: 1.0,
          lane: leftLane,
          type: 'double',
          notes: leftNotes,
          section: event.section,
        },
        {
          beat: event.beat,
          durationBeats: 1.0,
          lane: rightLane,
          type: 'double',
          notes: rightNotes,
          section: event.section,
        }
      );

      laneBusyUntil[leftLane] = roundBeat(event.beat + 1.0);
      laneBusyUntil[rightLane] = roundBeat(event.beat + 1.0);
      laneCounts[leftLane] += 1;
      laneCounts[rightLane] += 1;
      lanePitches[leftLane].push(leftPitchMidi);
      lanePitches[rightLane].push(rightPitchMidi);

      if (firstTileLane === null) {
        firstTileLane = leftLane;
        firstTileBeat = event.beat;
      }

      prev2Lane = prevLane;
      prevLane = rightLane;
      prevLanes = [leftLane, rightLane];
      prevBeat = event.beat;
      prevMidi = event.melodyMidi;
      lastDoublePairKey = `${leftLane}-${rightLane}`;
      pingPongStreak = 0;
      continue;
    }

    // Single or Hold tile: evaluate all collision-free lanes
    const freeLanes = ALL_LANES.filter((l) => event.beat + BEAT_EPSILON >= laneBusyUntil[l]);
    const candidates =
      freeLanes.length > 0
        ? freeLanes
        : [[...ALL_LANES].sort((a, b) => laneBusyUntil[a] - laneBusyUntil[b])[0]];

    let bestLane: LaneIndex = candidates[0];
    let bestCost = Number.POSITIVE_INFINITY;

    const midiDiff = prevMidi !== null ? event.melodyMidi - prevMidi : 0;

    for (const lane of candidates) {
      let cost = 0;

      // 1. Pitch Zone Affinity (keeps Lanes 0..3 faithfully mapped to Low -> High registers)
      const zoneDist = Math.abs(lane - targetFloat);
      cost += zoneDist * 3.15;
      if (lane === targetLane) {
        cost -= 0.55;
      }
      // Guard against extreme register inversions (e.g. bass-register notes on Lane 3 or treble on Lane 0)
      if (zoneDist >= 1.75) {
        cost += (zoneDist - 1.6) * 3.6;
      }

      // 2. Melodic Contour Tracking
      if (prevLane !== null && dt <= 2.5) {
        const laneDiff = lane - prevLane;
        if (midiDiff > 0) {
          if (laneDiff > 0) cost -= 1.85;
          else if (laneDiff === 0) cost += 1.8;
          else cost += 2.1;
        } else if (midiDiff < 0) {
          if (laneDiff < 0) cost -= 1.85;
          else if (laneDiff === 0) cost += 1.8;
          else cost += 2.1;
        } else {
          // Repeated pitch motif: prefer crisp adjacent finger alternation
          if (Math.abs(laneDiff) === 1) cost -= 0.65;
          else if (Math.abs(laneDiff) === 2) cost += 0.3;
        }
      }

      // 3. Anti-Jack / Hand Alternation
      if (prevLanes.includes(lane)) {
        if (dt <= 0.75) {
          cost += 14.0;
        } else if (dt <= 1.25) {
          cost += 9.0;
        } else if (dt <= 2.0) {
          cost += 2.8;
        } else {
          cost += 0.8;
        }
      }

      // 4. Jump Smoothness on fast passages
      if (prevLane !== null) {
        const jumpSpan = Math.abs(lane - prevLane);
        if (jumpSpan === 3) {
          if (dt <= 0.75 && Math.abs(midiDiff) < 7) {
            cost += 5.2;
          } else if (dt <= 1.25 && Math.abs(midiDiff) < 7) {
            cost += 2.1;
          }
        } else if (jumpSpan === 1 && midiDiff !== 0 && Math.abs(midiDiff) <= 4) {
          cost -= 0.45;
        }
      }

      // Gently discourage extended 2-lane ping-pong fatigue on non-trill rapid runs
      if (
        prev2Lane !== null &&
        lane === prev2Lane &&
        dt <= 0.75 &&
        pingPongStreak >= 2 &&
        Math.abs(midiDiff) > 2
      ) {
        cost += 1.25;
      }

      // 5. 4-Lane Balance Regularization
      const laneExcess = laneCounts[lane] - avgLaneCount;
      cost += laneExcess * 0.62;
      if (laneExcess <= -2.5) {
        cost -= 0.9;
      }

      // 6. Visual variety across successive hold tiles
      if (event.type === 'hold' && lastHoldLane === lane) {
        cost += 1.8;
      }

      // 7. Loop wrap-around collision & hand-alternation safety
      if (firstTileLane !== null) {
        const endWithClearance =
          event.beat +
          event.tileDurationBeats +
          (event.type === 'hold' ? HOLD_CLEARANCE_BEATS : 0);
        if (lane === firstTileLane && endWithClearance > totalBeats + firstTileBeat - BEAT_EPSILON) {
          cost += 120;
        } else if (isLast && lane === firstTileLane) {
          cost += 5.0;
        }
      }

      if (cost < bestCost - 1e-9) {
        bestCost = cost;
        bestLane = lane;
      }
    }

    const notes = buildSingleOrHoldNotes(event);
    tiles.push({
      beat: event.beat,
      durationBeats: event.tileDurationBeats,
      lane: bestLane,
      type: event.type,
      notes,
      section: event.section,
    });

    const busyEnd =
      event.type === 'hold'
        ? roundBeat(event.beat + event.tileDurationBeats + HOLD_CLEARANCE_BEATS)
        : roundBeat(event.beat + event.tileDurationBeats);

    laneBusyUntil[bestLane] = busyEnd;
    laneCounts[bestLane] += 1;
    lanePitches[bestLane].push(event.melodyMidi);

    if (firstTileLane === null) {
      firstTileLane = bestLane;
      firstTileBeat = event.beat;
    }

    if (prev2Lane !== null && bestLane === prev2Lane && prevLane !== bestLane) {
      pingPongStreak += 1;
    } else {
      pingPongStreak = 0;
    }

    if (event.type === 'hold') {
      lastHoldLane = bestLane;
    }

    prev2Lane = prevLane;
    prevLane = bestLane;
    prevLanes = [bestLane];
    prevBeat = event.beat;
    prevMidi = event.melodyMidi;
  }

  // Compute rhythm segmentation & 4-lane mapping report
  let shortTileCount = 0;
  let longTileCount = 0;
  let doubleTileCount = 0;

  for (const tile of tiles) {
    if (tile.type === 'single') shortTileCount += 1;
    else if (tile.type === 'hold') longTileCount += 1;
    else doubleTileCount += 1;
  }

  const totalTiles = tiles.length;
  const laneProfiles: LaneProfile[] = ALL_LANES.map((lane) => {
    const pitches = lanePitches[lane];
    let pitchRange = '—';
    if (pitches.length > 0) {
      let minM = pitches[0];
      let maxM = pitches[0];
      for (let idx = 1; idx < pitches.length; idx += 1) {
        if (pitches[idx] < minM) minM = pitches[idx];
        if (pitches[idx] > maxM) maxM = pitches[idx];
      }
      pitchRange =
        minM === maxM
          ? midiToPitch(minM)
          : `${midiToPitch(minM)}–${midiToPitch(maxM)}`;
    }

    return {
      lane,
      roleLabel: LANE_ROLE_LABELS[lane],
      pitchRange,
      tileCount: laneCounts[lane],
      ratio: totalTiles > 0 ? Number((laneCounts[lane] / totalTiles).toFixed(4)) : 0,
    };
  });

  const avgDensityPerBeat =
    totalBeats > 0 ? Number((totalTiles / totalBeats).toFixed(3)) : 0;

  return {
    tiles,
    totalBeats,
    rhythmReport: {
      totalRawEvents,
      totalTiles,
      shortTileCount,
      longTileCount,
      doubleTileCount,
      phraseCount,
      avgDensityPerBeat,
      laneProfiles,
    },
  };
}

/**
 * Full deterministic two-stage pipeline:
 * RawMusicEvent[] -> Stage 1 (segmentMusicRhythm) -> Stage 2 (assignFourLanes) -> GeneratedPianoChart
 */
export function generatePianoTilesChart(
  rawEvents: readonly RawMusicEvent[],
  options: RhythmGeneratorOptions = {}
): GeneratedPianoChart {
  const segmentation = segmentMusicRhythm(rawEvents, options);
  return assignFourLanes(segmentation, options);
}
