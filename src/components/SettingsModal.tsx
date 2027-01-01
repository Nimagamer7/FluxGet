import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { AppLanguage, DownloadSettings, VideoQuality } from '../types';
import type { Translations } from '../i18n/translations';
import { VIDEO_QUALITY_OPTIONS } from '../utils/downloadHelpers';

interface SettingsModalProps {
  open: boolean;
  settings: DownloadSettings;
  completedCount: number;
  t: Translations;
  onClose: () => void;
  onSave: (next: DownloadSettings) => void;
  onClearCompleted: () => void;
}

export function SettingsModal({
  open,
  settings,
  completedCount,
  t,
  onClose,
  onSave,
  onClearCompleted,
}: SettingsModalProps) {
  const [maxConcurrent, setMaxConcurrent] = useState(settings.maxConcurrent);
  const [connectionsPerDownload, setConnectionsPerDownload] = useState(
    settings.connectionsPerDownload
  );
  const [speedLimitKBps, setSpeedLimitKBps] = useState(settings.speedLimitKBps);
  const [autoStartQueue, setAutoStartQueue] = useState(settings.autoStartQueue);
  const [defaultVideoQuality, setDefaultVideoQuality] = useState<VideoQuality>(
    settings.defaultVideoQuality
  );
  const [language, setLanguage] = useState<AppLanguage>(settings.language);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMaxConcurrent(settings.maxConcurrent);
    setConnectionsPerDownload(settings.connectionsPerDownload);
    setSpeedLimitKBps(settings.speedLimitKBps);
    setAutoStartQueue(settings.autoStartQueue);
    setDefaultVideoQuality(settings.defaultVideoQuality);
    setLanguage(settings.language);
    setConfirmClear(false);
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...settings,
      maxConcurrent: Math.max(1, Math.min(6, Number(maxConcurrent) || 3)),
      connectionsPerDownload: Math.max(1, Math.min(32, Number(connectionsPerDownload) || 8)),
      speedLimitKBps: Math.max(0, Number(speedLimitKBps) || 0),
      autoStartQueue,
      defaultVideoQuality,
      language,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <button
        type="button"
        aria-label={t.closeSettingsBackdrop}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
      />

      <div className="relative w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 id="settings-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Language */}
          <div>
            <label htmlFor="app-language-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.appLanguageLabel}
            </label>
            <select
              id="app-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
            >
              <option value="en">English (LTR)</option>
              <option value="fa">فارسی (RTL)</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="max-concurrent-range" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.maxConcurrentLabel}
              </label>
              <span className="tabular-nums text-xs font-bold text-teal-700 dark:text-teal-400">
                {t.filesUnit(maxConcurrent)}
              </span>
            </div>
            <input
              id="max-concurrent-range"
              type="range"
              dir="ltr"
              min={1}
              max={6}
              step={1}
              value={maxConcurrent}
              onChange={(e) => setMaxConcurrent(Number(e.target.value))}
              className="w-full accent-teal-700 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums mt-1" dir="ltr">
              <span>1</span>
              <span>2</span>
              <span>3</span>
              <span>4</span>
              <span>5</span>
              <span>6</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.connectionsLabel}
              </span>
              <span className="tabular-nums text-xs font-bold text-teal-700 dark:text-teal-400">
                {t.connectionsUnit(connectionsPerDownload)}
              </span>
            </div>
            <div className="grid grid-cols-6 gap-1.5" role="group" aria-label={t.connectionsLabel} dir="ltr">
              {[1, 2, 4, 8, 16, 32].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={connectionsPerDownload === preset}
                  onClick={() => setConnectionsPerDownload(preset)}
                  className={`py-1.5 rounded-md text-xs font-mono tabular-nums font-semibold border transition-colors cursor-pointer ${
                    connectionsPerDownload === preset
                      ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="speed-limit-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.speedLimitInputLabel}
            </label>
            <input
              id="speed-limit-input"
              type="number"
              min={0}
              max={102400}
              step={64}
              dir="ltr"
              value={speedLimitKBps}
              onChange={(e) => setSpeedLimitKBps(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              {t.speedLimitHintBefore}
              <span className="font-mono">0</span>
              {t.speedLimitHintAfter}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[0, 256, 512, 1024, 2048].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSpeedLimitKBps(preset)}
                  className={`px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
                    speedLimitKBps === preset
                      ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset === 0 ? (
                    t.unlimited
                  ) : (
                    <span dir="ltr" className="inline-block font-mono tabular-nums">
                      {`${preset} KB/s`}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="default-quality-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.defaultQualityLabel}
            </label>
            <select
              id="default-quality-select"
              value={defaultVideoQuality}
              onChange={(e) => setDefaultVideoQuality(e.target.value as VideoQuality)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
            >
              {VIDEO_QUALITY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {t.qualityLabels[opt.id].label} — {opt.resolution}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoStartQueue}
              onChange={(e) => setAutoStartQueue(e.target.checked)}
              className="w-4 h-4 rounded accent-teal-700 cursor-pointer"
            />
            <span>{t.autoStartQueueLabel}</span>
          </label>

          {/* Clear completed */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            {!confirmClear ? (
              <button
                type="button"
                disabled={completedCount === 0}
                onClick={() => setConfirmClear(true)}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.clearCompletedBtn(completedCount)}</span>
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60">
                <span className="text-xs text-rose-700 dark:text-rose-300">{t.areYouSure}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1 rounded text-xs text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearCompleted();
                      setConfirmClear(false);
                    }}
                    className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.confirmClear}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {t.saveSettings}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
