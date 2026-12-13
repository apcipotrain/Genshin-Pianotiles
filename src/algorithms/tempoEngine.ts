import type { RhythmSegmentationReport, TempoModel } from '../types/game';

/**
 * ============================================================================
 * 基于曲目节奏的动态速率推导算法 (Rhythm-Driven Tempo Derivation Engine)
 * ============================================================================
 *
 * 彻底摒弃人为硬编码速度表，完全依据每首曲目的真实音乐属性推导下落与进阶速率：
 *
 * 1. 基础音乐拍速（Natural Score BPS）：
 *    由曲目真实 BPM 与音符密度 `notesPerScoreBeat` 决定：
 *      `rawEighthRate = (bpm / 60) * 2`
 *      `densityCompensation = max(1, notesPerScoreBeat ^ 0.65)`
 *      `naturalScoreBps = rawEighthRate / densityCompensation`
 *
 * 2. 网格滚动速率（Natural Grid BPS）：
 *    结合节奏切分器推导的基元步长 `gridUnit`（0.5 拍或 1.0 拍）：
 *      `naturalGridBps = naturalScoreBps / gridUnit`
 *    保证 1.00× 初始状态下严格按歌曲原生节奏播放，不快不慢。
 *
 * 3. 三星 → 三冠 → 无尽平滑倍率曲线：
 *    - 第 1 轮（三星闯关，0 <= u <= 1）：1.00× → threeStarMultiplier（约 1.15×–1.22×）
 *    - 第 2~4 轮（三冠挑战，1 < u <= 4）：threeStarMultiplier → threeCrownMultiplier（约 1.50×–1.62×）
 *    - 第 5 轮起（∞ 无尽模式，u > 4）：每轮持续平滑提升 endlessMultiplierPerLoop（约 +0.12×/轮）
 */

export interface LiveTempoState {
  /** Current musical tempo multiplier relative to the song's natural 1.00x rhythm */
  multiplier: number;
  /** Scroll velocity in normalized grid units per second (drives Canvas physics) */
  gridBps: number;
  /** Effective musical note tap-rate in tiles per second (displayed on HUD) */
  effectiveNotesPerSec: number;
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Automatically derive a song's complete TempoModel purely from its BPM and segmented rhythm.
 */
export function deriveTempoModel(
  bpm: number,
  report: Pick<RhythmSegmentationReport, 'gridUnit' | 'notesPerScoreBeat'>
): TempoModel {
  const safeBpm = clamp(bpm, 50, 180);
  const gridUnit = report.gridUnit > 0 ? report.gridUnit : 1.0;
  const notesPerScoreBeat = Math.max(0.4, report.notesPerScoreBeat || 1.0);

  // Eighth-note pulse frequency in standard 4/4 time, softly compensated for heavily
  // 16th-subdivided scores so every song launches at its authentic musical feel.
  const rawEighthRate = (safeBpm / 60) * 2;
  const densityCompensation = Math.max(1.0, Math.pow(notesPerScoreBeat, 0.65));
  const naturalScoreBps = rawEighthRate / densityCompensation;
  const naturalGridBps = naturalScoreBps / gridUnit;
  const naturalNotesPerSec = naturalScoreBps * notesPerScoreBeat;

  // Slower lyrical songs get a slightly wider acceleration arc so 3★/3♛ remain exciting;
  // brisk high-BPM songs use tighter, controlled multipliers to stay playable.
  const tempoFactor = clamp((122 - safeBpm) / 50, 0, 1);
  const threeStarMultiplier = round3(1.14 + tempoFactor * 0.1); // 1.14x .. 1.24x
  const threeCrownMultiplier = round3(1.48 + tempoFactor * 0.16); // 1.48x .. 1.64x
  const endlessMultiplierPerLoop = round3(0.11 + tempoFactor * 0.03); // +0.11x .. +0.14x / loop
  const maxMultiplier = 2.6;

  return {
    bpm: safeBpm,
    gridUnit,
    notesPerScoreBeat: round3(notesPerScoreBeat),
    naturalScoreBps: round3(naturalScoreBps),
    naturalGridBps: round3(naturalGridBps),
    naturalNotesPerSec: round3(naturalNotesPerSec),
    threeStarMultiplier,
    threeCrownMultiplier,
    endlessMultiplierPerLoop,
    maxMultiplier,
  };
}

/**
 * Evaluate exact live tempo at continuous loop progress `u = elapsedGridBeats / totalGridBeats`.
 * - u in [0, 1]: Pass 1 (三星阶段)
 * - u in (1, 4]: Pass 2..4 (三冠阶段)
 * - u > 4:       Pass 5+ (∞ 无尽模式)
 */
export function evaluateTempoAtProgress(model: TempoModel, u: number): LiveTempoState {
  const safeU = Math.max(0, u);
  let multiplier: number;

  if (safeU <= 1) {
    multiplier = 1.0 + (model.threeStarMultiplier - 1.0) * safeU;
  } else if (safeU <= 4) {
    const crownFrac = (safeU - 1) / 3;
    multiplier =
      model.threeStarMultiplier +
      (model.threeCrownMultiplier - model.threeStarMultiplier) * crownFrac;
  } else {
    const endlessLoops = safeU - 4;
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
