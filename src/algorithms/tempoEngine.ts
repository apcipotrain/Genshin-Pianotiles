import type { RhythmSegmentationReport, TempoModel } from '../types/game';

/**
 * ============================================================================
 * 基于曲目节奏的等比例动态速率推导算法 (Proportional Rhythm-Driven Tempo Engine)
 * ============================================================================
 *
 * 1. 对带有真实音频提取节拍率 `exactChartBps` 的曲目，直接以真实音频时间轴为 1.00× 基准；
 *    对纯乐谱曲目，依据 BPM 与音符密度自动推导自然拍速。
 * 2. 经典钢琴块 2 三星/三冠/无尽三遍进阶节奏（全局等比例变速）：
 *    - 第 1 遍（0 <= u < 1）：0 → 3★（1★@1/3、2★@2/3、3★@1.0），从 0.80× 平滑加速至 ~1.02×
 *    - 第 2 遍（1 <= u < 2）：0 → 2♛（1♛@1+1/3 与 1★ 同点、2♛@2.0），平滑加速至 ~1.25×
 *    - 第 3 遍（2 <= u < 3）：2 → 3♛（3♛@3.0 整遍冲三冠），平滑加速至 ~1.46×
 *    - 第 4 遍起（u >= 3）：∞ 无尽模式，每遍持续等比例叠加 +0.12×（上限 2.50×）
 */

export interface LiveTempoState {
  /** Current proportional tempo multiplier relative to the song's natural 1.00x rhythm */
  multiplier: number;
  /** Scroll velocity in normalized grid units per second (drives Canvas physics) */
  gridBps: number;
  /** Effective musical note tap-rate in tiles per second (displayed on HUD) */
  effectiveNotesPerSec: number;
}

const DEFAULT_START_MULTIPLIER = 0.8;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Automatically derive a song's proportional TempoModel purely from its BPM and segmented rhythm,
 * or locked 1:1 to `exactChartBps` when extracted from a real trimmed MP3 recording.
 */
export function deriveTempoModel(
  bpm: number,
  report: Pick<RhythmSegmentationReport, 'gridUnit' | 'notesPerScoreBeat'>,
  exactChartBps?: number
): TempoModel {
  const safeBpm = clamp(bpm, 50, 180);
  const gridUnit = report.gridUnit > 0 ? report.gridUnit : 1.0;
  const notesPerScoreBeat = Math.max(0.35, report.notesPerScoreBeat || 1.0);

  let naturalScoreBps: number;
  if (exactChartBps && exactChartBps > 0.5) {
    naturalScoreBps = exactChartBps;
  } else {
    const rawEighthRate = (safeBpm / 60) * 2;
    const densityCompensation = Math.max(1.0, Math.pow(notesPerScoreBeat, 0.65));
    naturalScoreBps = rawEighthRate / densityCompensation;
  }

  const naturalGridBps = naturalScoreBps / gridUnit;
  const naturalNotesPerSec = naturalScoreBps * notesPerScoreBeat;

  const tempoFactor = clamp((130 - safeBpm) / 60, 0, 1);
  const startMultiplier = DEFAULT_START_MULTIPLIER;
  const threeStarMultiplier = round3(1.0 + tempoFactor * 0.06); // ~1.00x .. 1.06x
  const threeCrownMultiplier = round3(1.42 + tempoFactor * 0.12); // ~1.42x .. 1.54x
  const endlessMultiplierPerLoop = round3(0.11 + tempoFactor * 0.02); // +0.11x .. +0.13x / pass
  const maxMultiplier = 2.5;

  return {
    bpm: safeBpm,
    gridUnit,
    notesPerScoreBeat: round3(notesPerScoreBeat),
    naturalScoreBps: round3(naturalScoreBps),
    naturalGridBps: round3(naturalGridBps),
    naturalNotesPerSec: round3(naturalNotesPerSec),
    startMultiplier,
    threeStarMultiplier,
    threeCrownMultiplier,
    endlessMultiplierPerLoop,
    maxMultiplier,
  };
}

/**
 * Evaluate exact proportional live tempo at continuous pass progress `u = elapsedBeats / totalBeats`.
 * - u in [0, 1]: Pass 1 (0 -> 3★: 0.80× -> ~1.03×)
 * - u in (1, 3]: Pass 2 (0 -> 2♛) & Pass 3 (2 -> 3♛): ~1.03× -> ~1.48×
 * - u > 3:       Pass 4+ (∞ 无尽模式): continuous proportional ramp
 */
export function evaluateTempoAtProgress(model: TempoModel, u: number): LiveTempoState {
  const safeU = Math.max(0, u);
  let multiplier: number;

  if (safeU <= 1) {
    multiplier =
      model.startMultiplier + (model.threeStarMultiplier - model.startMultiplier) * safeU;
  } else if (safeU <= 3) {
    const crownFrac = (safeU - 1) / 2;
    multiplier =
      model.threeStarMultiplier +
      (model.threeCrownMultiplier - model.threeStarMultiplier) * crownFrac;
  } else {
    const endlessLoops = safeU - 3;
    multiplier = Math.min(
      model.maxMultiplier,
      model.threeCrownMultiplier + endlessLoops * model.endlessMultiplierPerLoop
    );
  }

  return {
    multiplier,
    gridBps: model.naturalGridBps * multiplier,
    effectiveNotesPerSec: model.naturalNotesPerSec * multiplier,
  };
}
