import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Music,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {
  AudioMode,
  GameMode,
  KeyBindings,
  PlaylistDefinition,
  PlaylistId,
  SongDefinition,
  SongRecord,
  SpeedTestRecord,
} from '../types/game';
import type { SkinTheme } from '../theme/skins';
import { pianoEngine } from '../audio/pianoEngine';
import { originalAudioEngine } from '../audio/originalAudioEngine';
import { getSpeedRankLabel } from '../utils/storage';

interface SongSelectScreenProps {
  playlists: PlaylistDefinition[];
  activePlaylistId: PlaylistId;
  onSelectPlaylist: (playlistId: PlaylistId) => void;
  songs: SongDefinition[];
  records: Record<string, SongRecord>;
  speedTestRecord: SpeedTestRecord;
  keyBindings: KeyBindings;
  activeSkin: SkinTheme;
  audioMode: AudioMode;
  muted: boolean;
  keyboardDisabled?: boolean;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onStartSong: (song: SongDefinition, mode: GameMode) => void;
}

type BottomTab = 'music' | 'challenge';

const DEFAULT_CHALLENGE_SONG_IDS: Record<PlaylistId, string> = {
  'pure-music': 'river-flows-in-you',
  genshin: 'moonlike-smile',
};

function StarEmblem({ earned, size = 19 }: { earned: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2.4l2.75 5.66 6.25.9-4.52 4.4 1.07 6.22L12 16.64l-5.55 2.94 1.07-6.22-4.52-4.4 6.25-.9L12 2.4z"
        fill={earned ? '#F7B731' : '#DCE4EE'}
      />
    </svg>
  );
}

function CrownEmblem({ earned, size = 20 }: { earned: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.2 18.2L2 8.2l5.2 3.8L12 5.2l4.8 6.8L22 8.2l-1.2 10H3.2z"
        fill={earned ? '#F5A623' : '#DCE4EE'}
      />
      <rect
        x="3.6"
        y="18.6"
        width="16.8"
        height="2.2"
        rx="1.1"
        fill={earned ? '#E59400' : '#CFD9E6'}
      />
      <circle cx="12" cy="4.4" r="1.4" fill={earned ? '#FFD166' : '#DCE4EE'} />
      <circle cx="2.5" cy="7.6" r="1.15" fill={earned ? '#FFD166' : '#DCE4EE'} />
      <circle cx="21.5" cy="7.6" r="1.15" fill={earned ? '#FFD166' : '#DCE4EE'} />
    </svg>
  );
}

function BadgeWatermark({ isGold }: { isGold: boolean }) {
  if (isGold) {
    return (
      <svg
        className="song-badge-watermark"
        width="54"
        height="54"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M3.2 18.2L2 8.2l5.2 3.8L12 5.2l4.8 6.8L22 8.2l-1.2 10H3.2z"
          fill="currentColor"
        />
        <rect x="3.6" y="18.6" width="16.8" height="2.2" rx="1.1" fill="currentColor" />
        <circle cx="12" cy="4.4" r="1.4" fill="currentColor" />
        <circle cx="2.5" cy="7.6" r="1.15" fill="currentColor" />
        <circle cx="21.5" cy="7.6" r="1.15" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      className="song-badge-watermark"
      width="52"
      height="52"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 18V5.5l11-2V16"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="6.5" cy="18" r="2.8" fill="currentColor" />
      <circle cx="17.5" cy="16" r="2.8" fill="currentColor" />
    </svg>
  );
}

function getCardSubtitle(song: SongDefinition): string {
  if (song.playlistId === 'genshin') {
    return song.subtitle || song.tag || song.artist;
  }
  if (song.subtitle && song.artist && song.subtitle !== song.artist) {
    return `${song.subtitle} · ${song.artist}`;
  }
  return song.subtitle || song.artist;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'SELECT' ||
    tag === 'TEXTAREA' ||
    target.isContentEditable
  );
}

