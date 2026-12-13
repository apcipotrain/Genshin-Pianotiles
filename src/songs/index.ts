import type { PlaylistId, SongDefinition } from '../types/game';
import { deriveTempoModel } from '../algorithms';
import { PLAYLISTS, getPlaylistById } from './playlists';
import { PURE_MUSIC_SONGS } from './pureMusicPlaylist';
import { GENSHIN_SONGS } from './genshinSongs';
import { GENSHIN_WAVE2_SONGS } from './genshinWave2';

export { PLAYLISTS, getPlaylistById, PURE_MUSIC_SONGS };

const DIFFICULTY_WEIGHT: Record<SongDefinition['difficulty'], number> = {
  easy: 0,
  medium: 1,
  hard: 2,
};

function buildOrderedGenshinPlaylist(rawSongs: SongDefinition[]): SongDefinition[] {
  const enriched = rawSongs.map((song) => {
    const tempoModel = deriveTempoModel(song.bpm, song.rhythmReport);
    const invGrid = tempoModel.gridUnit > 0 ? 1 / tempoModel.gridUnit : 1;

    return {
      ...song,
      tempoModel,
      previewRange: {
        startBeat: Math.round(song.previewRange.startBeat * invGrid),
        endBeat: Math.round(song.previewRange.endBeat * invGrid),
      },
    };
  });

  enriched.sort((a, b) => {
    const diffDelta = DIFFICULTY_WEIGHT[a.difficulty] - DIFFICULTY_WEIGHT[b.difficulty];
    if (diffDelta !== 0) return diffDelta;
    const paceA = a.tempoModel?.naturalNotesPerSec ?? a.bpm / 30;
    const paceB = b.tempoModel?.naturalNotesPerSec ?? b.bpm / 30;
    if (Math.abs(paceA - paceB) > 0.001) return paceA - paceB;
    return a.bpm - b.bpm;
  });

  return enriched.map((song, idx) => ({
    ...song,
    levelNumber: idx + 1,
  }));
}

const GENSHIN_PLAYLIST_SONGS = buildOrderedGenshinPlaylist([
  ...GENSHIN_SONGS,
  ...GENSHIN_WAVE2_SONGS,
]);

export const SONGS: SongDefinition[] = [
  ...PURE_MUSIC_SONGS,
  ...GENSHIN_PLAYLIST_SONGS,
];

export function getSongById(id: string): SongDefinition | undefined {
  return SONGS.find((song) => song.id === id);
}

export function getSongsByPlaylist(playlistId: PlaylistId): SongDefinition[] {
  return SONGS.filter((song) => song.playlistId === playlistId);
}
