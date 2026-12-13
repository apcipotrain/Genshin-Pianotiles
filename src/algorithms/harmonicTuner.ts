import type { ChartTileSpec, PianoNoteSpec } from '../types/game';
import { midiToPitch, pitchToMidi } from './rhythmSegmenter';

/**
 * ============================================================================
 * 声学音准校正与和声净音算法 (Harmonic Voicing & Acoustic Pitch-Purity Tuner)
 * ============================================================================
 *
 * 解决合成钢琴在多声部演奏中出现「部分音准偏涩 / 低音混浊 / 半音摩擦」的三大声学问题：
 *
 * 1. 近距小二度 / 大七度 / 小九度冲突净音：
 *    - 严格保留最高声部主旋律音高（100% 不改变原曲旋律）；
 *    - 检测伴奏声部与主旋律之间、以及伴奏内部是否存在 1 半音（小二度）、
 *      11 半音（近距大七度）或 13 半音（小九度）刺耳摩擦（例如 Em9 中 F#3 与 G3 紧贴）；
 *    - 自动将冲突内声部做开放转位（±12 半音）或在仍冲突时剔除摩擦内声部，保留纯净根音/五音/三音。
 * 2. 低音区开放和声排列（Low-Interval Limit）：
 *    - 遵循钢琴声学低音界限：低于 C3（MIDI 48）的低音区声部间距必须 >= 5 半音（纯四度/纯五度/八度/十度），
 *      自动把过密的低音三度或二度移高八度，避免低频拍频造成「听感走音」。
 * 3. 主旋律领先力度与干净延音控制：
 *    - 确保伴奏声部力度始终克制在主旋律下方（<= 主旋律 68%），并收敛过长伴奏余音，
 *      让主旋律音高中心清晰突出。
 */

export interface HarmonicTuningStats {
  tilesProcessed: number;
  clashesResolved: number;
  lowIntervalsOpened: number;
}

interface ParsedNote {
  spec: PianoNoteSpec;
  midi: number;
}

function isHarshMelodyRub(melodyMidi: number, lowerMidi: number): boolean {
  const diff = melodyMidi - lowerMidi;
  if (diff <= 0) return false;
  // 1 semitone (minor 2nd), 11 semitones (close major 7th), 13 semitones (minor 9th)
  return diff === 1 || diff === 11 || diff === 13;
}

function isHarshInnerRub(mLow: number, mHigh: number): boolean {
  const diff = mHigh - mLow;
  if (diff <= 0) return false;
  // Eliminate minor 2nd (1), close major 7th (11), and minor 9th (13) acoustic rubbing
  return diff === 1 || diff === 11 || diff === 13;
}

function hasAnyClash(candidateMidi: number, melodyMidi: number, existing: ParsedNote[]): boolean {
  if (candidateMidi >= melodyMidi) return true;
  if (isHarshMelodyRub(melodyMidi, candidateMidi)) return true;
  for (let i = 0; i < existing.length; i++) {
    const other = existing[i].midi;
    if (other === candidateMidi) return true;
    const low = Math.min(other, candidateMidi);
    const high = Math.max(other, candidateMidi);
    if (isHarshInnerRub(low, high)) return true;
    if (low < 48 && high < 56 && high - low < 5) return true;
  }
  return false;
}

/**
 * Clean & rebalance simultaneous notes on a single tile while preserving the exact top melody pitch.
 */
