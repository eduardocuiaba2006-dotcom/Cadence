import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { hasReminderPermission, requestReminderPermission } from '../services/reminderSync';
import { EVENT_LEAD_OPTIONS, isValidTime, type ReminderSettings } from '../utils/reminders';

interface RemindersSectionProps {
  settings: ReminderSettings;
  scheduleFailed: boolean;
  onChange: (next: ReminderSettings) => Promise<void>;
}

const FIELD_CLASS =
  'px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100';
const ROW_CLASS =
  'flex items-center justify-between gap-3 text-sm text-slate-700 dark:text-slate-300';

export const RemindersSection: React.FC<RemindersSectionProps> = ({
  settings,
  scheduleFailed,
  onChange,
}) => {
  const { t } = useLanguage();
  const [blocked, setBlocked] = useState(false);

  // The permission can be taken away later in Android's own settings.
  useEffect(() => {
    if (!settings.enabled) return;
    hasReminderPermission().then(
      (granted) => setBlocked(!granted),
      () => undefined,
    );
  }, [settings.enabled]);

  // A failed save is already reported by the app-wide notice.
  const change = (patch: Partial<ReminderSettings>) =>
    void onChange({ ...settings, ...patch }).catch(() => undefined);

  const toggle = async (enabled: boolean) => {
    if (enabled) {
      const granted = await requestReminderPermission().catch(() => false);
      setBlocked(!granted);
      if (!granted) return;
    } else {
      setBlocked(false);
    }
    change({ enabled });
  };

  return (
    <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <Bell className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
          {t.reminders.section}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.reminders.description}</p>
      </div>

      <label className={ROW_CLASS}>
        <span>{t.reminders.enable}</span>
        <input
          type="checkbox"
          checked={settings.enabled}
          onChange={(e) => void toggle(e.target.checked)}
          className="w-5 h-5 accent-[var(--accent-500)]"
        />
      </label>

      {(blocked || scheduleFailed) && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {blocked ? t.reminders.permissionDenied : t.reminders.scheduleFailed}
        </p>
      )}

      {settings.enabled && (
        <>
          <label className={ROW_CLASS}>
            <span>{t.reminders.eventLead}</span>
            <select
              value={settings.eventLeadMin}
              onChange={(e) => change({ eventLeadMin: Number(e.target.value) })}
              className={FIELD_CLASS}
            >
              {EVENT_LEAD_OPTIONS.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {t.reminders.eventLeadOption(minutes)}
                </option>
              ))}
            </select>
          </label>

          <div>
            <label className={ROW_CLASS}>
              <span>{t.reminders.dailyTime}</span>
              <input
                type="time"
                value={settings.dailyTime}
                onChange={(e) =>
                  isValidTime(e.target.value) && change({ dailyTime: e.target.value })
                }
                className={FIELD_CLASS}
              />
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {t.reminders.dailyHint}
            </p>
          </div>

          <label className={ROW_CLASS}>
            <span>{t.reminders.habits}</span>
            <input
              type="checkbox"
              checked={settings.habits}
              onChange={(e) => change({ habits: e.target.checked })}
              className="w-5 h-5 accent-[var(--accent-500)]"
            />
          </label>

          {settings.habits && (
            <label className={ROW_CLASS}>
              <span>{t.reminders.habitTime}</span>
              <input
                type="time"
                value={settings.habitTime}
                onChange={(e) =>
                  isValidTime(e.target.value) && change({ habitTime: e.target.value })
                }
                className={FIELD_CLASS}
              />
            </label>
          )}
        </>
      )}
    </section>
  );
};
