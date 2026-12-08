import React from 'react';
import { PlayCircle, Sparkles, Tag, Volume2, X } from 'lucide-react';
import {
  DEFAULT_PRACTICE_UI_SETTINGS,
  PracticeUiSettings,
} from '../../lib/soundEffects';

interface PracticeSettingsModalProps {
  settings: PracticeUiSettings;
  onChange: (next: PracticeUiSettings) => void;
  onClose: () => void;
}

export const PracticeSettingsModal: React.FC<PracticeSettingsModalProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  const toggle = (key: 'autoSpeak' | 'keySound' | 'effectSound' | 'showPhoneticPos') => {
    onChange({ ...settings, [key]: !settings[key] });
  };

  const changeFontScale = (delta: number) => {
    const next = Math.max(80, Math.min(150, settings.fontScale + delta));
    onChange({ ...settings, fontScale: next });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="card modal-card practice-settings-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Cài đặt luyện tập"
      >
        <div className="card-header">
          <h3>Cài đặt luyện tập</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={16} />
          </button>
        </div>

        <div className="stack-md">
          <div className="stack-sm">
            <span className="small-text" style={{ fontWeight: 700 }}>
              Tốc độ phát
            </span>
            <div className="segmented full-width-segmented">
              {([0.8, 1, 1.2] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  className={settings.playbackSpeed === spd ? 'active' : ''}
                  onClick={() => onChange({ ...settings, playbackSpeed: spd })}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>

          <div className="practice-toggle-list">
            <button
              type="button"
              className="practice-toggle-row"
              onClick={() => toggle('autoSpeak')}
            >
              <span className="toolbar-group">
                <PlayCircle size={17} className="muted-text" />
                <span>Tự động phát âm</span>
              </span>
              <span className={`switch-pill ${settings.autoSpeak ? 'is-on' : ''}`}>
                <span className="switch-knob" />
              </span>
            </button>

            <button
              type="button"
              className="practice-toggle-row"
              onClick={() => toggle('keySound')}
            >
              <span className="toolbar-group">
                <Volume2 size={17} className="muted-text" />
                <span>Âm thanh gõ phím</span>
              </span>
              <span className={`switch-pill ${settings.keySound ? 'is-on' : ''}`}>
                <span className="switch-knob" />
              </span>
            </button>

            <button
              type="button"
              className="practice-toggle-row"
              onClick={() => toggle('effectSound')}
            >
              <span className="toolbar-group">
                <Sparkles size={17} className="muted-text" />
                <span>Âm thanh hiệu ứng</span>
              </span>
              <span className={`switch-pill ${settings.effectSound ? 'is-on' : ''}`}>
                <span className="switch-knob" />
              </span>
            </button>

            <button
              type="button"
              className="practice-toggle-row"
              onClick={() => toggle('showPhoneticPos')}
            >
              <span className="toolbar-group">
                <Tag size={17} className="muted-text" />
                <span>Phiên âm, loại từ</span>
              </span>
              <span className={`switch-pill ${settings.showPhoneticPos ? 'is-on' : ''}`}>
                <span className="switch-knob" />
              </span>
            </button>
          </div>

          <div className="toolbar-row">
            <span className="small-text" style={{ fontWeight: 700 }}>
              Cỡ chữ
            </span>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => changeFontScale(-10)}
                disabled={settings.fontScale <= 80}
              >
                -A
              </button>
              <strong style={{ minWidth: 46, textAlign: 'center' }}>
                {settings.fontScale}%
              </strong>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => changeFontScale(10)}
                disabled={settings.fontScale >= 150}
              >
                +A
              </button>
            </div>
          </div>
        </div>

        <div className="toolbar-row" style={{ marginTop: '0.35rem' }}>
          <span />
          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChange(DEFAULT_PRACTICE_UI_SETTINGS)}
            >
              Đặt lại cài đặt gốc
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>
              Xong
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