function tuneSimultaneousSlice(
  notes: PianoNoteSpec[],
  isHold: boolean,
  stats: HarmonicTuningStats
): PianoNoteSpec[] {
  if (notes.length <= 1) {
    return notes;
  }

  const parsed: ParsedNote[] = [];
  for (let i = 0; i < notes.length; i++) {
    const spec = notes[i];
    try {
      parsed.push({ spec: { ...spec }, midi: pitchToMidi(spec.pitch) });
    } catch {
      // Skip malformed pitch safely
    }
  }

  if (parsed.length <= 1) {
    return notes;
  }

  // Highest note is the singing melody — NEVER alter its pitch!
  parsed.sort((a, b) => b.midi - a.midi);
  const melody = parsed[0];
  const melodyVel = melody.spec.velocity ?? 0.8;
  const lowerNotes = parsed.slice(1).sort((a, b) => a.midi - b.midi); // bass upward

  const cleanedLower: ParsedNote[] = [];

  for (let i = 0; i < lowerNotes.length; i++) {
    const item = lowerNotes[i];
    let candidateMidi = item.midi;

    // 1. Resolve duplicate pitch class with exact same MIDI
    if (candidateMidi === melody.midi) {
      continue;
    }

    // 2. Enforce acoustic low-interval limit below C3 (MIDI 48):
    // Keep bass root solid; open up cramped lower voices by +12 semitones
    const clashesLowLimit = cleanedLower.some(
      (prev) => prev.midi < 48 && candidateMidi < 56 && candidateMidi - prev.midi < 5
    );
    if (clashesLowLimit) {
      const raised = candidateMidi + 12;
      if (!hasAnyClash(raised, melody.midi, cleanedLower)) {
        candidateMidi = raised;
        stats.lowIntervalsOpened++;
      } else {
        stats.lowIntervalsOpened++;
        continue;
      }
    }

    // 3. Resolve minor-2nd / close-major-7th / minor-9th clashes against melody or inner voices
    if (hasAnyClash(candidateMidi, melody.midi, cleanedLower)) {
      const raised = candidateMidi + 12;
      const lowered = candidateMidi - 12;

      if (raised < melody.midi - 2 && !hasAnyClash(raised, melody.midi, cleanedLower)) {
        candidateMidi = raised;
        stats.clashesResolved++;
      } else if (lowered >= 36 && !hasAnyClash(lowered, melody.midi, cleanedLower)) {
        candidateMidi = lowered;
        stats.clashesResolved++;
      } else {
        // Drop the rubbing inner tension voice to keep the chord pure & in tune
        stats.clashesResolved++;
        continue;
      }
    }

    const updatedSpec: PianoNoteSpec = {
      ...item.spec,
      pitch: candidateMidi !== item.midi ? midiToPitch(candidateMidi) : item.spec.pitch,
      velocity: Math.min(item.spec.velocity ?? 0.56, melodyVel * 0.68),
      duration: Math.min(item.spec.duration ?? 1.8, isHold ? 2.3 : 1.85),
    };

    cleanedLower.push({ spec: updatedSpec, midi: candidateMidi });
  }

  // Return melody first + clean accompaniment ordered bass-to-tenor (preserving rolled delays)
  return [melody.spec, ...cleanedLower.map((n) => n.spec)];
}

/**
 * Clean & rebalance simultaneous notes on a single tile, tuning each `delayBeats` slice
 * independently so sequential folded ornamental melodies (like E5 -> D#5) remain 100% intact!
 */
function tuneTileNotes(
  notes: PianoNoteSpec[],
  isHold: boolean,
  stats: HarmonicTuningStats
): PianoNoteSpec[] {
  if (notes.length <= 1) {
    return notes;
  }

  const slices = new Map<number, PianoNoteSpec[]>();
  for (let i = 0; i < notes.length; i++) {
    const bucket = Math.round((notes[i].delayBeats ?? 0) * 100) / 100;
    const list = slices.get(bucket);
    if (list) list.push(notes[i]);
    else slices.set(bucket, [notes[i]]);
  }

  const orderedBuckets = [...slices.keys()].sort((a, b) => a - b);
  const result: PianoNoteSpec[] = [];
  for (const bucket of orderedBuckets) {
    const slice = slices.get(bucket)!;
    result.push(...tuneSimultaneousSlice(slice, isHold, stats));
  }
  return result;
}

/**
 * Apply harmonic voicing & pitch-purity optimization across an entire generated chart.
 */
export function tuneChartHarmonies(tiles: ChartTileSpec[]): {
  tiles: ChartTileSpec[];
  stats: HarmonicTuningStats;
} {
  const stats: HarmonicTuningStats = {
    tilesProcessed: tiles.length,
    clashesResolved: 0,
    lowIntervalsOpened: 0,
  };

  const tuned = tiles.map((tile) => ({
    ...tile,
    notes: tuneTileNotes(tile.notes, tile.type === 'hold', stats),
  }));

  return { tiles: tuned, stats };
}
