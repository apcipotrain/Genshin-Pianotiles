import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  FolderUp,
  Keyboard,
  Link2,
  Music2,
  Palette,
  Play,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import type { AudioMode, KeyBindings, LaneIndex, SongDefinition } from '../types/game';
import { SKIN_THEMES, type SkinId } from '../theme/skins';
import { pianoEngine } from '../audio/pianoEngine';
import {
  originalAudioEngine,
  type OriginalTrackInfo,
} from '../audio/originalAudioEngine';
import { DEFAULT_KEY_BINDINGS, formatKeyCodeLabel } from '../utils/storage';

interface SettingsModalProps {
  activeSkinId: SkinId;
  onSelectSkin: (skinId: SkinId) => void;
  audioMode: AudioMode;
  onChangeAudioMode: (mode: AudioMode) => void;
  songs: SongDefinition[];
  keyBindings: KeyBindings;
  onChangeKeyBindings: (next: KeyBindings) => void;
  onClose: () => void;
}

const LANE_META: ReadonlyArray<{ lane: LaneIndex; name: string }> = [
  { lane: 0, name: '轨道 1' },
  { lane: 1, name: '轨道 2' },
  { lane: 2, name: '轨道 3' },
  { lane: 3, name: '轨道 4' },
];

const IGNORED_REBIND_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'CapsLock',
  'Tab',
  'Enter',
]);

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'SELECT' ||
    tag === 'TEXTAREA' ||
    target.isContentEditable
  );
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  activeSkinId,
  onSelectSkin,
  audioMode,
  onChangeAudioMode,
  songs,
  keyBindings,
  onChangeKeyBindings,
  onClose,
}) => {
  const [capturingLane, setCapturingLane] = useState<LaneIndex | null>(null);
  const [selectedSongId, setSelectedSongId] = useState<string>(
    () => songs[0]?.id ?? ''
  );
  const [boundTracks, setBoundTracks] = useState<Record<string, OriginalTrackInfo>>(
    () => originalAudioEngine.listBoundTracks()
  );
  const [previewingTrackId, setPreviewingTrackId] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState<string>('');
  const [audioBusy, setAudioBusy] = useState<boolean>(false);
  const [audioFeedback, setAudioFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isDefaultBindings = useMemo(
    () => keyBindings.every((code, idx) => code === DEFAULT_KEY_BINDINGS[idx]),
    [keyBindings]
  );

  const activeSkinName = useMemo(
    () => SKIN_THEMES.find((skin) => skin.id === activeSkinId)?.name ?? SKIN_THEMES[0].name,
    [activeSkinId]
  );

  const boundCount = useMemo(
    () => songs.reduce((acc, s) => acc + (boundTracks[s.id] ? 1 : 0), 0),
    [songs, boundTracks]
  );

  const selectedTrackInfo: OriginalTrackInfo | null = selectedSongId
    ? (boundTracks[selectedSongId] ?? originalAudioEngine.getBoundTrackInfo(selectedSongId))
    : null;

  useEffect(() => {
    let active = true;
    void originalAudioEngine.init().then(() => {
      if (active) {
        setBoundTracks(originalAudioEngine.listBoundTracks());
      }
    });
    return () => {
      active = false;
      originalAudioEngine.stopPreview();
    };
  }, []);

  useEffect(() => {
    if (songs.length > 0 && !songs.some((s) => s.id === selectedSongId)) {
      setSelectedSongId(songs[0].id);
    }
  }, [songs, selectedSongId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (capturingLane === null) {
        if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;

        if (isEditableElement(e.target) || isEditableElement(document.activeElement)) {
          if (e.code === 'Escape' && document.activeElement instanceof HTMLElement) {
            e.preventDefault();
            document.activeElement.blur();
          }
          return;
        }

        if (e.code === 'Escape' || e.code === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          pianoEngine.playUiClick();
          originalAudioEngine.stopPreview();
          onClose();
          return;
        }

        const digitMatch = /^Digit([1-5])$/.exec(e.code);
        if (digitMatch) {
          const skinIndex = Number(digitMatch[1]) - 1;
          const targetSkin = SKIN_THEMES[skinIndex];
          if (targetSkin) {
            e.preventDefault();
            e.stopPropagation();
            pianoEngine.unlock();
            pianoEngine.playUiClick();
            onSelectSkin(targetSkin.id);
          }
        }
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape') {
        setCapturingLane(null);
        return;
      }

      if (IGNORED_REBIND_CODES.has(e.code)) {
        return;
      }

      const next: KeyBindings = [
        keyBindings[0],
        keyBindings[1],
        keyBindings[2],
        keyBindings[3],
      ];
      const existingIdx = next.findIndex((code) => code === e.code);
      if (existingIdx !== -1 && existingIdx !== capturingLane) {
        next[existingIdx] = next[capturingLane];
      }
      next[capturingLane] = e.code;

      pianoEngine.playUiClick();
      onChangeKeyBindings(next);
      setCapturingLane(null);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [capturingLane, keyBindings, onChangeKeyBindings, onClose, onSelectSkin]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      pianoEngine.playUiClick();
      originalAudioEngine.stopPreview();
      onClose();
    }
  };

  const handleCloseClick = () => {
    pianoEngine.playUiClick();
    originalAudioEngine.stopPreview();
    onClose();
  };

  const handleAudioModePick = (nextMode: AudioMode) => {
    if (nextMode === audioMode) return;
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    originalAudioEngine.stopPreview();
    setPreviewingTrackId(null);
    setAudioFeedback(null);
    onChangeAudioMode(nextMode);
  };

  const handleSongSelectChange = (nextSongId: string) => {
    originalAudioEngine.stopPreview();
    setPreviewingTrackId(null);
    setAudioFeedback(null);
    setSelectedSongId(nextSongId);
  };

  const handleTriggerFileImport = () => {
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedSongId) return;

    setAudioBusy(true);
    setAudioFeedback(null);
    originalAudioEngine.stopPreview();
    setPreviewingTrackId(null);

    try {
      await originalAudioEngine.bindAudioFile(selectedSongId, file);
      setBoundTracks(originalAudioEngine.listBoundTracks());
      setAudioFeedback({ type: 'ok', text: `已导入：${file.name}` });
    } catch {
      setAudioFeedback({ type: 'error', text: '导入失败，请检查音频文件格式' });
    } finally {
      setAudioBusy(false);
    }
  };

  const handleBindUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed || !selectedSongId) return;

    pianoEngine.unlock();
    pianoEngine.playUiClick();
    setAudioBusy(true);
    setAudioFeedback(null);
    originalAudioEngine.stopPreview();
    setPreviewingTrackId(null);

    try {
      await originalAudioEngine.bindAudioUrl(selectedSongId, trimmed);
      setBoundTracks(originalAudioEngine.listBoundTracks());
      setUrlInput('');
      setAudioFeedback({ type: 'ok', text: '已绑定直链原曲音频' });
    } catch {
      setAudioFeedback({ type: 'error', text: '直链无效或无法访问，请检查 URL' });
    } finally {
      setAudioBusy(false);
    }
  };

  const handleToggleTrackPreview = () => {
    if (!selectedSongId) return;
    pianoEngine.unlock();
    pianoEngine.playUiClick();

    if (
      previewingTrackId === selectedSongId ||
      originalAudioEngine.isPreviewingSong(selectedSongId)
    ) {
      originalAudioEngine.stopPreview();
      setPreviewingTrackId(null);
      return;
    }

    const targetId = selectedSongId;
    const targetSong = songs.find((s) => s.id === targetId);
    setPreviewingTrackId(targetId);
    void originalAudioEngine
      .startPreview(
        targetId,
        () => {
          setPreviewingTrackId((cur) => (cur === targetId ? null : cur));
        },
        targetSong?.audioUrl
      )
      .then((ok) => {
        if (!ok) {
          setPreviewingTrackId((cur) => (cur === targetId ? null : cur));
          setAudioFeedback({ type: 'error', text: '音频无法播放，请重新导入或检查链接' });
        }
      });
  };

  const handleUnbindTrack = async () => {
    if (!selectedSongId) return;
    pianoEngine.playUiClick();
    originalAudioEngine.stopPreview();
    setPreviewingTrackId(null);
    setAudioBusy(true);
    setAudioFeedback(null);

    try {
      await originalAudioEngine.unbindTrack(selectedSongId);
      setBoundTracks(originalAudioEngine.listBoundTracks());
      setAudioFeedback({ type: 'ok', text: '已清除该曲目原曲绑定' });
    } catch {
      setAudioFeedback({ type: 'error', text: '清除失败，请重试' });
    } finally {
      setAudioBusy(false);
    }
  };

  const handleSkinPick = (skinId: SkinId) => {
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    onSelectSkin(skinId);
  };

  const handleLaneClick = (lane: LaneIndex) => {
    pianoEngine.playUiClick();
    setCapturingLane((prev) => (prev === lane ? null : lane));
  };

  const handleResetBindings = () => {
    pianoEngine.playUiClick();
    setCapturingLane(null);
    onChangeKeyBindings([...DEFAULT_KEY_BINDINGS] as KeyBindings);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="全局设置"
      onClick={handleBackdropClick}
    >
      <div
        className="modal-card settings-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="settings-header">
          <div className="settings-title-group">
            <h2 className="settings-title">全局设置</h2>
            <p className="settings-subtitle">自定义音频模式、皮肤主题与键盘四轨</p>
          </div>
          <button
            type="button"
            className="settings-close-btn"
            onClick={handleCloseClick}
            aria-label="关闭设置"
            title="关闭"
          >
            <X size={18} strokeWidth={2.4} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="settings-body">
          {/* Section 1: Audio Mode & Original Track Manager */}
          <section className="settings-section" aria-label="音频模式">
            <div className="settings-section-head">
              <div className="settings-section-title">
                <Music2 size={15} />
                <span>音频模式</span>
              </div>
              <span className="settings-active-pill">
                {audioMode === 'original' ? '原曲音频' : '钢琴合成'}
              </span>
            </div>

            <div className="audio-mode-grid" role="radiogroup" aria-label="音频播放模式">
              <button
                type="button"
                role="radio"
                aria-checked={audioMode === 'piano'}
                className={`audio-mode-option ${
                  audioMode === 'piano' ? 'audio-mode-option--active' : ''
                }`}
                onClick={() => handleAudioModePick('piano')}
              >
                <span className="audio-mode-title">🎹 钢琴合成</span>
                <span className="audio-mode-sub">离线大钢琴音色</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={audioMode === 'original'}
                className={`audio-mode-option ${
                  audioMode === 'original' ? 'audio-mode-option--active' : ''
                }`}
                onClick={() => handleAudioModePick('original')}
              >
                <span className="audio-mode-title">🎵 原曲音频</span>
                <span className="audio-mode-sub">直放原曲 · 不转钢琴</span>
              </button>
            </div>

            {audioMode === 'original' && (
              <div className="original-audio-box">
                <div className="original-audio-head">
                  <span className="original-audio-label">原曲音频管理</span>
                  <span className="original-audio-count">
                    已绑定 {boundCount}/{songs.length}
                  </span>
                </div>

                <div className="original-audio-select-wrap">
                  <select
                    className="original-audio-select"
                    aria-label="选择要绑定原曲音频的曲目"
                    value={selectedSongId}
                    onChange={(e) => handleSongSelectChange(e.target.value)}
                    disabled={audioBusy}
                  >
                    {songs.map((song, idx) => {
                      const playlistPrefix =
                        song.playlistId === 'genshin' ? '原神' : '纯音乐';
                      const boundMark = boundTracks[song.id] || song.audioUrl ? '✓ ' : '';
                      const num = song.levelNumber ?? idx + 1;
                      return (
                        <option key={song.id} value={song.id}>
                          {`${boundMark}${playlistPrefix} · ${num}. ${song.title}`}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown
                    size={15}
                    className="original-audio-select-chevron"
                    aria-hidden="true"
                  />
                </div>

                {(() => {
                  const selectedSongObj = songs.find((s) => s.id === selectedSongId);
                  const builtInUrl = selectedSongObj?.audioUrl;
                  const hasAnyAudio = Boolean(selectedTrackInfo || builtInUrl);
                  return (
                    <>
                      <div
                        className={`original-audio-status ${
                          hasAnyAudio ? 'original-audio-status--bound' : ''
                        }`}
                      >
                        <span className="original-audio-status-dot" aria-hidden="true" />
                        <span className="original-audio-status-text">
                          {selectedTrackInfo
                            ? `自定义绑定：${selectedTrackInfo.label}`
                            : builtInUrl
                              ? `已内置原声：${builtInUrl.split('/').pop()}`
                              : `未绑定（优先读取 public/audio/${selectedSongId || '<id>'}.mp3，其次为 WAV，无音源时使用钢琴）`}
                        </span>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="audio/*"
                        className="sr-only-input"
                        onChange={handleFileChange}
                      />

                      <div className="original-audio-actions">
                        <button
                          type="button"
                          className="original-audio-btn original-audio-btn--primary"
                          onClick={handleTriggerFileImport}
                          disabled={audioBusy || !selectedSongId}
                        >
                          <FolderUp size={13} />
                          <span>{builtInUrl ? '替换本地音频' : '导入本地音频'}</span>
                        </button>

                        {hasAnyAudio && (
                          <button
                            type="button"
                            className={`original-audio-btn ${
                              previewingTrackId === selectedSongId
                                ? 'original-audio-btn--playing'
                                : ''
                            }`}
                            onClick={handleToggleTrackPreview}
                            disabled={audioBusy}
                          >
                            {previewingTrackId === selectedSongId ? (
                              <>
                                <Square size={11} fill="currentColor" />
                                <span>停止</span>
                              </>
                            ) : (
                              <>
                                <Play size={12} fill="currentColor" />
                                <span>试听</span>
                              </>
                            )}
                          </button>
                        )}

                        {selectedTrackInfo && (
                          <button
                            type="button"
                            className="original-audio-btn original-audio-btn--danger"
                            onClick={() => void handleUnbindTrack()}
                            disabled={audioBusy}
                            aria-label="清除当前曲目自定义原曲绑定"
                          >
                            <Trash2 size={12} />
                            <span>恢复默认</span>
                          </button>
                        )}
                      </div>
                    </>
                  );
                })()}

                <div className="original-audio-url-row">
                  <div className="original-audio-url-input-wrap">
                    <Link2 size={13} className="original-audio-url-icon" aria-hidden="true" />
                    <input
                      type="url"
                      className="original-audio-url-input"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleBindUrl();
                        }
                      }}
                      placeholder="粘贴直链 .mp3 / .ogg / .wav URL"
                      disabled={audioBusy}
                      aria-label="原曲音频直链地址"
                    />
                  </div>
                  <button
                    type="button"
                    className="original-audio-url-btn"
                    onClick={() => void handleBindUrl()}
                    disabled={audioBusy || urlInput.trim().length === 0 || !selectedSongId}
                  >
                    绑定
                  </button>
                </div>

                {audioFeedback && (
                  <p
                    className={`original-audio-feedback ${
                      audioFeedback.type === 'error'
                        ? 'original-audio-feedback--error'
                        : 'original-audio-feedback--ok'
                    }`}
                  >
                    {audioFeedback.text}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Section 2: Skin Theme Picker */}
          <section className="settings-section" aria-label="皮肤主题">
            <div className="settings-section-head">
              <div className="settings-section-title">
                <Palette size={15} />
                <span>皮肤主题</span>
              </div>
              <span className="settings-active-pill">{activeSkinName}</span>
            </div>

            <div className="skin-grid">
              {SKIN_THEMES.map((skin, skinIdx) => {
                const isSelected = skin.id === activeSkinId;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    className={`skin-card ${isSelected ? 'skin-card--active' : ''}`}
                    onClick={() => handleSkinPick(skin.id)}
                    aria-pressed={isSelected}
                  >
                    <div
                      className="skin-preview"
                      style={{ background: skin.swatchGradient }}
                    >
                      <kbd className="kbd-hint skin-kbd-hint">{skinIdx + 1}</kbd>
                      {/* Miniature piano-key accents */}
                      <div className="skin-preview-lanes" aria-hidden="true">
                        <span className="skin-preview-dot skin-preview-dot--light" />
                        <span className="skin-preview-dot skin-preview-dot--dark" />
                        <span className="skin-preview-dot skin-preview-dot--light" />
                        <span className="skin-preview-dot skin-preview-dot--dark" />
                      </div>

                      {isSelected && (
                        <span className="skin-check-badge" aria-label="当前使用">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </div>

                    <div className="skin-info">
                      <span className="skin-name">{skin.name}</span>
                      <span className="skin-sub">{skin.subtitle}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 2: 4-Key Bindings */}
          <section className="settings-section" aria-label="键位设置">
            <div className="settings-section-head">
              <div className="settings-section-title">
                <Keyboard size={15} />
                <span>键位设置</span>
              </div>
              <button
                type="button"
                className="settings-reset-btn"
                onClick={handleResetBindings}
                disabled={isDefaultBindings}
              >
                <RotateCcw size={12} />
                <span>恢复默认</span>
              </button>
            </div>

            <div className="keybind-grid">
              {LANE_META.map(({ lane, name }) => {
                const isArmed = capturingLane === lane;
                const keyLabel = formatKeyCodeLabel(keyBindings[lane]);

                return (
                  <button
                    key={lane}
                    type="button"
                    className={`keybind-slot ${isArmed ? 'keybind-slot--armed' : ''}`}
                    onClick={() => handleLaneClick(lane)}
                    aria-pressed={isArmed}
                    aria-label={`${name}，当前按键 ${keyLabel}`}
                  >
                    <span className="keybind-slot-lane">{name}</span>
                    <span
                      className={`keybind-slot-cap ${
                        isArmed ? 'keybind-slot-cap--prompt' : ''
                      }`}
                    >
                      {isArmed ? '请按键...' : keyLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <p
              className={`settings-keybind-hint ${
                capturingLane !== null ? 'settings-keybind-hint--armed' : ''
              }`}
            >
              {capturingLane !== null
                ? `正在修改轨道 ${capturingLane + 1}，请按下新按键（按 Esc 取消）`
                : '点击任意轨道槽位后按下键盘按键即可修改；移动端直接触控四轨。'}
            </p>
          </section>
        </div>

        {/* Footer CTA */}
        <div className="settings-footer">
          <button
            type="button"
            className="pt-btn pt-btn--primary"
            onClick={handleCloseClick}
          >
            <span>完成</span>
            <kbd className="kbd-hint">Esc</kbd>
          </button>
        </div>
      </div>
    </div>
  );
};
