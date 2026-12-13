import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Music,
  Play,
  Settings,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {
  GameMode,
  KeyBindings,
  LaneIndex,
  PlaylistDefinition,
  PlaylistId,
  SongDefinition,
  SongRecord,
  SpeedTestRecord,
} from '../types/game';
import type { SkinTheme } from '../theme/skins';
import { pianoEngine } from '../audio/pianoEngine';
import { resolveSongSpeedProfile } from '../songs/speedProfiles';
import { formatKeyCodeLabel, getSpeedRankLabel } from '../utils/storage';

interface SongSelectScreenProps {
  playlists: PlaylistDefinition[];
  activePlaylistId: PlaylistId;
  onSelectPlaylist: (playlistId: PlaylistId) => void;
  songs: SongDefinition[];
  records: Record<string, SongRecord>;
  speedTestRecord: SpeedTestRecord;
  keyBindings: KeyBindings;
  activeSkin: SkinTheme;
  muted: boolean;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onStartSong: (song: SongDefinition, mode: GameMode) => void;
}

const LANE_INDICES: readonly LaneIndex[] = [0, 1, 2, 3];

const PLAYLIST_ICONS: Record<PlaylistId, string> = {
  'pure-music': '🎹',
  genshin: '✦',
};

const PLAYLIST_FEATURED_SONG_IDS: Record<PlaylistId, string> = {
  'pure-music': 'river-flows-in-you',
  genshin: 'moonlike-smile',
};

const FLOATING_NOTES: Array<{
  symbol: string;
  left: string;
  size: number;
  dur: string;
  delay: string;
  drift: string;
}> = [
  { symbol: '♪', left: '10%', size: 22, dur: '13s', delay: '-2s', drift: '18px' },
  { symbol: '♫', left: '26%', size: 28, dur: '16s', delay: '-8s', drift: '-22px' },
  { symbol: '♪', left: '46%', size: 18, dur: '12s', delay: '-5s', drift: '14px' },
  { symbol: '♫', left: '68%', size: 26, dur: '15s', delay: '-11s', drift: '-16px' },
  { symbol: '♩', left: '84%', size: 20, dur: '14s', delay: '-3s', drift: '20px' },
  { symbol: '♪', left: '92%', size: 24, dur: '17s', delay: '-9s', drift: '-14px' },
];

function StarEmblem({ earned, size = 18 }: { earned: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 2.4l2.84 5.75 6.35.92-4.6 4.48 1.09 6.32L12 16.88l-5.68 2.99 1.09-6.32-4.6-4.48 6.35-.92L12 2.4z"
        fill={earned ? '#FFCA28' : '#D4E1EE'}
        stroke={earned ? '#E68A00' : '#B6C7D8'}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {earned && (
        <path
          d="M12 4.3l1.95 3.96 4.36.63-3.15 3.07.75 4.34L12 14.25"
          fill="#FFF3B0"
          opacity="0.45"
        />
      )}
    </svg>
  );
}

function CrownEmblem({ earned, size = 19 }: { earned: boolean; size?: number }) {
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
        fill={earned ? '#FFCA28' : '#D4E1EE'}
        stroke={earned ? '#D97706' : '#B6C7D8'}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <rect
        x="3.6"
        y="18.2"
        width="16.8"
        height="2.4"
        rx="1.2"
        fill={earned ? '#F59E0B' : '#C3D3E2'}
      />
      <circle cx="12" cy="4.4" r="1.4" fill={earned ? '#FFF3B0' : '#C3D3E2'} />
      <circle cx="2.5" cy="7.6" r="1.15" fill={earned ? '#FFE082' : '#C3D3E2'} />
      <circle cx="21.5" cy="7.6" r="1.15" fill={earned ? '#FFE082' : '#C3D3E2'} />
    </svg>
  );
}

