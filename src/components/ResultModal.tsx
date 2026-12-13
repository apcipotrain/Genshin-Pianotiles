import React, { useEffect, useRef } from 'react';
import { Home, RotateCcw, Sparkles, Zap } from 'lucide-react';
import type { GameMode, GameResult, SongDefinition } from '../types/game';
import { pianoEngine } from '../audio/pianoEngine';

interface ResultModalProps {
  song: SongDefinition;
  result: GameResult;
  onReplay: () => void;
  onBackToSelect: () => void;
  onSwitchMode?: (nextMode: GameMode) => void;
}

function getSpeedRankDecoration(peakTilesPerSecond: number): {
  emoji: string;
  tierClass: string;
} {
  if (peakTilesPerSecond >= 7.5) {
    return { emoji: '👑', tierClass: 'speed-rank-medal--legend' };
  }
  if (peakTilesPerSecond >= 6.2) {
    return { emoji: '🔥', tierClass: 'speed-rank-medal--master' };
  }
  if (peakTilesPerSecond >= 5.0) {
    return { emoji: '⚡', tierClass: 'speed-rank-medal--fast' };
  }
  if (peakTilesPerSecond >= 3.8) {
    return { emoji: '✨', tierClass: 'speed-rank-medal--smooth' };
  }
  return { emoji: '🎵', tierClass: 'speed-rank-medal--starter' };
}

