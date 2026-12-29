import React, { useRef, useState } from 'react';
import { DatabaseBackup, Download, Upload } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocaleTag } from '../i18n/translations';
import { deliverFile } from '../services/fileExport';
import type { PlannerDataBundle } from '../types';
import { countItems, createBackup, parseBackup, type ParsedBackup } from '../utils/backup';
import { toISODate } from '../utils/plannerMath';

const LAST_BACKUP_KEY = 'cadence_last_backup_v1';

interface BackupSectionProps {
  data: PlannerDataBundle;
  onImport: (backup: PlannerDataBundle) => Promise<void>;
}

const BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60';

function readLastBackup(): string | null {
  try {
    return window.localStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export const BackupSection: React.FC<BackupSectionProps> = ({ data, onImport }) => {
  const { t, language } = useLanguage();
  const fileInput = useRef<HTMLInputElement>(null);
  const [lastBackup, setLastBackup] = useState(readLastBackup);
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const formatDate = (iso: string) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? '?' : date.toLocaleString(getLocaleTag(language), {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  };

  const handleExport = async () => {
    setBusy(true);
    setMessage(null);
    setPending(null);
    try {
      const now = new Date();
      const outcome = await deliverFile({
        content: createBackup(data, now.toISOString()),
        filename: `cadence-backup-${toISODate(now)}.json`,
        mimeType: 'application/json',
        title: t.backup.section,
      });
      if (outcome === 'cancelled') {
        setMessage({ text: t.backup.cancelled, isError: false });
        return;
      }
      setLastBackup(now.toISOString());
      setMessage({ text: t.backup.exported, isError: false });
      try {
        window.localStorage.setItem(LAST_BACKUP_KEY, now.toISOString());
      } catch {
        // The backup itself worked; only the "last backup" date is not remembered.
      }
    } catch (error) {
      console.error('Backup failed:', error);
      setMessage({ text: t.backup.exportFailed, isError: true });
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be chosen again
    if (!file) return;
    setMessage(null);
    setPending(null);
    try {
      setPending(parseBackup(await file.text()));
    } catch (error) {
      console.error('Backup file refused:', error);
      setMessage({ text: t.backup.invalidFile, isError: true });
    }
  };

  const handleConfirm = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await onImport(pending.data);
      setMessage({ text: t.backup.imported(countItems(pending.data)), isError: false });
      setPending(null);
    } catch {
      // The app-wide notice explains why it could not be saved; keep the file ready to retry.
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
      <div>
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <DatabaseBackup className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
          {t.backup.section}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.backup.description}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={handleExport} disabled={busy} className={BUTTON_CLASS}>
          <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
          {t.backup.exportBtn}
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={busy}
          className={BUTTON_CLASS}
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          {t.backup.importBtn}
        </button>
        {/* No `accept`: Android hides .json files that some apps save under another type. */}
        <input
          ref={fileInput}
          type="file"
          onChange={handleFile}
          aria-label={t.backup.importBtn}
          className="hidden"
        />
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        {lastBackup ? t.backup.lastBackup(formatDate(lastBackup)) : t.backup.neverBackedUp}
      </p>

      {pending && (
        <div className="space-y-3 rounded-lg border border-slate-200 dark:border-slate-700 p-3 text-sm text-slate-700 dark:text-slate-300">
          <p>{t.backup.confirm(countItems(pending.data), formatDate(pending.exportedAt))}</p>
          {pending.skipped > 0 && (
            <p className="text-red-600 dark:text-red-400">{t.backup.skipped(pending.skipped)}</p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPending(null)}
              disabled={busy}
              className={BUTTON_CLASS}
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={busy}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors disabled:opacity-60"
            >
              {t.backup.confirmBtn}
            </button>
          </div>
        </div>
      )}

      {message && (
        <p
          role={message.isError ? 'alert' : 'status'}
          className={`text-xs ${message.isError ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-300'}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
};
