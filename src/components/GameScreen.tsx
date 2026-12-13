import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Home, Pause, Play, RotateCcw, Volume2, VolumeX, Zap } from 'lucide-react';
import type {
  AudioMode,
  GameMode,
  GameResult,
  HudSnapshot,
  KeyBindings,
  LaneIndex,
  SongDefinition,
} from '../types/game';
import type { SkinTheme } from '../theme/skins';
import { GameEngine } from '../engine/GameEngine';
import { pianoEngine } from '../audio/pianoEngine';
import { formatKeyCodeLabel, getSpeedRankLabel } from '../utils/storage';
import { ResultModal } from './ResultModal';

interface GameScreenProps {
  song: SongDefinition;
  mode: GameMode;
  skin: SkinTheme;
  audioMode: AudioMode;
  keyBindings: KeyBindings;
  muted: boolean;
  onToggleMute: () => void;
  onGameComplete: (result: GameResult) => GameResult;
  onExit: () => void;
  onSwitchMode?: (nextMode: GameMode) => void;
}

const LANE_INDICES: readonly LaneIndex[] = [0, 1, 2, 3];

const SPEED_MILESTONES = [
  { slot: 1, threshold: 3.0, label: '3.0' },
  { slot: 2, threshold: 5.0, label: '5.0' },
  { slot: 3, threshold: 8.0, label: '8.0' },
] as const;

function createInitialHud(mode: GameMode, audioMode: AudioMode): HudSnapshot {
  return {
    mode,
    phase: 'ready',
    score: 0,
    combo: 0,
    maxCombo: 0,
    stars: 0,
    crowns: 0,
    tierProgress: 0,
    tier: 'stars',
    speedMultiplier: 1,
    tilesPerSecond: 0,
    peakTilesPerSecond: 0,
    loopCount: 0,
    accuracy: 100,
    tilesHit: 0,
    shortTilesHit: 0,
    longTilesHit: 0,
    audioMode,
    usingOriginalAudio: false,
  };
}

function computeSpeedGaugePercent(tilesPerSecond: number): number {
  if (tilesPerSecond <= 0) return 0;
  if (tilesPerSecond <= 3.0) {
    return (tilesPerSecond / 3.0) * 33.33;
  }
  if (tilesPerSecond <= 5.0) {
    return 33.33 + ((tilesPerSecond - 3.0) / 2.0) * 33.33;
  }
  return Math.min(100, 66.66 + ((tilesPerSecond - 5.0) / 3.0) * 33.34);
}

function HudStarIcon({ earned }: { earned: boolean }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.4l2.84 5.75 6.35.92-4.6 4.48 1.09 6.32L12 16.88l-5.68 2.99 1.09-6.32-4.6-4.48 6.35-.92L12 2.4z"
        fill={earned ? '#B45309' : 'rgba(52, 68, 100, 0.38)'}
      />
    </svg>
  );
}

function HudCrownIcon({ earned }: { earned: boolean }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.2 18.2L2 8.2l5.2 3.8L12 5.2l4.8 6.8L22 8.2l-1.2 10H3.2z"
        fill={earned ? '#92400E' : 'rgba(52, 68, 100, 0.38)'}
      />
      <rect
        x="3.6"
        y="18.2"
        width="16.8"
        height="2.4"
        rx="1.2"
        fill={earned ? '#92400E' : 'rgba(52, 68, 100, 0.38)'}
      />
    </svg>
  );
}