function LargeStarIcon({
  earned,
  size,
  uid,
}: {
  earned: boolean;
  size: number;
  uid: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient
          id={`result-star-grad-${uid}`}
          x1="6"
          y1="4"
          x2="26"
          y2="28"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFF5B8" />
          <stop offset="45%" stopColor="#FFCA28" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path
        d="M16 3.2l3.78 7.66 8.46 1.23-6.12 5.96 1.44 8.43L16 22.5l-7.56 3.98 1.44-8.43-6.12-5.96 8.46-1.23L16 3.2z"
        fill={earned ? `url(#result-star-grad-${uid})` : '#DCE7F2'}
        stroke={earned ? '#D97706' : '#BACBDD'}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LargeCrownIcon({
  earned,
  size,
  uid,
}: {
  earned: boolean;
  size: number;
  uid: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient
          id={`result-crown-grad-${uid}`}
          x1="5"
          y1="6"
          x2="27"
          y2="27"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFF5B8" />
          <stop offset="45%" stopColor="#FFCA28" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path
        d="M4.5 23.8L3 10.6l6.8 5L16 6.8l6.2 8.8 6.8-5-1.5 13.2H4.5z"
        fill={earned ? `url(#result-crown-grad-${uid})` : '#DCE7F2'}
        stroke={earned ? '#D97706' : '#BACBDD'}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect
        x="4.8"
        y="24"
        width="22.4"
        height="3.2"
        rx="1.6"
        fill={earned ? '#F59E0B' : '#C8D7E6'}
      />
      <circle cx="16" cy="5.6" r="1.9" fill={earned ? '#FFF3B0' : '#C8D7E6'} />
      <circle cx="3.6" cy="9.8" r="1.5" fill={earned ? '#FFE082' : '#C8D7E6'} />
      <circle cx="28.4" cy="9.8" r="1.5" fill={earned ? '#FFE082' : '#C8D7E6'} />
    </svg>
  );
}

export const ResultModal: React.FC<ResultModalProps> = ({
  song,
  result,
  onReplay,
  onBackToSelect,
  onSwitchMode,
}) => {
  const isSpeedTest = result.mode === 'speed_test';
  const showCrownTier = result.stars >= 3 || result.crowns > 0;
  const mountedAtRef = useRef<number>(performance.now());
  const actionsRef = useRef({
    onReplay,
    onBackToSelect,
    onSwitchMode,
    isSpeedTest,
  });
  actionsRef.current = {
    onReplay,
    onBackToSelect,
    onSwitchMode,
    isSpeedTest,
  };

  useEffect(() => {
    mountedAtRef.current = performance.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;

      const {
        onReplay: replay,
        onBackToSelect: back,
        onSwitchMode: switchMode,
        isSpeedTest: speedMode,
      } = actionsRef.current;

      if (e.code === 'Escape' || e.code === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        pianoEngine.playUiClick();
        back();
        return;
      }

      // Guard against accidental immediate replay from keys still held/tapped at gameover
      if (performance.now() - mountedAtRef.current < 240) {
        return;
      }

      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR') {
        e.preventDefault();
        e.stopPropagation();
        pianoEngine.unlock();
        pianoEngine.playUiClick();
        replay();
        return;
      }

      if (e.code === 'KeyT' && !speedMode && switchMode) {
        e.preventDefault();
        e.stopPropagation();
        pianoEngine.unlock();
        pianoEngine.playUiClick();
        switchMode('speed_test');
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);
  const failText =
    result.failReason === 'wrong_tile'
      ? '点到了白块'
      : result.failReason === 'missed_tile'
        ? '漏掉了黑块'
        : null;

  const handleReplay = () => {
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    onReplay();
  };

  const handleBack = () => {
    pianoEngine.playUiClick();
    onBackToSelect();
  };

  const handleJumpSpeedTest = () => {
    pianoEngine.unlock();
    pianoEngine.playUiClick();
    onSwitchMode?.('speed_test');
  };

  if (isSpeedTest) {
    const rankDeco = getSpeedRankDecoration(result.peakTilesPerSecond);

    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="无尽手速测试结算">
        <div className="modal-card modal-card--speed">
          <div className="result-header">
            <div className="result-chip-row">
              <span className="result-mode-chip result-mode-chip--speed">
                <Zap size={12} fill="currentColor" />
                无尽手速测试结算
              </span>
              {failText && <span className="result-fail-chip">{failText}</span>}
            </div>
            <h2 className="result-song-title">{song.title}</h2>
            <p className="result-song-artist">
              {song.subtitle} · {song.artist}
            </p>
          </div>

          {/* Speed Rank Medal */}
          <div className={`speed-rank-medal ${rankDeco.tierClass}`}>
            <span className="speed-rank-emoji" aria-hidden="true">
              {rankDeco.emoji}
            </span>
            <span className="speed-rank-title">{result.speedRank}</span>
          </div>

          {/* Prominent Peak Speed Readout */}
          <div className="result-score-block result-score-block--speed">
            <span className="result-score-label">峰值手速</span>
            <div className="result-speed-hero">
              <span className="result-speed-value">
                {result.peakTilesPerSecond.toFixed(2)}
              </span>
              <span className="result-speed-unit">块/秒</span>
            </div>
            {result.isNewBest && (
              <span className="new-best-badge new-best-badge--spaced">
                <Sparkles size={12} />
                刷新手速纪录!
              </span>
            )}
          </div>

          {/* 3-Column Speed Test Stats */}
          <div className="result-stats result-stats--speed">
            <div className="result-stat-item">
              <span className="result-stat-label">历史最快</span>
              <span className="result-stat-val">
                {result.bestTilesPerSecond.toFixed(2)}
                <small className="result-stat-unit">块/秒</small>
              </span>
            </div>
            <div className="result-stat-item">
              <span className="result-stat-label">本次得分</span>
              <span className="result-stat-val">{result.score}</span>
            </div>
            <div className="result-stat-item">
              <span className="result-stat-label">最大连击</span>
              <span className="result-stat-val">{result.maxCombo}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="modal-actions modal-actions--row">
            <button
              type="button"
              className="pt-btn pt-btn--secondary"
              onClick={handleBack}
            >
              <Home size={17} />
              <span>返回选曲</span>
              <kbd className="kbd-hint">Esc</kbd>
            </button>
            <button
              type="button"
              className="pt-btn pt-btn--speed"
              onClick={handleReplay}
            >
              <RotateCcw size={17} />
              <span>再测一次</span>
              <kbd className="kbd-hint">Enter</kbd>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="演奏结算">
      <div className="modal-card">
        <div className="result-header">
          {failText && <div className="result-fail-chip">{failText}</div>}
          <h2 className="result-song-title">{song.title}</h2>
          <p className="result-song-artist">
            {song.subtitle} · {song.artist}
          </p>
        </div>

        {/* Dual Star + Crown Achievement Display */}
        {showCrownTier ? (
          <div className="result-dual-awards">
            <div
              className="result-rating-row result-rating-row--crowns"
              aria-label={`本次获得 ${result.crowns} 顶皇冠`}
            >
              {[1, 2, 3].map((slot) => {
                const isCenter = slot === 2;
                const earned = result.crowns >= slot;
                const iconSize = isCenter ? 52 : 42;

                return (
                  <span
                    key={`crown-${slot}`}
                    className={[
                      'result-badge-slot',
                      `result-badge-slot--${slot}`,
                      isCenter ? 'result-badge-slot--center' : '',
                      earned ? 'result-badge-slot--earned' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <LargeCrownIcon
                      earned={earned}
                      size={iconSize}
                      uid={`c-${slot}`}
                    />
                  </span>
                );
              })}
            </div>

            <div
              className="result-stars-subrow"
              aria-label={`三星已达成（${result.stars} 颗星星）`}
            >
              {[1, 2, 3].map((slot) => (
                <span
                  key={`star-sub-${slot}`}
                  className={`result-sub-star ${
                    result.stars >= slot ? 'result-sub-star--earned' : ''
                  }`}
                >
                  <LargeStarIcon
                    earned={result.stars >= slot}
                    size={22}
                    uid={`s-sub-${slot}`}
                  />
                </span>
              ))}
              <span className="result-sub-label">
                {result.crowns >= 3 ? '三星三冠达成 · 已入无尽 ∞' : '三星达成 · 三冠挑战'}
              </span>
            </div>
          </div>
        ) : (
          <div className="result-dual-awards">
            <div
              className="result-rating-row"
              aria-label={`本次获得 ${result.stars} 颗星星`}
            >
              {[1, 2, 3].map((slot) => {
                const isCenter = slot === 2;
                const earned = result.stars >= slot;
                const iconSize = isCenter ? 54 : 44;

                return (
                  <span
                    key={`star-${slot}`}
                    className={[
                      'result-badge-slot',
                      `result-badge-slot--${slot}`,
                      isCenter ? 'result-badge-slot--center' : '',
                      earned ? 'result-badge-slot--earned' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <LargeStarIcon
                      earned={earned}
                      size={iconSize}
                      uid={`s-${slot}`}
                    />
                  </span>
                );
              })}
            </div>
            <span className="result-crown-hint">集齐三星即可开启三冠加速</span>
          </div>
        )}

        {/* Big Score + New Best Badge */}
        <div className="result-score-block">
          <span className="result-score-label">本次得分</span>
          <div className="result-score-row">
            <span className="result-score-value">{result.score}</span>
            {result.isNewBest && (
              <span className="new-best-badge">
                <Sparkles size={12} />
                新纪录!
              </span>
            )}
          </div>
        </div>

        {/* Clean 3-Column Mini Stats Bar */}
        <div className="result-stats">
          <div className="result-stat-item">
            <span className="result-stat-label">历史最高</span>
            <span className="result-stat-val">{result.bestScore}</span>
          </div>
          <div className="result-stat-item">
            <span className="result-stat-label">最大连击</span>
            <span className="result-stat-val">{result.maxCombo}</span>
          </div>
          <div className="result-stat-item">
            <span className="result-stat-label">峰值手速</span>
            <span className="result-stat-val">
              {result.peakTilesPerSecond.toFixed(2)}
              <small className="result-stat-unit">块/秒</small>
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="modal-actions modal-actions--row">
          <button
            type="button"
            className="pt-btn pt-btn--secondary"
            onClick={handleBack}
          >
            <Home size={17} />
            <span>返回选曲</span>
            <kbd className="kbd-hint">Esc</kbd>
          </button>
          <button
            type="button"
            className="pt-btn pt-btn--primary"
            onClick={handleReplay}
          >
            <RotateCcw size={17} />
            <span>再来一局</span>
            <kbd className="kbd-hint">Enter</kbd>
          </button>
        </div>

        {onSwitchMode && (
          <button
            type="button"
            className="result-speed-link"
            onClick={handleJumpSpeedTest}
          >
            <Zap size={13} fill="currentColor" />
            <span>去测手速</span>
            <kbd className="kbd-hint">T</kbd>
          </button>
        )}
      </div>
    </div>
  );
};
