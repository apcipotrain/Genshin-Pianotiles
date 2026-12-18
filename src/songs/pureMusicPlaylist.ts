import type { SongDefinition } from '../types/game';
import { deriveTempoModel, generateRecordedChart } from '../algorithms';
import { EXTRACTED_PURE_MUSIC_TRACKS } from './extractedPureMusicData';

/**
 * All 18 Pure Music levels use the MP3 recordings in public/audio/pure-music/.
 *
 * - In Original Audio mode (`audioMode === 'original'`): plays the MP3
 *   phase-locked to every extracted onset timestamp (`beat = timeSec * chartBeatsPerSec`).
 * - In Algorithm Piano mode (`audioMode === 'piano'`): synthesizes the DSP-extracted
 *   melody, harmony, and bass pitches via the offline Web Audio Grand Piano engine.
 */
export const PURE_MUSIC_SONGS: SongDefinition[] = EXTRACTED_PURE_MUSIC_TRACKS.map((track) => {
  const chart = generateRecordedChart(track.events, track.chartBeatsPerSec, track.audioDurationSec);
  const exactAudioBeats = chart.totalBeats;

  const notesPerScoreBeat =
    exactAudioBeats > 0
      ? Math.round((chart.tiles.length / exactAudioBeats) * 1000) / 1000
      : chart.rhythmReport.notesPerScoreBeat;

  const tempoModel = deriveTempoModel(
    track.bpm,
    { gridUnit: 1.0, notesPerScoreBeat },
    track.chartBeatsPerSec
  );

  return {
    id: track.id,
    playlistId: 'pure-music',
    levelNumber: track.levelNumber,
    tag: track.tag,
    title: track.title,
    subtitle: track.subtitle,
    artist: track.artist,
    bpm: track.bpm,
    baseBeatsPerSecond: track.chartBeatsPerSec,
    totalBeats: exactAudioBeats,
    difficulty: track.difficulty,
    difficultyLabel: track.difficultyLabel,
    previewRange: track.previewRange,
    themeColors: track.themeColors,
    tiles: chart.tiles,
    rhythmReport: {
      ...chart.rhythmReport,
      totalScoreBeats: exactAudioBeats,
      notesPerScoreBeat,
    },
    tempoModel,
    audioUrl: track.audioUrl,
    audioDurationSec: track.audioDurationSec,
    chartBeatsPerSec: track.chartBeatsPerSec,
    sourceUrl: 'https://www.bilibili.com/video/BV19cQPBfE6R/',
  };
});
