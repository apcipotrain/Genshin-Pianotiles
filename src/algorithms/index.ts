import type {
  ChartTileSpec,
  RawMusicEvent,
  RhythmSegmentationReport,
  TempoModel,
} from '../types/game';
import {
  segmentMusicRhythm,
  pitchToMidi,
  midiToPitch,
  type RhythmSegmentOptions,
  type SegmentedRhythmEvent,
  type RhythmSegmentationResult,
} from './rhythmSegmenter';
import { allocateChartLanes, DynamicLaneAllocator } from './laneAllocator';
import { tuneChartHarmonies, type HarmonicTuningStats } from './harmonicTuner';
import { deriveTempoModel, evaluateTempoAtProgress, type LiveTempoState } from './tempoEngine';

export {
  segmentMusicRhythm,
  pitchToMidi,
  midiToPitch,
  allocateChartLanes,
  DynamicLaneAllocator,
  tuneChartHarmonies,
  deriveTempoModel,
  evaluateTempoAtProgress,
};

export type {
  RhythmSegmentOptions,
  SegmentedRhythmEvent,
  RhythmSegmentationResult,
  HarmonicTuningStats,
  LiveTempoState,
};

export interface GeneratedChartOutput {
  tiles: ChartTileSpec[];
  totalBeats: number;
  rhythmReport: RhythmSegmentationReport;
  tempoModel?: TempoModel;
}

/**
 * Unified Piano Tiles 2 Chart Generation Pipeline:
 *   RawMusicEvent[]
 *     --[Stage 1: rhythmSegmenter]--> Non-overlapping grid events (short / hold / double)
 *     --[Stage 2: laneAllocator]----> Randomized non-repeating 4-lane ChartTileSpec[]
 *     --[Stage 3: tempoEngine]------> Rhythm-derived BPM TempoModel (optional if bpm provided)
 */
export function generatePianoTilesChart(
  rawEvents: readonly RawMusicEvent[],
  options: RhythmSegmentOptions & { bpm?: number } = {}
): GeneratedChartOutput {
  const seg = segmentMusicRhythm(rawEvents, options);
  const { tiles: rawTiles, laneProfiles } = allocateChartLanes(seg.events);
  const { tiles } = tuneChartHarmonies(rawTiles);

  let shortTileCount = 0;
  let longTileCount = 0;
  let doubleTileCount = 0;

  for (const tile of tiles) {
    if (tile.type === 'hold') longTileCount++;
    else if (tile.type === 'double') doubleTileCount++;
    else shortTileCount++;
  }

  const rhythmReport: RhythmSegmentationReport = {
    totalRawEvents: rawEvents.length,
    totalTiles: tiles.length,
    shortTileCount,
    longTileCount,
    doubleTileCount,
    phraseCount: seg.phraseCount,
    gridUnit: seg.gridUnit,
    totalScoreBeats: seg.totalScoreBeats,
    notesPerScoreBeat: seg.notesPerScoreBeat,
    avgDensityPerBeat:
      seg.totalGridBeats > 0 ? Math.round((tiles.length / seg.totalGridBeats) * 100) / 100 : 0,
    laneProfiles,
  };

  const tempoModel =
    options.bpm !== undefined ? deriveTempoModel(options.bpm, rhythmReport) : undefined;

  return {
    tiles,
    totalBeats: seg.totalGridBeats,
    rhythmReport,
    tempoModel,
  };
}
