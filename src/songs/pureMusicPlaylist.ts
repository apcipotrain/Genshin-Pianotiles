import type { SongDefinition } from '../types/game';
import { deriveTempoModel, generatePianoTilesChart } from '../algorithms';
import { EXTRACTED_PURE_MUSIC_TRACKS } from './extractedPureMusicData';

/**
 * All 18 Pure Music levels (1..18) built directly from the trimmed real MP3 waveforms
 * in `public/audio/pure-music/1.*.mp3 .. 18.*.mp3` via our DSP extraction pipeline.
 *
 * - In Original Audio mode (`audioMode === 'original'`): plays the exact trimmed MP3
 *   phase-locked to every extracted onset timestamp (`beat = timeSec * chartBeatsPerSec`).
 * - In Algorithm Piano mode (`audioMode === 'piano'`): synthesizes the DSP-extracted
 *   melody, harmony, and bass pitches via the offline Web Audio Grand Piano engine.
 */
export const PURE_MUSIC_SONGS: SongDefinition[] = EXTRACTED_PURE_MUSIC_TRACKS.map((track) => {
  const chart = generatePianoTilesChart(track.events, {
    bpm: track.bpm,
    gridQuantum: 0.01,
    minTileSpacing: 1.0,
    minHoldScoreDuration: 1.6,
    maxHoldDuration: 3.5,
    enableDoubles: true,
    loopTailBeats: 0.25,
  });

  // Lock totalBeats strictly to the exact trimmed audio duration so Pass 1/2/3/Endless
  // stay 100% phase-aligned with the looping MP3 audio!
  const exactAudioBeats = Math.max(
    chart.totalBeats,
    Math.round(track.audioDurationSec * track.chartBeatsPerSec * 100) / 100
  );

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