export const SongSelectScreen: React.FC<SongSelectScreenProps> = ({
  playlists,
  activePlaylistId,
  onSelectPlaylist,
  songs,
  records,
  speedTestRecord,
  keyBindings,
  activeSkin,
  muted,
  onToggleMute,
  onOpenSettings,
  onStartSong,
}) => {
  const [previewingSongId, setPreviewingSongId] = useState<string | null>(null);
  const [expandedSongIds, setExpandedSongIds] = useState<Record<string, boolean>>({});
  const songListRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return () => {
      pianoEngine.stopPreview();
    };
  }, []);

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activePlaylistId) ?? playlists[0],
    [playlists, activePlaylistId]
  );

  const playlistCounts = useMemo(() => {
    const counts: Record<PlaylistId, number> = {
      'pure-music': 0,
      genshin: 0,
    };
    for (const song of songs) {
      counts[song.playlistId] = (counts[song.playlistId] ?? 0) + 1;
    }
    return counts;
  }, [songs]);

  const filteredSongs = useMemo(
    () => songs.filter((song) => song.playlistId === activePlaylistId),
    [songs, activePlaylistId]
  );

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

  const playlistTotals = useMemo(() => {
    let stars = 0;
    let crowns = 0;
    for (const song of filteredSongs) {
      const rec = records[song.id];
      if (rec) {
        stars += rec.stars;
        crowns += rec.crowns;
      }
    }
    return {
      stars,
      crowns,
      maxMedals: filteredSongs.length * 3,
    };
  }, [filteredSongs, records]);

  const featuredSong = useMemo(() => {
    const preferredId = PLAYLIST_FEATURED_SONG_IDS[activePlaylistId];
    return (
      filteredSongs.find((song) => song.id === preferredId) ??
      filteredSongs[0] ??
      songs[0] ??
      null
    );
  }, [filteredSongs, songs, activePlaylistId]);
  const speedRankLabel =
    speedTestRecord.bestTilesPerSecond > 0
      ? getSpeedRankLabel(speedTestRecord.bestTilesPerSecond)
      : null;

  const handleSwitchPlaylist = (playlistId: PlaylistId) => {
    if (playlistId === activePlaylistId) {
      return;
    }
    pianoEngine.unlock();
    pianoEngine.stopPreview();
    setPreviewingSongId(null);
    pianoEngine.playUiClick();
    onSelectPlaylist(playlistId);
    if (songListRef.current) {
      songListRef.current.scrollTop = 0;
    }
  };

  const handleTogglePreview = (song: SongDefinition) => {
    pianoEngine.unlock();
    if (previewingSongId === song.id || pianoEngine.isPreviewingSong(song.id)) {
      pianoEngine.stopPreview();
      setPreviewingSongId(null);
      return;
    }

    setPreviewingSongId(song.id);
    pianoEngine.startPreview(song, () => {
      setPreviewingSongId((current) => (current === song.id ? null : current));
    });
  };

  const handleToggleExpand = (songId: string) => {
    setExpandedSongIds((prev) => ({
      ...prev,
      [songId]: !prev[songId],
    }));
  };

  const handleLaunchSong = (song: SongDefinition, mode: GameMode) => {
    pianoEngine.unlock();
    pianoEngine.stopPreview();
    setPreviewingSongId(null);
    pianoEngine.playUiClick();
    onStartSong(song, mode);
  };

  const handleOpenSettingsClick = () => {
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    onOpenSettings();
  };

  const handleMuteClick = () => {
    pianoEngine.unlock();
    if (!muted && previewingSongId) {
      pianoEngine.stopPreview();
      setPreviewingSongId(null);
    }
    onToggleMute();
  };

  return (
    <div className="select-screen">
      {/* Ambient sky clouds & drifting notes */}
      <div className="select-bg-decor" aria-hidden="true">
        <div className="select-cloud select-cloud--1" />
        <div className="select-cloud select-cloud--2" />
        <div className="select-cloud select-cloud--3" />
        {FLOATING_NOTES.map((note, idx) => (
          <span
            key={idx}
            className="floating-note"
            style={
              {
                left: note.left,
                fontSize: `${note.size}px`,
                '--dur': note.dur,
                '--delay': note.delay,
                '--drift': note.drift,
              } as React.CSSProperties
            }
          >
            {note.symbol}
          </span>
        ))}
      </div>

      {/* Minimalist Piano Tiles 2 Header */}
      <header className="select-header">
        <div className="brand-group">
          <div className="brand-piano-badge" aria-hidden="true">
            <span className="brand-key-white" />
            <span className="brand-key-white" />
            <span className="brand-key-white" />
            <span className="brand-key-black brand-key-black--1" />
            <span className="brand-key-black brand-key-black--2" />
          </div>
          <div className="brand-text">
            <h1 className="brand-title">钢琴块 2</h1>
            <span className="brand-subtitle">PIANO TILES</span>
          </div>
        </div>

        <div className="header-actions">
          <div className="stats-pill" aria-label={`星星 ${totals.stars}，皇冠 ${totals.crowns}`}>
            <span className="stats-pill-item">
              <StarEmblem earned size={15} />
              <span>{totals.stars}</span>
            </span>
            <span className="stats-pill-item">
              <CrownEmblem earned size={16} />
              <span>{totals.crowns}</span>
            </span>
          </div>

          <button
            type="button"
            className="icon-circle-btn"
            onClick={handleMuteClick}
            aria-label={muted ? '开启声音' : '静音'}
            title={muted ? '开启声音' : '静音'}
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>

          <button
            type="button"
            className="icon-circle-btn icon-circle-btn--settings"
            onClick={handleOpenSettingsClick}
            aria-label="全局设置"
            title={`皮肤与键位设置（当前：${activeSkin.name}）`}
          >
            <Settings size={17} />
            <span
              className="settings-skin-dot"
              style={{ background: activeSkin.swatchGradient }}
              aria-hidden="true"
            />
          </button>
        </div>
      </header>

      {/* Segmented Playlist Switcher */}
      <nav className="playlist-tabs" role="tablist" aria-label="歌单切换">
        {playlists.map((playlist) => {
          const isActive = playlist.id === activePlaylistId;
          const count = playlistCounts[playlist.id] ?? 0;

          return (
            <button
              key={playlist.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`playlist-tab ${isActive ? 'playlist-tab--active' : ''}`}
              onClick={() => handleSwitchPlaylist(playlist.id)}
            >
              <span className="playlist-tab-icon" aria-hidden="true">
                {PLAYLIST_ICONS[playlist.id]}
              </span>
              <span className="playlist-tab-name">{playlist.name}</span>
              <span className="playlist-tab-count">{count}</span>
            </button>
          );
        })}
      </nav>

      {/* Compact Playlist Summary Strip */}
      {activePlaylist && (
        <div className="playlist-banner">
          <div className="playlist-banner-info">
            <span className="playlist-banner-sub">{activePlaylist.subtitle}</span>
            <div className="playlist-banner-progress">
              <span>本歌单</span>
              <span className="playlist-progress-item">
                <StarEmblem earned={playlistTotals.stars > 0} size={12} />
                <span>
                  {playlistTotals.stars}/{playlistTotals.maxMedals}
                </span>
              </span>
              <span className="playlist-progress-sep" aria-hidden="true">
                ·
              </span>
              <span className="playlist-progress-item">
                <CrownEmblem earned={playlistTotals.crowns > 0} size={13} />
                <span>
                  {playlistTotals.crowns}/{playlistTotals.maxMedals}
                </span>
              </span>
            </div>
          </div>

          <a
            className="playlist-source-btn"
            href={activePlaylist.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={activePlaylist.sourceLabel}
          >
            <span>B站合集</span>
            <ExternalLink size={11} />
          </a>
        </div>
      )}

      {/* Scrollable Speed Test Banner + Song Card List */}
      <main
        ref={songListRef}
        className="song-list"
        role="tabpanel"
        aria-label={activePlaylist ? `${activePlaylist.name}歌单曲目` : '曲目列表'}
      >
        {/* Compact Endless Speed Test Quick-Launch Banner */}
        {featuredSong && (
          <section className="speed-card--compact" aria-label="无尽手速测试">
            <div className="speed-compact-left">
              <div className="speed-compact-emblem" aria-hidden="true">
                <Zap size={18} fill="currentColor" strokeWidth={2.2} />
              </div>

              <div className="speed-compact-info">
                <div className="speed-compact-title-row">
                  <h2 className="speed-compact-title">无尽手速测试</h2>
                  {speedRankLabel && (
                    <span className="speed-rank-pill speed-rank-pill--compact">
                      {speedRankLabel}
                    </span>
                  )}
                </div>

                {speedTestRecord.bestTilesPerSecond > 0 ? (
                  <p className="speed-compact-stat">
                    最高手速{' '}
                    <strong>{speedTestRecord.bestTilesPerSecond.toFixed(2)}</strong> 块/秒
                  </p>
                ) : (
                  <p className="speed-compact-stat">3.0 → 8.0+ 块/秒 极限挑战</p>
                )}

                <p className="speed-compact-song">当前测速曲：{featuredSong.title}</p>
              </div>
            </div>

            <button
              type="button"
              className="speed-compact-btn"
              onClick={() => handleLaunchSong(featuredSong, 'speed_test')}
            >
              <Zap size={13} fill="currentColor" strokeWidth={2.4} />
              <span>开始测速</span>
            </button>
          </section>
        )}

        {/* Filtered Song Cards */}
        {filteredSongs.map((song, idx) => {
          const rec = records[song.id];
          const stars = rec?.stars ?? 0;
          const crowns = rec?.crowns ?? 0;
          const bestScore = rec?.bestScore ?? 0;
          const bestSpeed = rec?.bestTilesPerSecond ?? 0;
          const crownsUnlocked = stars >= 3 || crowns > 0;
          const isPreviewing = previewingSongId === song.id;
          const isExpanded = Boolean(expandedSongIds[song.id]);
          const report = song.rhythmReport;
          const speedProfile = resolveSongSpeedProfile(song);
          const levelNum = song.levelNumber ?? idx + 1;

          return (
            <article key={song.id} className="song-card">
              <div className="song-card-top">
                <button
                  type="button"
                  className={`preview-btn ${isPreviewing ? 'preview-btn--playing' : ''}`}
                  onClick={() => handleTogglePreview(song)}
                  aria-label={isPreviewing ? `停止试听 ${song.title}` : `试听 ${song.title}`}
                  title={isPreviewing ? '停止试听' : '试听旋律'}
                >
                  {isPreviewing ? (
                    <span className="eq-bars" aria-hidden="true">
                      <span className="eq-bar" />
                      <span className="eq-bar" />
                      <span className="eq-bar" />
                    </span>
                  ) : (
                    <Music size={20} strokeWidth={2.3} />
                  )}
                </button>

                <div className="song-meta">
                  <div className="song-title-row">
                    <span
                      className="song-level-badge"
                      aria-label={`第 ${levelNum} 关`}
                    >
                      第 {levelNum} 关
                    </span>
                    <h2 className="song-title">{song.title}</h2>
                  </div>
                  <p className="song-subtitle">
                    {song.subtitle} · {song.artist}
                  </p>
                  <div className="song-tags">
                    {song.tag && (
                      <span className="song-tag song-tag--category">{song.tag}</span>
                    )}
                    <span className="song-tag">BPM {song.bpm}</span>
                    <span className={`song-tag song-tag--difficulty-${song.difficulty}`}>
                      {song.difficultyLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Dual Star + Crown Progress & Play CTA */}
              <div className="song-card-bottom">
                <div className="song-progress-col">
                  <div
                    className="dual-rating-row"
                    aria-label={`星星 ${stars} 颗${crownsUnlocked ? `，皇冠 ${crowns} 顶` : '，三星通关解锁三冠'}`}
                  >
                    <div className="rating-row">
                      {[1, 2, 3].map((slot) => {
                        const earned = stars >= slot;
                        return (
                          <span
                            key={`star-${slot}`}
                            className={`rating-icon ${earned ? 'rating-icon--earned' : ''}`}
                          >
                            <StarEmblem earned={earned} size={16} />
                          </span>
                        );
                      })}
                    </div>

                    {crownsUnlocked ? (
                      <>
                        <span className="rating-tier-divider" aria-hidden="true" />
                        <div className="rating-row">
                          {[1, 2, 3].map((slot) => {
                            const earned = crowns >= slot;
                            return (
                              <span
                                key={`crown-${slot}`}
                                className={`rating-icon ${earned ? 'rating-icon--earned' : ''}`}
                              >
                                <CrownEmblem earned={earned} size={17} />
                              </span>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <span className="crown-unlock-hint">
                        <CrownEmblem earned={false} size={12} />
                        <span>三星解锁三冠</span>
                      </span>
                    )}
                  </div>

                  {bestScore > 0 ? (
                    <div className="song-best-score">
                      最高分 <strong>{bestScore}</strong>
                      {bestSpeed > 0 && (
                        <>
                          <span className="song-score-dot">·</span>
                          <strong>{bestSpeed.toFixed(2)}</strong> 块/秒
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="song-best-score song-best-score--empty">
                      初速 {speedProfile.initialBps.toFixed(2)} 块/秒 · 等待挑战
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="play-btn"
                  onClick={() => handleLaunchSong(song, 'normal')}
                >
                  <Play size={14} fill="currentColor" strokeWidth={2.5} />
                  <span>开始</span>
                </button>
              </div>

              {/* Compact Collapsible Rhythm & 4-Lane Strip */}
              <div className="rhythm-accordion">
                <button
                  type="button"
                  className={`rhythm-toggle-bar ${isExpanded ? 'rhythm-toggle-bar--open' : ''}`}
                  onClick={() => handleToggleExpand(song.id)}
                  aria-expanded={isExpanded}
                  aria-label={`${isExpanded ? '收起' : '展开'} ${song.title} 四轨音区详情`}
                >
                  <span className="rhythm-toggle-stats">
                    <span className="rhythm-toggle-stat">
                      <span className="rhythm-dot rhythm-dot--short" />
                      短块 {report.shortTileCount}
                    </span>
                    <span className="rhythm-toggle-sep" aria-hidden="true">
                      ·
                    </span>
                    <span className="rhythm-toggle-stat">
                      <span className="rhythm-dot rhythm-dot--long" />
                      长块 {report.longTileCount}
                    </span>
                    <span className="rhythm-toggle-sep" aria-hidden="true">
                      ·
                    </span>
                    <span className="rhythm-toggle-stat">
                      <span className="rhythm-dot rhythm-dot--double" />
                      双键 {report.doubleTileCount}
                    </span>
                  </span>

                  <span className="rhythm-toggle-action">
                    <span>四轨音区</span>
                    <ChevronDown
                      size={13}
                      className={`rhythm-toggle-chevron ${
                        isExpanded ? 'rhythm-toggle-chevron--open' : ''
                      }`}
                    />
                  </span>
                </button>

                <div
                  className={`rhythm-collapse ${isExpanded ? 'rhythm-collapse--open' : ''}`}
                  aria-hidden={!isExpanded}
                >
                  <div className="rhythm-collapse-inner">
                    <div className="speed-curve-bar" aria-label="关卡速率曲线">
                      <span className="speed-curve-chip">
                        初速 <strong>{speedProfile.initialBps.toFixed(2)}</strong>
                      </span>
                      <span className="speed-curve-arrow" aria-hidden="true">
                        →
                      </span>
                      <span className="speed-curve-chip">
                        三星 <strong>{speedProfile.threeStarBps.toFixed(2)}</strong>
                      </span>
                      <span className="speed-curve-arrow" aria-hidden="true">
                        →
                      </span>
                      <span className="speed-curve-chip">
                        三冠 <strong>{speedProfile.threeCrownBps.toFixed(2)}</strong>
                      </span>
                      <span className="speed-curve-arrow" aria-hidden="true">
                        →
                      </span>
                      <span className="speed-curve-chip speed-curve-chip--endless">
                        ∞ +{speedProfile.endlessGrowthPerLoop.toFixed(2)}/轮
                      </span>
                    </div>

                    <div className="lane-profile-grid">
                      {LANE_INDICES.map((laneIdx) => {
                        const profile =
                          report.laneProfiles.find((p) => p.lane === laneIdx) ??
                          report.laneProfiles[laneIdx];
                        const keyLabel = formatKeyCodeLabel(keyBindings[laneIdx]);

                        return (
                          <div key={laneIdx} className="lane-chip">
                            <div className="lane-chip-top">
                              <span className="lane-chip-key">{keyLabel}</span>
                              <span className="lane-chip-role">
                                {profile?.roleLabel ?? `轨 ${laneIdx + 1}`}
                              </span>
                            </div>
                            <span className="lane-chip-range">
                              {profile?.pitchRange ?? 'AUTO'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {song.sourceUrl && (
                      <a
                        className="song-source-link"
                        href={song.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={isExpanded ? 0 : -1}
                      >
                        <ExternalLink size={11} />
                        <span>旋律参考来源</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </main>

      {/* Subtle Piano Tiles 2 Footer */}
      <footer className="select-footer">
        <div className="select-footer-pill">
          <span>
            桌面端 {keyBindings.map(formatKeyCodeLabel).join(' · ')} 弹奏 · 顶部 ⚙️ 可换皮肤与改键
          </span>
        </div>
      </footer>
    </div>
  );
};
