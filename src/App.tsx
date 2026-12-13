import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AudioMode,
  GameMode,
  GameResult,
  KeyBindings,
  PlaylistId,
  SongDefinition,
  SongRecord,
  SpeedTestRecord,
} from './types/game';
import { PLAYLISTS, SONGS } from './songs';
import { pianoEngine } from './audio/pianoEngine';
import { originalAudioEngine } from './audio/originalAudioEngine';
import { getSkinTheme, type SkinId } from './theme/skins';
import {
  getSpeedRankLabel,
  loadAllRecords,
  loadAudioMode,
  loadKeyBindings,
  loadSkinId,
  loadSpeedTestRecord,
  saveAudioMode,
  saveKeyBindings,
  saveSkinId,
  saveSongResult,
  saveSpeedTestResult,
} from './utils/storage';
import { SongSelectScreen } from './components/SongSelectScreen';
import { GameScreen } from './components/GameScreen';
import { SettingsModal } from './components/SettingsModal';

type AppScreen = 'select' | 'play';

const PLAYLIST_STORAGE_KEY = 'pt2_active_playlist_v1';

function loadInitialPlaylistId(): PlaylistId {
  try {
    const raw = window.localStorage.getItem(PLAYLIST_STORAGE_KEY);
    if (raw === 'pure-music' || raw === 'genshin') {
      return raw;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return 'pure-music';
}

export const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>('select');
  const [activePlaylistId, setActivePlaylistId] = useState<PlaylistId>(() =>
    loadInitialPlaylistId()
  );
  const [selectedSong, setSelectedSong] = useState<SongDefinition | null>(
    () => SONGS[0] ?? null
  );
  const [activeMode, setActiveMode] = useState<GameMode>('normal');
  const [records, setRecords] = useState<Record<string, SongRecord>>(() =>
    loadAllRecords()
  );
  const [speedTestRecord, setSpeedTestRecord] = useState<SpeedTestRecord>(() =>
    loadSpeedTestRecord()
  );
  const [keyBindings, setKeyBindings] = useState<KeyBindings>(() =>
    loadKeyBindings()
  );
  const [skinId, setSkinId] = useState<SkinId>(() => loadSkinId());
  const [audioMode, setAudioMode] = useState<AudioMode>(() => loadAudioMode());
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(() => pianoEngine.isMuted());

  const activeSkin = useMemo(() => getSkinTheme(skinId), [skinId]);

  useEffect(() => {
    void originalAudioEngine.init();
  }, []);

  useEffect(() => {
    originalAudioEngine.setMuted(muted);
  }, [muted]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      pianoEngine.setMuted(next);
      originalAudioEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleChangeAudioMode = useCallback((nextMode: AudioMode) => {
    pianoEngine.stopPreview();
    originalAudioEngine.stopPreview();
    setAudioMode(nextMode);
    saveAudioMode(nextMode);
  }, []);

  const handleChangeKeyBindings = useCallback((next: KeyBindings) => {
    setKeyBindings(next);
    saveKeyBindings(next);
  }, []);

  const handleSelectSkin = useCallback((nextSkinId: SkinId) => {
    setSkinId(nextSkinId);
    saveSkinId(nextSkinId);
  }, []);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const handleSelectPlaylist = useCallback((nextPlaylistId: PlaylistId) => {
    setActivePlaylistId(nextPlaylistId);
    try {
      window.localStorage.setItem(PLAYLIST_STORAGE_KEY, nextPlaylistId);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const handleStartSong = useCallback((song: SongDefinition, mode: GameMode) => {
    pianoEngine.stopPreview();
    originalAudioEngine.stopPreview();
    setSettingsOpen(false);
    setActivePlaylistId(song.playlistId);
    try {
      window.localStorage.setItem(PLAYLIST_STORAGE_KEY, song.playlistId);
    } catch {
      // Ignore storage write errors
    }
    setSelectedSong(song);
    setActiveMode(mode);
    setScreen('play');
  }, []);

  const handleSwitchMode = useCallback((nextMode: GameMode) => {
    pianoEngine.stopPreview();
    originalAudioEngine.stopPreview();
    setActiveMode(nextMode);
  }, []);

  const handleGameComplete = useCallback(
    (rawResult: GameResult): GameResult => {
      const speedRank = getSpeedRankLabel(rawResult.peakTilesPerSecond);

      if (rawResult.mode === 'speed_test') {
        const { record, isNewBest } = saveSpeedTestResult(
          rawResult.peakTilesPerSecond,
          rawResult.score,
          rawResult.maxCombo
        );
        setSpeedTestRecord(record);

        return {
          ...rawResult,
          bestScore: Math.max(rawResult.bestScore, record.bestScore, rawResult.score),
          bestTilesPerSecond: Math.max(
            rawResult.bestTilesPerSecond,
            record.bestTilesPerSecond,
            rawResult.peakTilesPerSecond
          ),
          isNewBest: rawResult.isNewBest || isNewBest,
          speedRank,
        };
      }

      const { record, isNewBest } = saveSongResult(
        rawResult.songId,
        rawResult.score,
        rawResult.stars,
        rawResult.crowns,
        rawResult.maxCombo,
        rawResult.peakTilesPerSecond
      );

      setRecords((prev) => ({
        ...prev,
        [rawResult.songId]: record,
      }));

      return {
        ...rawResult,
        bestScore: Math.max(rawResult.bestScore, record.bestScore, rawResult.score),
        bestTilesPerSecond: Math.max(
          rawResult.bestTilesPerSecond,
          record.bestTilesPerSecond,
          rawResult.peakTilesPerSecond
        ),
        isNewBest: rawResult.isNewBest || isNewBest,
        speedRank,
      };
    },
    []
  );

  const handleExitGame = useCallback(() => {
    pianoEngine.stopPreview();
    originalAudioEngine.stopPreview();
    originalAudioEngine.stop();
    setScreen('select');
  }, []);

  return (
    <div
      className="app-viewport"
      style={activeSkin.cssVars as React.CSSProperties}
    >
      <div className="app-stage">
        {screen === 'play' && selectedSong ? (
          <GameScreen
            song={selectedSong}
            mode={activeMode}
            skin={activeSkin}
            audioMode={audioMode}
            keyBindings={keyBindings}
            muted={muted}
            onToggleMute={handleToggleMute}
            onGameComplete={handleGameComplete}
            onExit={handleExitGame}
            onSwitchMode={handleSwitchMode}
          />
        ) : (
          <SongSelectScreen
            playlists={PLAYLISTS}
            activePlaylistId={activePlaylistId}
            onSelectPlaylist={handleSelectPlaylist}
            songs={SONGS}
            records={records}
            speedTestRecord={speedTestRecord}
            keyBindings={keyBindings}
            activeSkin={activeSkin}
            audioMode={audioMode}
            muted={muted}
            keyboardDisabled={settingsOpen}
            onToggleMute={handleToggleMute}
            onOpenSettings={handleOpenSettings}
            onStartSong={handleStartSong}
          />
        )}

        {settingsOpen && screen === 'select' && (
          <SettingsModal
            activeSkinId={skinId}
            onSelectSkin={handleSelectSkin}
            audioMode={audioMode}
            onChangeAudioMode={handleChangeAudioMode}
            songs={SONGS}
            keyBindings={keyBindings}
            onChangeKeyBindings={handleChangeKeyBindings}
            onClose={handleCloseSettings}
          />
        )}
      </div>
    </div>
  );
};

export default App;
