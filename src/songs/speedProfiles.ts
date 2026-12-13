import type { SongDefinition, SpeedProfile } from '../types/game';

/**
 * Per-song calibrated gameplay speed curves across all 30 levels
 * (15 Pure Music + 15 Genshin Impact):
 * - Initial speed: 3.00 → 4.05 tiles/sec (progressive Level 1 → Level 15)
 * - 3 Stars target: 4.65 → 5.55 tiles/sec
 * - 3 Crowns target: 6.00 → 7.30 tiles/sec
 * - Post-3-Crowns Endless: +0.28 → +0.54 tiles/sec per loop up to maxEndlessBps
 */
export const SONG_SPEED_PROFILES: Record<string, SpeedProfile> = {
  // ---- 歌单 1：纯音乐（第 1 关 ~ 第 15 关）----
  'gymnopedie-1': {
    initialBps: 3.0,
    threeStarBps: 4.65,
    threeCrownBps: 6.0,
    endlessGrowthPerLoop: 0.28,
    maxEndlessBps: 9.8,
  },
  'clair-de-lune': {
    initialBps: 3.08,
    threeStarBps: 4.72,
    threeCrownBps: 6.08,
    endlessGrowthPerLoop: 0.3,
    maxEndlessBps: 9.9,
  },
  'carrying-you': {
    initialBps: 3.15,
    threeStarBps: 4.78,
    threeCrownBps: 6.16,
    endlessGrowthPerLoop: 0.31,
    maxEndlessBps: 10.0,
  },
  'always-with-me': {
    initialBps: 3.22,
    threeStarBps: 4.84,
    threeCrownBps: 6.24,
    endlessGrowthPerLoop: 0.33,
    maxEndlessBps: 10.0,
  },
  'moonlight-sonata-1': {
    initialBps: 3.28,
    threeStarBps: 4.9,
    threeCrownBps: 6.32,
    endlessGrowthPerLoop: 0.34,
    maxEndlessBps: 10.1,
  },
  'kiss-the-rain': {
    initialBps: 3.35,
    threeStarBps: 4.96,
    threeCrownBps: 6.4,
    endlessGrowthPerLoop: 0.36,
    maxEndlessBps: 10.2,
  },
  'nocturne-op9-2': {
    initialBps: 3.4,
    threeStarBps: 5.0,
    threeCrownBps: 6.48,
    endlessGrowthPerLoop: 0.37,
    maxEndlessBps: 10.3,
  },
  'river-flows-in-you': {
    initialBps: 3.46,
    threeStarBps: 5.06,
    threeCrownBps: 6.56,
    endlessGrowthPerLoop: 0.38,
    maxEndlessBps: 10.4,
  },
  'ballade-pour-adeline': {
    initialBps: 3.52,
    threeStarBps: 5.12,
    threeCrownBps: 6.64,
    endlessGrowthPerLoop: 0.4,
    maxEndlessBps: 10.5,
  },
  'canon-in-d': {
    initialBps: 3.6,
    threeStarBps: 5.18,
    threeCrownBps: 6.72,
    endlessGrowthPerLoop: 0.42,
    maxEndlessBps: 10.6,
  },
  'fur-elise': {
    initialBps: 3.68,
    threeStarBps: 5.24,
    threeCrownBps: 6.82,
    endlessGrowthPerLoop: 0.44,
    maxEndlessBps: 10.7,
  },
  'summer-hisaishi': {
    initialBps: 3.78,
    threeStarBps: 5.32,
    threeCrownBps: 6.92,
    endlessGrowthPerLoop: 0.46,
    maxEndlessBps: 10.8,
  },
  'flower-dance': {
    initialBps: 3.86,
    threeStarBps: 5.38,
    threeCrownBps: 7.02,
    endlessGrowthPerLoop: 0.48,
    maxEndlessBps: 10.9,
  },
  'mariage-damour': {
    initialBps: 3.95,
    threeStarBps: 5.46,
    threeCrownBps: 7.15,
    endlessGrowthPerLoop: 0.5,
    maxEndlessBps: 11.0,
  },
  'turkish-march': {
    initialBps: 4.05,
    threeStarBps: 5.55,
    threeCrownBps: 7.3,
    endlessGrowthPerLoop: 0.54,
    maxEndlessBps: 11.4,
  },

  // ---- 歌单 2：原神（第 1 关 ~ 第 15 关）----
  'genshin-main-theme': {
    initialBps: 3.0,
    threeStarBps: 4.65,
    threeCrownBps: 6.0,
    endlessGrowthPerLoop: 0.28,
    maxEndlessBps: 9.8,
  },
  'qingce-night': {
    initialBps: 3.08,
    threeStarBps: 4.72,
    threeCrownBps: 6.08,
    endlessGrowthPerLoop: 0.3,
    maxEndlessBps: 9.9,
  },
  'moonlike-smile': {
    initialBps: 3.15,
    threeStarBps: 4.78,
    threeCrownBps: 6.16,
    endlessGrowthPerLoop: 0.32,
    maxEndlessBps: 10.0,
  },
  'dawn-winery': {
    initialBps: 3.22,
    threeStarBps: 4.84,
    threeCrownBps: 6.24,
    endlessGrowthPerLoop: 0.33,
    maxEndlessBps: 10.0,
  },
  'dandelion-promise': {
    initialBps: 3.28,
    threeStarBps: 4.9,
    threeCrownBps: 6.32,
    endlessGrowthPerLoop: 0.35,
    maxEndlessBps: 10.1,
  },
  'konda-village': {
    initialBps: 3.35,
    threeStarBps: 4.96,
    threeCrownBps: 6.4,
    endlessGrowthPerLoop: 0.36,
    maxEndlessBps: 10.2,
  },
  'moon-in-ones-cup': {
    initialBps: 3.42,
    threeStarBps: 5.02,
    threeCrownBps: 6.48,
    endlessGrowthPerLoop: 0.38,
    maxEndlessBps: 10.3,
  },
  'tsurumi-lament': {
    initialBps: 3.48,
    threeStarBps: 5.08,
    threeCrownBps: 6.56,
    endlessGrowthPerLoop: 0.39,
    maxEndlessBps: 10.4,
  },
  'liyue-theme': {
    initialBps: 3.55,
    threeStarBps: 5.14,
    threeCrownBps: 6.65,
    endlessGrowthPerLoop: 0.4,
    maxEndlessBps: 10.5,
  },
  'inazuma-theme': {
    initialBps: 3.62,
    threeStarBps: 5.2,
    threeCrownBps: 6.74,
    endlessGrowthPerLoop: 0.42,
    maxEndlessBps: 10.6,
  },
  'forest-of-jnana': {
    initialBps: 3.7,
    threeStarBps: 5.26,
    threeCrownBps: 6.84,
    endlessGrowthPerLoop: 0.44,
    maxEndlessBps: 10.7,
  },
  'natlan-theme': {
    initialBps: 3.78,
    threeStarBps: 5.32,
    threeCrownBps: 6.94,
    endlessGrowthPerLoop: 0.46,
    maxEndlessBps: 10.8,
  },
  'la-vaguelette': {
    initialBps: 3.86,
    threeStarBps: 5.38,
    threeCrownBps: 7.04,
    endlessGrowthPerLoop: 0.48,
    maxEndlessBps: 11.0,
  },
  'sumeru-theme': {
    initialBps: 3.95,
    threeStarBps: 5.46,
    threeCrownBps: 7.16,
    endlessGrowthPerLoop: 0.5,
    maxEndlessBps: 11.2,
  },
  'fontaine-waltz': {
    initialBps: 4.05,
    threeStarBps: 5.55,
    threeCrownBps: 7.3,
    endlessGrowthPerLoop: 0.54,
    maxEndlessBps: 11.4,
  },
};

export function resolveSongSpeedProfile(song: SongDefinition): SpeedProfile {
  const preset = SONG_SPEED_PROFILES[song.id];
  if (preset) {
    return preset;
  }
  if (song.speedProfile) {
    return song.speedProfile;
  }

  // Difficulty-based fallback for future songs
  if (song.difficulty === 'easy') {
    return {
      initialBps: 3.15,
      threeStarBps: 4.8,
      threeCrownBps: 6.15,
      endlessGrowthPerLoop: 0.32,
      maxEndlessBps: 10.0,
    };
  }
  if (song.difficulty === 'hard') {
    return {
      initialBps: 3.9,
      threeStarBps: 5.4,
      threeCrownBps: 7.1,
      endlessGrowthPerLoop: 0.48,
      maxEndlessBps: 11.0,
    };
  }
  return {
    initialBps: 3.45,
    threeStarBps: 5.05,
    threeCrownBps: 6.55,
    endlessGrowthPerLoop: 0.38,
    maxEndlessBps: 10.5,
  };
}