export const GameScreen: React.FC<GameScreenProps> = ({
  song,
  mode,
  skin,
  audioMode,
  keyBindings,
  muted,
  onToggleMute,
  onGameComplete,
  onExit,
  onSwitchMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pressedLanesRef = useRef<Set<LaneIndex>>(new Set());
  const onGameCompleteRef = useRef(onGameComplete);
  onGameCompleteRef.current = onGameComplete;
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;
  const onToggleMuteRef = useRef(onToggleMute);
  onToggleMuteRef.current = onToggleMute;

  const [hud, setHud] = useState<HudSnapshot>(() => createInitialHud(mode, audioMode));
  const [gameResult, setGameResult] = useState<GameResult | null>(null);

  const hudPhaseRef = useRef(hud.phase);
  hudPhaseRef.current = hud.phase;

  const keyToLaneMap = useMemo(() => {
    const map = new Map<string, LaneIndex>();
    LANE_INDICES.forEach((laneIdx) => {
      const code = keyBindings[laneIdx];
      if (code) {
        map.set(code, laneIdx);
      }
    });
    return map;
  }, [keyBindings]);

  // Mount & manage GameEngine + ResizeObserver
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    setGameResult(null);
    setHud(createInitialHud(mode, audioMode));

    const engine = new GameEngine(
      canvas,
      song,
      {
        onHudUpdate: (snapshot: HudSnapshot) => {
          setHud(snapshot);
        },
        onGameOver: (finalHud: HudSnapshot) => {
          const rawResult: GameResult = {
            songId: song.id,
            mode,
            score: finalHud.score,
            bestScore: finalHud.score,
            isNewBest: false,
            stars: finalHud.stars,
            crowns: finalHud.crowns,
            maxCombo: finalHud.maxCombo,
            accuracy: finalHud.accuracy,
            tilesHit: finalHud.tilesHit,
            shortTilesHit: finalHud.shortTilesHit,
            longTilesHit: finalHud.longTilesHit,
            maxSpeed: finalHud.speedMultiplier,
            peakTilesPerSecond: finalHud.peakTilesPerSecond,
            bestTilesPerSecond: finalHud.peakTilesPerSecond,
            speedRank: getSpeedRankLabel(finalHud.peakTilesPerSecond),
            failReason: finalHud.failReason,
          };
          const merged = onGameCompleteRef.current(rawResult);
          setHud(finalHud);
          setGameResult(merged);
        },
      },
      mode,
      skin,
      audioMode
    );

    engineRef.current = engine;

    const applyResize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        engine.resize(rect.width, rect.height, dpr);
      }
    };

    applyResize();
    engine.start();
    setHud(engine.getHudSnapshot());

    const observer = new ResizeObserver(() => {
      applyResize();
    });
    observer.observe(container);

    const handleVisibilityChange = () => {
      if (document.hidden && hudPhaseRef.current === 'playing') {
        engine.pause();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      observer.disconnect();
      pressedLanesRef.current.clear();
      engine.destroy();
      engineRef.current = null;
    };
  }, [song, mode, skin, audioMode]);

  // Dynamic keyboard bindings + phase-aware desktop shortcuts
  useEffect(() => {
    const releaseAllLanes = () => {
      const engine = engineRef.current;
      if (engine) {
        for (const lane of pressedLanesRef.current) {
          engine.handleLaneKeyUp(lane);
        }
      }
      pressedLanesRef.current.clear();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const engine = engineRef.current;
      if (!engine) return;

      const phase = hudPhaseRef.current;
      if (phase === 'gameover') return;

      // Pause overlay modal shortcuts take priority over lane bindings
      if (phase === 'paused') {
        if (e.repeat) return;

        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
          e.preventDefault();
          pianoEngine.unlock();
          pianoEngine.playUiClick();
          engine.resume();
          return;
        }
        if (e.code === 'KeyR') {
          e.preventDefault();
          pianoEngine.unlock();
          pianoEngine.playUiClick();
          setGameResult(null);
          pressedLanesRef.current.clear();
          engine.restart();
          return;
        }
        if (e.code === 'Backspace' || e.code === 'KeyQ') {
          e.preventDefault();
          pianoEngine.playUiClick();
          onExitRef.current();
          return;
        }
        if (e.code === 'KeyM') {
          e.preventDefault();
          pianoEngine.unlock();
          onToggleMuteRef.current();
          return;
        }
        return;
      }

      // Configured 4-lane gameplay keys take priority while ready / playing
      const lane = keyToLaneMap.get(e.code);
      if (lane !== undefined) {
        if (e.repeat || pressedLanesRef.current.has(lane)) return;

        e.preventDefault();
        pianoEngine.unlock();
        pressedLanesRef.current.add(lane);
        engine.handleLaneKeyDown(lane);
        return;
      }

      if (e.repeat) return;

      if (phase === 'ready') {
        if (e.code === 'Escape' || e.code === 'Backspace') {
          e.preventDefault();
          pianoEngine.playUiClick();
          onExitRef.current();
          return;
        }
        if (e.code === 'KeyM') {
          e.preventDefault();
          pianoEngine.unlock();
          onToggleMuteRef.current();
          return;
        }
      } else if (phase === 'playing') {
        if (e.code === 'Escape' || e.code === 'Space') {
          e.preventDefault();
          releaseAllLanes();
          pianoEngine.playUiClick();
          engine.pause();
          return;
        }
        if (e.code === 'KeyM') {
          e.preventDefault();
          pianoEngine.unlock();
          onToggleMuteRef.current();
          return;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const lane = keyToLaneMap.get(e.code);
      if (lane === undefined) return;
      if (!pressedLanesRef.current.has(lane)) return;

      pressedLanesRef.current.delete(lane);
      engineRef.current?.handleLaneKeyUp(lane);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', releaseAllLanes);

    return () => {
      releaseAllLanes();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', releaseAllLanes);
    };
  }, [keyToLaneMap]);

  // Multi-touch pointer handlers directly wired to GameEngine
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pianoEngine.unlock();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }
    engineRef.current?.handlePointerDown(e.clientX, e.clientY, e.pointerId);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    engineRef.current?.handlePointerMove(e.clientX, e.clientY, e.pointerId);
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    engineRef.current?.handlePointerUp(e.pointerId);
  }, []);

  const handlePointerCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    engineRef.current?.handlePointerUp(e.pointerId);
  }, []);

  const handlePauseToggle = () => {
    const engine = engineRef.current;
    if (!engine) return;
    pianoEngine.playUiClick();
    if (hud.phase === 'playing') {
      engine.pause();
    } else if (hud.phase === 'paused') {
      engine.resume();
    }
  };

  const handleResume = () => {
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    engineRef.current?.resume();
  };

  const handleRestart = () => {
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    setGameResult(null);
    pressedLanesRef.current.clear();
    engineRef.current?.restart();
  };

  const handleExit = () => {
    pianoEngine.playUiClick();
    onExit();
  };

  const handleMuteClick = () => {
    pianoEngine.unlock();
    onToggleMute();
  };

  const handleSwitchMode = (nextMode: GameMode) => {
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    setGameResult(null);
    pressedLanesRef.current.clear();
    onSwitchMode?.(nextMode);
  };

  const isSpeedTest = mode === 'speed_test';
  const isEndlessTier = hud.tier === 'endless';
  const isCrownTier = hud.tier === 'crowns';
  const showCrownIcons = isCrownTier || isEndlessTier;
  const clampedProgress = Math.max(0, Math.min(1, hud.tierProgress)) * 100;
  const activeTierCount = showCrownIcons ? hud.crowns : hud.stars;
  const isAccelerated = isEndlessTier || isCrownTier || hud.loopCount >= 1 || hud.speedMultiplier > 1.05;
  const showLiveSpeedPill = hud.phase === 'playing' && hud.tilesPerSecond > 0.05;
  const speedGaugePercent = computeSpeedGaugePercent(hud.tilesPerSecond);
  const endlessRound = Math.max(1, hud.loopCount - 2);

  return (
    <div ref={containerRef} className="game-screen">
      <canvas
        ref={canvasRef}
        className="game-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      />

      {/* Piano Tiles 2 Top HUD Overlay */}
      <div className="game-hud">
        {/* Top Slim Progress / Speed Gauge Bar */}
        {isSpeedTest ? (
          <div className="hud-progress-wrap hud-progress-wrap--speed">
            <div className="hud-tier-row">
              <span className="hud-tier-tag hud-tier-tag--speed">
                <Zap size={11} fill="currentColor" />
                无尽手速测试
              </span>
              <span className="hud-tier-sub">3.0 → 5.0 → 8.0 块/秒</span>
            </div>

            <div className="hud-progress-track hud-progress-track--speed">
              <div
                className="hud-progress-fill hud-progress-fill--speed"
                style={{ width: `${speedGaugePercent}%` }}
              />
              {SPEED_MILESTONES.map((ms) => {
                const reached = hud.tilesPerSecond >= ms.threshold;
                return (
                  <div
                    key={ms.slot}
                    className={`hud-milestone hud-milestone--${ms.slot} hud-milestone--speed ${
                      reached ? 'hud-milestone--speed-reached' : ''
                    }`}
                  >
                    <Zap size={11} fill={reached ? '#9A3412' : 'none'} strokeWidth={2.4} />
                    <span className="hud-milestone-speed-label">{ms.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="hud-progress-wrap">
            <div className="hud-tier-row">
              <span
                className={`hud-tier-tag ${
                  isEndlessTier
                    ? 'hud-tier-tag--endless'
                    : isCrownTier
                      ? 'hud-tier-tag--crowns'
                      : 'hud-tier-tag--stars'
                }`}
              >
                {isEndlessTier ? '∞ 无尽模式' : isCrownTier ? '三冠挑战' : '三星闯关'}
              </span>
              <span className="hud-tier-sub">
                {isEndlessTier
                  ? `第 ${endlessRound} 轮`
                  : isCrownTier
                    ? `♛ ${hud.crowns}/3`
                    : `★ ${hud.stars}/3`}
              </span>
            </div>

            <div className="hud-progress-track">
              <div
                className={`hud-progress-fill ${
                  isEndlessTier
                    ? 'hud-progress-fill--endless'
                    : isCrownTier
                      ? 'hud-progress-fill--crowns'
                      : ''
                }`}
                style={{ width: `${clampedProgress}%` }}
              />
              {[1, 2, 3].map((slot) => {
                const earned = isEndlessTier ? true : activeTierCount >= slot;
                return (
                  <div
                    key={`${hud.tier}-${slot}`}
                    className={`hud-milestone hud-milestone--${slot} ${
                      earned ? 'hud-milestone--earned' : ''
                    }`}
                  >
                    {showCrownIcons ? (
                      <HudCrownIcon earned={earned} />
                    ) : (
                      <HudStarIcon earned={earned} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pause Button | Centered Score or Live Speedometer | Mute Button */}
        <div className="hud-top-bar">
          <button
            type="button"
            className="hud-btn"
            onClick={hud.phase === 'ready' ? handleExit : handlePauseToggle}
            aria-label={hud.phase === 'ready' ? '返回选曲' : '暂停游戏'}
            title={hud.phase === 'ready' ? '返回选曲 (Esc)' : '暂停 (Space / Esc)'}
          >
            {hud.phase === 'ready' ? <Home size={18} /> : <Pause size={18} />}
          </button>

          {isSpeedTest ? (
            <div className="hud-score-wrap hud-speedometer-wrap">
              <div className="hud-speedometer-value">{hud.tilesPerSecond.toFixed(2)}</div>
              <span className="hud-speedometer-unit">块/秒</span>

              <div className="hud-pills">
                <span className="hud-pill hud-pill--metric">得分 {hud.score}</span>
                <span className="hud-pill hud-pill--peak">
                  <Zap size={11} fill="currentColor" />
                  峰值 {hud.peakTilesPerSecond.toFixed(2)} 块/秒
                </span>
                {hud.combo >= 5 && (
                  <span className="hud-pill hud-pill--combo">{hud.combo} 连击</span>
                )}
              </div>
            </div>
          ) : (
            <div className="hud-score-wrap">
              <span
                key={hud.score}
                className={`hud-score ${hud.score > 0 ? 'hud-score--bump' : ''}`}
              >
                {hud.score}
              </span>

              <div className="hud-pills">
                {hud.combo >= 5 && (
                  <span className="hud-pill hud-pill--combo">{hud.combo} 连击</span>
                )}
                {showLiveSpeedPill && (
                  <span
                    className={`hud-pill ${
                      isAccelerated ? 'hud-pill--speed' : 'hud-pill--speed-subtle'
                    }`}
                  >
                    <Zap size={10} fill="currentColor" />
                    {hud.tilesPerSecond.toFixed(2)} 块/秒
                  </span>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            className="hud-btn"
            onClick={handleMuteClick}
            aria-label={muted ? '开启声音' : '静音'}
            title={muted ? '开启声音 (M)' : '静音 (M)'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
        </div>
      </div>

      {/* Minimalist Ready Phase Prompt & 4-Lane Keycaps */}
      <div
        className={`ready-overlay ${hud.phase !== 'ready' ? 'ready-overlay--hidden' : ''}`}
        aria-hidden={hud.phase !== 'ready'}
      >
        {audioMode === 'original' && (
          <div
            className={`ready-audio-pill ${
              hud.usingOriginalAudio
                ? 'ready-audio-pill--ready'
                : 'ready-audio-pill--fallback'
            }`}
          >
            {hud.usingOriginalAudio
              ? '🎵 原曲音频已就绪'
              : '未导入原曲 · 当前使用钢琴音色（可在设置导入）'}
          </div>
        )}

        <div
          className={`ready-tip-banner ${isSpeedTest ? 'ready-tip-banner--speed' : ''}`}
        >
          {isSpeedTest ? '点击「开始测速」开始挑战' : '点击「开始」开始演奏'}
        </div>

        <div className="lane-key-hints">
          {LANE_INDICES.map((laneIdx) => {
            const keyLabel = formatKeyCodeLabel(keyBindings[laneIdx]);

            return (
              <div key={laneIdx} className="lane-keycap-wrap">
                <span className="lane-keycap">{keyLabel}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pause Overlay Modal */}
      {hud.phase === 'paused' && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="游戏已暂停">
          <div className="modal-card">
            <div
              className={`pause-mode-badge ${
                isSpeedTest ? 'pause-mode-badge--speed' : 'pause-mode-badge--normal'
              }`}
            >
              {isSpeedTest ? (
                <>
                  <Zap size={12} fill="currentColor" />
                  <span>无尽手速测试</span>
                </>
              ) : (
                <span>三星 · 三冠模式</span>
              )}
            </div>
            <h2 className="pause-title">已暂停</h2>
            <p className="pause-song-name">
              {song.title} · {song.subtitle}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className={`pt-btn ${isSpeedTest ? 'pt-btn--speed' : 'pt-btn--primary'}`}
                onClick={handleResume}
              >
                <Play size={17} fill="currentColor" />
                <span>继续演奏</span>
                <span className="kbd-hint-group">
                  <kbd className="kbd-hint">Space</kbd>
                  <kbd className="kbd-hint">Esc</kbd>
                </span>
              </button>
              <button type="button" className="pt-btn pt-btn--secondary" onClick={handleRestart}>
                <RotateCcw size={17} />
                <span>重新开始</span>
                <kbd className="kbd-hint">R</kbd>
              </button>
              <button type="button" className="pt-btn pt-btn--ghost" onClick={handleExit}>
                <Home size={17} />
                <span>返回选曲</span>
                <kbd className="kbd-hint">Q</kbd>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over / Result Modal */}
      {hud.phase === 'gameover' && gameResult && (
        <ResultModal
          song={song}
          result={gameResult}
          onReplay={handleRestart}
          onBackToSelect={handleExit}
          onSwitchMode={onSwitchMode ? handleSwitchMode : undefined}
        />
      )}
    </div>
  );
};
