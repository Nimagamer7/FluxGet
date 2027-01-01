import { useEffect, useState } from 'react';
import { CalendarClock, X } from 'lucide-react';
import type { QueueSchedule } from '../types';
import type { Translations } from '../i18n/translations';

interface SchedulerModalProps {
  open: boolean;
  schedule: QueueSchedule;
  t: Translations;
  onClose: () => void;
  onSave: (next: QueueSchedule) => void;
}

const DAY_INDICES = [0, 1, 2, 3, 4, 5, 6];

export function SchedulerModal({
  open,
  schedule,
  t,
  onClose,
  onSave,
}: SchedulerModalProps) {
  const [draft, setDraft] = useState<QueueSchedule>(schedule);

  useEffect(() => {
    if (!open) return;
    setDraft(schedule);
  }, [open, schedule]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const toggleDay = (day: number) => {
    setDraft((prev) => {
      const exists = prev.days.includes(day);
      const nextDays = exists
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day].sort((a, b) => a - b);
      return { ...prev, days: nextDays.length > 0 ? nextDays : [day] };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scheduler-title"
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
      />

      <div className="relative w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4.5 h-4.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <h2 id="scheduler-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t.schedulerTitle}
            </h2>
          </div>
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
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 cursor-pointer">
            <div>
              <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                {t.schedulerEnable}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t.schedulerEnableHint}
              </span>
            </div>
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="w-4 h-4 rounded accent-teal-600 cursor-pointer shrink-0"
            />
          </label>

          <div className={`space-y-4 transition-opacity ${draft.enabled ? 'opacity-100' : 'opacity-50'}`}>
            <div>
              <label htmlFor="scheduler-start-time" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.schedulerStartTime}
              </label>
              <input
                id="scheduler-start-time"
                type="time"
                dir="ltr"
                value={draft.startTime}
                onChange={(e) => setDraft((prev) => ({ ...prev, startTime: e.target.value || '02:00' }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.stopEnabled}
                  onChange={(e) => setDraft((prev) => ({ ...prev, stopEnabled: e.target.checked }))}
                  className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                />
                <span>{t.schedulerStopEnable}</span>
              </label>
              {draft.stopEnabled && (
                <input
                  id="scheduler-stop-time"
                  type="time"
                  dir="ltr"
                  aria-label={t.schedulerStopTime}
                  value={draft.stopTime}
                  onChange={(e) => setDraft((prev) => ({ ...prev, stopTime: e.target.value || '07:00' }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              )}
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {t.schedulerDaysLabel}
              </span>
              <div className="grid grid-cols-7 gap-1.5">
                {DAY_INDICES.map((dayIdx) => {
                  const selected = draft.days.includes(dayIdx);
                  return (
                    <button
                      key={dayIdx}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleDay(dayIdx)}
                      className={`py-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-teal-700 border-teal-700 text-white dark:bg-teal-600 dark:border-teal-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {t.weekdayShort[dayIdx]}
                    </button>
                  );
                })}
              </div>
            </div>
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
              {t.saveSchedule}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