export const SongSelectScreen: React.FC<SongSelectScreenProps> = ({
  playlists,
  activePlaylistId,
  onSelectPlaylist,
  songs,
  records,
  speedTestRecord,
  activeSkin,
  audioMode,
  muted,
  keyboardDisabled = false,
  onToggleMute,
  onOpenSettings,
  onStartSong,
}) => {
  const [bottomTab, setBottomTab] = useState<BottomTab>('music');
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [previewingSongId, setPreviewingSongId] = useState<string | null>(null);
  const [challengePlaylistId, setChallengePlaylistId] =
    useState<PlaylistId>(activePlaylistId);
  const [challengeSongId, setChallengeSongId] = useState<string>(
    () => DEFAULT_CHALLENGE_SONG_IDS[activePlaylistId]
  );

  const songListRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const previewRequestSeqRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      previewRequestSeqRef.current += 1;
      pianoEngine.stopPreview();
      originalAudioEngine.stopPreview();
    };
  }, []);

  const filteredSongs = useMemo(
    () => songs.filter((song) => song.playlistId === activePlaylistId),
    [songs, activePlaylistId]
  );

  useEffect(() => {
    setFocusedIndex(0);
    cardRefs.current = [];
  }, [activePlaylistId]);

  const safeFocusedIndex =
    filteredSongs.length > 0
      ? Math.max(0, Math.min(focusedIndex, filteredSongs.length - 1))
      : 0;

  const challengePlaylistSongs = useMemo(
    () => songs.filter((song) => song.playlistId === challengePlaylistId),
    [songs, challengePlaylistId]
  );

  const selectedChallengeSong = useMemo(() => {
    const direct = challengePlaylistSongs.find((song) => song.id === challengeSongId);
    if (direct) return direct;
    const preferred = challengePlaylistSongs.find(
      (song) => song.id === DEFAULT_CHALLENGE_SONG_IDS[challengePlaylistId]
    );
    return preferred ?? challengePlaylistSongs[0] ?? songs[0] ?? null;
  }, [challengePlaylistSongs, challengeSongId, challengePlaylistId, songs]);

  const totals = useMemo(() => {
    let stars = 0;
    let crowns = 0;
    for (const song of songs) {
      const rec = records[song.id];
      if (rec) {
        stars += rec.stars;
        crowns += rec.crowns;
      }
    }
    return { stars, crowns };
  }, [songs, records]);

  const speedRankLabel =
    speedTestRecord.bestTilesPerSecond > 0
      ? getSpeedRankLabel(speedTestRecord.bestTilesPerSecond)
      : null;

  const stopPreviewIfActive = () => {
    previewRequestSeqRef.current += 1;
    pianoEngine.stopPreview();
    originalAudioEngine.stopPreview();
    if (previewingSongId !== null) {
      setPreviewingSongId(null);
    }
  };

  const handleSwitchPlaylist = (playlistId: PlaylistId) => {
    if (playlistId === activePlaylistId) return;
    pianoEngine.unlock();
    stopPreviewIfActive();
    pianoEngine.playUiClick();
    onSelectPlaylist(playlistId);
    if (songListRef.current) {
      songListRef.current.scrollTop = 0;
    }
  };

  const handleSwitchChallengePlaylist = (playlistId: PlaylistId) => {
    if (playlistId === challengePlaylistId) return;
    pianoEngine.unlock();
    stopPreviewIfActive();
    pianoEngine.playUiClick();
    setChallengePlaylistId(playlistId);
    setChallengeSongId(DEFAULT_CHALLENGE_SONG_IDS[playlistId]);
  };

  const handleSwitchBottomTab = (tab: BottomTab) => {
    if (tab === bottomTab) return;
    pianoEngine.unlock();
    stopPreviewIfActive();
    pianoEngine.playUiClick();
    if (tab === 'challenge') {
      setChallengePlaylistId(activePlaylistId);
      setChallengeSongId(DEFAULT_CHALLENGE_SONG_IDS[activePlaylistId]);
    }
    setBottomTab(tab);
  };

  const handleTogglePreview = (song: SongDefinition) => {
    pianoEngine.unlock();
    const isAlreadyPreviewing =
      previewingSongId === song.id ||
      pianoEngine.isPreviewingSong(song.id) ||
      originalAudioEngine.isPreviewingSong(song.id);

    if (isAlreadyPreviewing) {
      stopPreviewIfActive();
      return;
    }

    const reqSeq = ++previewRequestSeqRef.current;
    pianoEngine.stopPreview();
    originalAudioEngine.stopPreview();
    setPreviewingSongId(song.id);

    const onEnd = () => {
      if (previewRequestSeqRef.current === reqSeq) {
        setPreviewingSongId((current) => (current === song.id ? null : current));
      }
    };

    if (audioMode === 'original') {
      void originalAudioEngine.startPreview(song.id, onEnd, song.audioUrl).then((started) => {
        if (previewRequestSeqRef.current !== reqSeq) {
          if (started) {
            originalAudioEngine.stopPreview();
          }
          return;
        }
        if (!started) {
          pianoEngine.startPreview(song, onEnd);
        }
      });
      return;
    }

    pianoEngine.startPreview(song, onEnd);
  };

  const handleLaunchSong = (song: SongDefinition, mode: GameMode) => {
    pianoEngine.unlock();
    stopPreviewIfActive();
    pianoEngine.playUiClick();
    onStartSong(song, mode);
  };

  const handleOpenSettingsClick = () => {
    pianoEngine.unlock();
    stopPreviewIfActive();
    pianoEngine.playUiClick();
    onOpenSettings();
  };

  const handleMuteClick = () => {
    pianoEngine.unlock();
    if (!muted) {
      stopPreviewIfActive();
    }
    onToggleMute();
  };

  // Keep latest state & handlers accessible to global desktop keyboard listener
  const keyboardStateRef = useRef({
    bottomTab,
    safeFocusedIndex,
    filteredSongs,
    playlists,
    activePlaylistId,
    challengePlaylistId,
    challengePlaylistSongs,
    selectedChallengeSong,
    handleSwitchPlaylist,
    handleSwitchChallengePlaylist,
    handleSwitchBottomTab,
    handleTogglePreview,
    handleLaunchSong,
    handleOpenSettingsClick,
    handleMuteClick,
    stopPreviewIfActive,
  });
  keyboardStateRef.current = {
    bottomTab,
    safeFocusedIndex,
    filteredSongs,
    playlists,
    activePlaylistId,
    challengePlaylistId,
    challengePlaylistSongs,
    selectedChallengeSong,
    handleSwitchPlaylist,
    handleSwitchChallengePlaylist,
    handleSwitchBottomTab,
    handleTogglePreview,
    handleLaunchSong,
    handleOpenSettingsClick,
    handleMuteClick,
    stopPreviewIfActive,
  };

  useEffect(() => {
    if (keyboardDisabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableTarget(e.target) || isEditableTarget(document.activeElement)) {
        return;
      }

      const state = keyboardStateRef.current;

      // Vertical navigation: ArrowDown / KeyS and ArrowUp / KeyW
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        if (state.bottomTab === 'music' && state.filteredSongs.length > 0) {
          e.preventDefault();
          const nextIdx = (state.safeFocusedIndex + 1) % state.filteredSongs.length;
          setFocusedIndex(nextIdx);
          cardRefs.current[nextIdx]?.scrollIntoView({
            block: 'nearest',
            behavior: e.repeat ? 'auto' : 'smooth',
          });
          return;
        }
        if (
          state.bottomTab === 'challenge' &&
          state.challengePlaylistSongs.length > 0 &&
          state.selectedChallengeSong
        ) {
          e.preventDefault();
          const curIdx = state.challengePlaylistSongs.findIndex(
            (s) => s.id === state.selectedChallengeSong?.id
          );
          const nextIdx =
            ((curIdx >= 0 ? curIdx : 0) + 1) % state.challengePlaylistSongs.length;
          state.stopPreviewIfActive();
          setChallengeSongId(state.challengePlaylistSongs[nextIdx].id);
          return;
        }
      }

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (state.bottomTab === 'music' && state.filteredSongs.length > 0) {
          e.preventDefault();
          const nextIdx =
            (state.safeFocusedIndex - 1 + state.filteredSongs.length) %
            state.filteredSongs.length;
          setFocusedIndex(nextIdx);
          cardRefs.current[nextIdx]?.scrollIntoView({
            block: 'nearest',
            behavior: e.repeat ? 'auto' : 'smooth',
          });
          return;
        }
        if (
          state.bottomTab === 'challenge' &&
          state.challengePlaylistSongs.length > 0 &&
          state.selectedChallengeSong
        ) {
          e.preventDefault();
          const curIdx = state.challengePlaylistSongs.findIndex(
            (s) => s.id === state.selectedChallengeSong?.id
          );
          const nextIdx =
            ((curIdx >= 0 ? curIdx : 0) - 1 + state.challengePlaylistSongs.length) %
            state.challengePlaylistSongs.length;
          state.stopPreviewIfActive();
          setChallengeSongId(state.challengePlaylistSongs[nextIdx].id);
          return;
        }
      }

      if (e.repeat) return;

      // Playlist switching: ArrowLeft / ArrowRight / Tab
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'Tab') {
        if (state.playlists.length > 1) {
          const dir =
            e.code === 'ArrowLeft' || (e.code === 'Tab' && e.shiftKey) ? -1 : 1;
          if (state.bottomTab === 'music') {
            e.preventDefault();
            const curIdx = state.playlists.findIndex(
              (p) => p.id === state.activePlaylistId
            );
            const nextPlaylist =
              state.playlists[
                ((curIdx >= 0 ? curIdx : 0) + dir + state.playlists.length) %
                  state.playlists.length
              ];
            if (nextPlaylist) {
              state.handleSwitchPlaylist(nextPlaylist.id);
            }
            return;
          }
          if (state.bottomTab === 'challenge') {
            e.preventDefault();
            const curIdx = state.playlists.findIndex(
              (p) => p.id === state.challengePlaylistId
            );
            const nextPlaylist =
              state.playlists[
                ((curIdx >= 0 ? curIdx : 0) + dir + state.playlists.length) %
                  state.playlists.length
              ];
            if (nextPlaylist) {
              state.handleSwitchChallengePlaylist(nextPlaylist.id);
            }
            return;
          }
        }
      }

      // Launch focused song or speed test: Enter
      if (e.code === 'Enter') {
        if (state.bottomTab === 'music') {
          const focusedSong = state.filteredSongs[state.safeFocusedIndex];
          if (focusedSong) {
            e.preventDefault();
            state.handleLaunchSong(focusedSong, 'normal');
          }
          return;
        }
        if (state.bottomTab === 'challenge' && state.selectedChallengeSong) {
          e.preventDefault();
          state.handleLaunchSong(state.selectedChallengeSong, 'speed_test');
          return;
        }
      }

      // Toggle melody preview: KeyP / Space
      if (e.code === 'KeyP' || e.code === 'Space') {
        if (state.bottomTab === 'music') {
          const focusedSong = state.filteredSongs[state.safeFocusedIndex];
          if (focusedSong) {
            e.preventDefault();
            state.handleTogglePreview(focusedSong);
          }
          return;
        }
        if (state.bottomTab === 'challenge' && state.selectedChallengeSong) {
          e.preventDefault();
          state.handleTogglePreview(state.selectedChallengeSong);
          return;
        }
      }

      // Bottom navigation shortcuts: Digit1 / Digit2 / Digit3
      if (e.code === 'Digit1') {
        e.preventDefault();
        state.handleSwitchBottomTab('music');
        return;
      }
      if (e.code === 'Digit2') {
        e.preventDefault();
        state.handleSwitchBottomTab('challenge');
        return;
      }
      if (e.code === 'Digit3') {
        e.preventDefault();
        state.handleOpenSettingsClick();
        return;
      }

      // Mute toggle: KeyM
      if (e.code === 'KeyM') {
        e.preventDefault();
        state.handleMuteClick();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [keyboardDisabled]);

  return (
    <div className="select-screen">
      {/* Ultra-faint ambient pastel light orbs — zero distracting clutter */}
      <div className="select-bg-decor" aria-hidden="true">
        <div className="select-orb select-orb--1" />
        <div className="select-orb select-orb--2" />
      </div>

      {/* Minimalist Piano Tiles 2 Top Area */}
      <header className="select-top">
        {/* Row 1: Translucent Top Pill Tabs + Mute Button */}
        <div className="select-top-row">
          {bottomTab === 'music' ? (
            <nav className="top-tabs" role="tablist" aria-label="歌单切换">
              {playlists.map((playlist) => {
                const isActive = playlist.id === activePlaylistId;
                return (
                  <button
                    key={playlist.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`top-tab ${isActive ? 'top-tab--active' : ''}`}
                    onClick={() => handleSwitchPlaylist(playlist.id)}
                  >
                    {playlist.name}
                  </button>
                );
              })}
            </nav>
          ) : (
            <div className="top-tabs" aria-label="当前模式">
              <span className="top-tab top-tab--active top-tab--static">
                无尽手速测试
              </span>
            </div>
          )}

          <button
            type="button"
            className="top-mute-btn"
            onClick={handleMuteClick}
            aria-label={muted ? '开启声音' : '静音'}
            title={muted ? '开启声音 (M)' : '静音 (M)'}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
        </div>

        {/* Row 2: Twin Translucent Stat Pills (Crowns & Stars) */}
        <div
          className="top-stats-row"
          aria-label={`总计皇冠 ${totals.crowns}，星星 ${totals.stars}`}
        >
          <div className="top-stat-pill">
            <CrownEmblem earned size={17} />
            <span>{totals.crowns}</span>
          </div>
          <div className="top-stat-pill">
            <StarEmblem earned size={16} />
            <span>{totals.stars}</span>
          </div>
        </div>
      </header>

      {/* Middle Scrollable Content */}
      {bottomTab === 'music' ? (
        <main
          ref={songListRef}
          className="song-list"
          role="tabpanel"
          aria-label="曲目列表"
        >
          {filteredSongs.map((song, idx) => {
            const rec = records[song.id];
            const stars = rec?.stars ?? 0;
            const crowns = rec?.crowns ?? 0;
            const isThreeStarCleared = stars >= 3 || crowns > 0;
            const showCrowns = isThreeStarCleared;
            const isPreviewing = previewingSongId === song.id;
            const isFocused = idx === safeFocusedIndex;
            const levelNum = song.levelNumber ?? idx + 1;

            return (
              <article
                key={song.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onClick={() => setFocusedIndex(idx)}
                className={[
                  'song-card',
                  isThreeStarCleared ? 'song-card--gold' : '',
                  isFocused ? 'song-card--focused' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {/* Left Colored Level Square Badge (turns gold ONLY once 3★ is achieved) */}
                <div
                  className={`song-badge ${
                    isThreeStarCleared ? 'song-badge--gold' : 'song-badge--pastel'
                  }`}
                  aria-label={`第 ${levelNum} 关`}
                >
                  <span className="song-badge-num">{levelNum}</span>
                  <BadgeWatermark isGold={isThreeStarCleared} />
                </div>

                {/* Center Title, Subtitle & Clean 3-Emblem Row */}
                <div className="song-center">
                  <h2 className="song-title">{song.title}</h2>
                  <p className="song-subtitle">{getCardSubtitle(song)}</p>
                  <div
                    className="song-medals"
                    aria-label={
                      showCrowns ? `皇冠 ${crowns} / 3` : `星星 ${stars} / 3`
                    }
                  >
                    {[1, 2, 3].map((slot) =>
                      showCrowns ? (
                        <CrownEmblem
                          key={`crown-${slot}`}
                          earned={crowns >= slot}
                          size={20}
                        />
                      ) : (
                        <StarEmblem
                          key={`star-${slot}`}
                          earned={stars >= slot}
                          size={19}
                        />
                      )
                    )}
                  </div>
                </div>

                {/* Right Discreet Preview Ghost + Solid Start Pill */}
                <div className="song-actions">
                  <button
                    type="button"
                    className={`preview-ghost-btn ${
                      isPreviewing ? 'preview-ghost-btn--active' : ''
                    }`}
                    onClick={() => handleTogglePreview(song)}
                    aria-label={
                      isPreviewing ? `停止试听 ${song.title}` : `试听 ${song.title}`
                    }
                    title={isPreviewing ? '停止试听 (P / Space)' : '试听旋律 (P / Space)'}
                  >
                    {isPreviewing ? (
                      <span className="eq-bars eq-bars--mini" aria-hidden="true">
                        <span className="eq-bar" />
                        <span className="eq-bar" />
                        <span className="eq-bar" />
                      </span>
                    ) : (
                      <Music size={16} strokeWidth={2.2} />
                    )}
                  </button>

                  <button
                    type="button"
                    className="play-pill-btn"
                    onClick={() => handleLaunchSong(song, 'normal')}
                  >
                    开始
                  </button>
                </div>
              </article>
            );
          })}
        </main>
      ) : (
        <main className="challenge-view" aria-label="无尽手速测试">
          <section className="challenge-hero-card">
            <div className="challenge-hero-head">
              <div className="challenge-hero-icon" aria-hidden="true">
                <Zap size={24} fill="currentColor" strokeWidth={2} />
              </div>
              <h2 className="challenge-hero-title">无尽手速测试</h2>
              <p className="challenge-hero-sub">速度持续飙升 · 测出你的极限手速</p>
            </div>

            <div className="challenge-record-box">
              {speedTestRecord.bestTilesPerSecond > 0 ? (
                <>
                  <span className="challenge-record-label">历史最高手速</span>
                  <div className="challenge-record-value-row">
                    <strong className="challenge-record-num">
                      {speedTestRecord.bestTilesPerSecond.toFixed(2)}
                    </strong>
                    <span className="challenge-record-unit">块/秒</span>
                  </div>
                  {speedRankLabel && (
                    <span className="speed-rank-pill">{speedRankLabel}</span>
                  )}
                  <p className="challenge-record-meta">
                    最高分 {speedTestRecord.bestScore} · 最高连击{' '}
                    {speedTestRecord.bestCombo}
                  </p>
                </>
              ) : (
                <>
                  <span className="challenge-waiting-pill">等待挑战</span>
                  <p className="challenge-record-meta">
                    3.0 → 5.0 → 8.0+ 块/秒 · 无尽加速冲刺
                  </p>
                </>
              )}
            </div>

            {/* Clean Song Picker */}
            {selectedChallengeSong && (
              <div className="challenge-picker">
                <div className="challenge-picker-head">
                  <span className="challenge-picker-label">选择测速曲目</span>
                  <div className="challenge-playlist-pills" role="group" aria-label="测速歌单">
                    {playlists.map((playlist) => {
                      const active = playlist.id === challengePlaylistId;
                      return (
                        <button
                          key={playlist.id}
                          type="button"
                          className={`challenge-playlist-pill ${
                            active ? 'challenge-playlist-pill--active' : ''
                          }`}
                          onClick={() => handleSwitchChallengePlaylist(playlist.id)}
                        >
                          {playlist.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="challenge-select-row">
                  <div className="challenge-select-wrap">
                    <select
                      className="challenge-select"
                      aria-label="选择测速歌曲"
                      value={selectedChallengeSong.id}
                      onChange={(e) => {
                        stopPreviewIfActive();
                        setChallengeSongId(e.target.value);
                      }}
                    >
                      {challengePlaylistSongs.map((song, idx) => (
                        <option key={song.id} value={song.id}>
                          {song.levelNumber ?? idx + 1}. {song.title}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="challenge-select-chevron"
                      aria-hidden="true"
                    />
                  </div>

                  <button
                    type="button"
                    className={`preview-ghost-btn preview-ghost-btn--boxed ${
                      previewingSongId === selectedChallengeSong.id
                        ? 'preview-ghost-btn--active'
                        : ''
                    }`}
                    onClick={() => handleTogglePreview(selectedChallengeSong)}
                    aria-label={
                      previewingSongId === selectedChallengeSong.id
                        ? `停止试听 ${selectedChallengeSong.title}`
                        : `试听 ${selectedChallengeSong.title}`
                    }
                    title={
                      previewingSongId === selectedChallengeSong.id
                        ? '停止试听'
                        : '试听旋律'
                    }
                  >
                    {previewingSongId === selectedChallengeSong.id ? (
                      <span className="eq-bars eq-bars--mini" aria-hidden="true">
                        <span className="eq-bar" />
                        <span className="eq-bar" />
                        <span className="eq-bar" />
                      </span>
                    ) : (
                      <Music size={16} strokeWidth={2.2} />
                    )}
                  </button>
                </div>
              </div>
            )}

            {selectedChallengeSong && (
              <button
                type="button"
                className="challenge-start-btn"
                onClick={() => handleLaunchSong(selectedChallengeSong, 'speed_test')}
              >
                <Zap size={17} fill="currentColor" strokeWidth={2.2} />
                <span>开始测速</span>
              </button>
            )}
          </section>
        </main>
      )}

      {/* Clean 3-Item Piano Tiles 2 Bottom Navigation Bar */}
      <nav className="bottom-nav" aria-label="主导航">
        <button
          type="button"
          className={`bottom-nav-item ${
            bottomTab === 'music' ? 'bottom-nav-item--active' : ''
          }`}
          onClick={() => handleSwitchBottomTab('music')}
          aria-current={bottomTab === 'music' ? 'page' : undefined}
          title="音乐 (1)"
        >
          <span className="bottom-nav-icon" aria-hidden="true">
            <Music size={20} strokeWidth={2.2} />
          </span>
          <span className="bottom-nav-label">音乐</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-item ${
            bottomTab === 'challenge' ? 'bottom-nav-item--active' : ''
          }`}
          onClick={() => handleSwitchBottomTab('challenge')}
          aria-current={bottomTab === 'challenge' ? 'page' : undefined}
          title="挑战 (2)"
        >
          <span className="bottom-nav-icon" aria-hidden="true">
            <Trophy size={20} strokeWidth={2.2} />
          </span>
          <span className="bottom-nav-label">挑战</span>
        </button>

        <button
          type="button"
          className="bottom-nav-item"
          onClick={handleOpenSettingsClick}
          title={`皮肤与键位设置（当前：${activeSkin.name}）(3)`}
        >
          <span className="bottom-nav-icon bottom-nav-icon--settings" aria-hidden="true">
            <Settings size={20} strokeWidth={2.2} />
            <span
              className="bottom-nav-skin-dot"
              style={{ background: activeSkin.swatchGradient }}
            />
          </span>
          <span className="bottom-nav-label">设置</span>
        </button>
      </nav>
    </div>
  );
};
