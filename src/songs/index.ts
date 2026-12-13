import type { PlaylistId, SongDefinition } from '../types/game';
import { PLAYLISTS, getPlaylistById } from './playlists';
import { riverFlowsInYou } from './riverFlowsInYou';
import { PURE_MUSIC_EXTRA_SONGS } from './pureMusicSongs';
import { PURE_MUSIC_WAVE2_SONGS } from './pureMusicWave2';
import { GENSHIN_SONGS } from './genshinSongs';
import { GENSHIN_WAVE2_SONGS } from './genshinWave2';
import { resolveSongSpeedProfile } from './speedProfiles';

export { PLAYLISTS, getPlaylistById, riverFlowsInYou, resolveSongSpeedProfile };

const RAW_SONGS: SongDefinition[] = [
  riverFlowsInYou,
  ...PURE_MUSIC_EXTRA_SONGS,
  ...PURE_MUSIC_WAVE2_SONGS,
  ...GENSHIN_SONGS,
  ...GENSHIN_WAVE2_SONGS,
];

function buildOrderedPlaylist(songs: SongDefinition[]): SongDefinition[] {
  return songs
    .map((song) => ({
      ...song,
      speedProfile: resolveSongSpeedProfile(song),
    }))
    .sort((a, b) => a.speedProfile.initialBps - b.speedProfile.initialBps)
    .map((song, idx) => ({
      ...song,
      levelNumber: idx + 1,
    }));
}

const PURE_MUSIC_ORDERED = buildOrderedPlaylist(
  RAW_SONGS.filter((song) => song.playlistId === 'pure-music')
);

const GENSHIN_ORDERED = buildOrderedPlaylist(
  RAW_SONGS.filter((song) => song.playlistId === 'genshin')
);

export const SONGS: SongDefinition[] = [
  ...PURE_MUSIC_ORDERED,
  ...GENSHIN_ORDERED,
];

export function getSongById(id: string): SongDefinition | undefined {
  return SONGS.find((song) => song.id === id);
}

export function getSongsByPlaylist(playlistId: PlaylistId): SongDefinition[] {
  return SONGS.filter((song) => song.playlistId === playlistId);
}
