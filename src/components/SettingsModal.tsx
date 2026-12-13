import React, { useEffect, useMemo, useState } from 'react';
import { Check, Keyboard, Palette, RotateCcw, X } from 'lucide-react';
import type { KeyBindings, LaneIndex } from '../types/game';
import { SKIN_THEMES, type SkinId } from '../theme/skins';
import { pianoEngine } from '../audio/pianoEngine';
import { DEFAULT_KEY_BINDINGS, formatKeyCodeLabel } from '../utils/storage';

interface SettingsModalProps {
  activeSkinId: SkinId;
  onSelectSkin: (skinId: SkinId) => void;
  keyBindings: KeyBindings;
  onChangeKeyBindings: (next: KeyBindings) => void;
  onClose: () => void;
}

const LANE_META: ReadonlyArray<{ lane: LaneIndex; name: string; zone: string }> = [
  { lane: 0, name: '轨道 1', zone: '低音' },
  { lane: 1, name: '轨道 2', zone: '中低音' },
  { lane: 2, name: '轨道 3', zone: '中高音' },
  { lane: 3, name: '轨道 4', zone: '高音' },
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

export const SettingsModal: React.FC<SettingsModalProps> = ({
  activeSkinId,
  onSelectSkin,
  keyBindings,
  onChangeKeyBindings,
  onClose,
}) => {
  const [capturingLane, setCapturingLane] = useState<LaneIndex | null>(null);

  const isDefaultBindings = useMemo(
    () => keyBindings.every((code, idx) => code === DEFAULT_KEY_BINDINGS[idx]),
    [keyBindings]
  );

  const activeSkinName = useMemo(
    () => SKIN_THEMES.find((skin) => skin.id === activeSkinId)?.name ?? SKIN_THEMES[0].name,
    [activeSkinId]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (capturingLane === null) {
        if (e.code === 'Escape') {
          e.preventDefault();
          pianoEngine.playUiClick();
          onClose();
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
  }, [capturingLane, keyBindings, onChangeKeyBindings, onClose]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      pianoEngine.playUiClick();
      onClose();
    }
  };

  const handleCloseClick = () => {
    pianoEngine.playUiClick();
    onClose();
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
            <p className="settings-subtitle">自定义柔美配色与键盘四轨</p>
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
          {/* Section 1: Skin Theme Picker */}
          <section className="settings-section" aria-label="皮肤主题">
            <div className="settings-section-head">
              <div className="settings-section-title">
                <Palette size={15} />
                <span>皮肤主题</span>
              </div>
              <span className="settings-active-pill">{activeSkinName}</span>
            </div>

            <div className="skin-grid">
              {SKIN_THEMES.map((skin) => {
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
              {LANE_META.map(({ lane, name, zone }) => {
                const isArmed = capturingLane === lane;
                const keyLabel = formatKeyCodeLabel(keyBindings[lane]);

                return (
                  <button
                    key={lane}
                    type="button"
                    className={`keybind-slot ${isArmed ? 'keybind-slot--armed' : ''}`}
                    onClick={() => handleLaneClick(lane)}
                    aria-pressed={isArmed}
                    aria-label={`${name}（${zone}），当前按键 ${keyLabel}`}
                  >
                    <span className="keybind-slot-lane">{name}</span>
                    <span className="keybind-slot-zone">{zone}</span>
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
            完成
          </button>
        </div>
      </div>
    </div>
  );
};
