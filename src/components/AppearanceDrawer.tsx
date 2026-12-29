import React, { useEffect, useState } from 'react';
import { Check, Languages, LogIn, LogOut, Monitor, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useBackHandler } from '../hooks/useBackHandler';
import { useLanguage } from '../i18n/LanguageContext';
import {
  ACCENT_PRESETS,
  type AppLanguage,
  type ThemeMode,
  type UserPreferences,
  type WeightUnit,
} from '../types';
import { isValidHexColor } from '../utils/plannerMath';

interface AppearanceDrawerProps {
  open: boolean;
  preferences: UserPreferences;
  userEmail: string;
  userName: string;
  isSignedIn: boolean;
  onClose: () => void;
  onSavePreferences: (next: UserPreferences) => Promise<void>;
  onSignOut: () => void;
  onSignIn?: () => void;
  /** Extra settings shown above the account footer. */
  children?: React.ReactNode;
}

export const AppearanceDrawer: React.FC<AppearanceDrawerProps> = ({
  open,
  preferences,
  userEmail,
  userName,
  isSignedIn,
  onClose,
  onSavePreferences,
  onSignOut,
  onSignIn,
  children,
}) => {
  const { t } = useLanguage();
  const [draft, setDraft] = useState<UserPreferences>(preferences);
  const [customHexInput, setCustomHexInput] = useState(preferences.accentHex);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(preferences);
    setCustomHexInput(preferences.accentHex);
  }, [preferences, open]);

  useBackHandler(open, onClose);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const applyImmediate = async (patch: Partial<UserPreferences>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (patch.accentHex) setCustomHexInput(patch.accentHex);
    await onSavePreferences(next);
  };

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSavePreferences(draft);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const hexInvalid = customHexInput.trim().length > 0 && !isValidHexColor(customHexInput);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={t.appearance.dialogTitle}
        >
          <button
            type="button"
            aria-label={t.appearance.closeAria}
            onClick={onClose}
            className="flex-1 cursor-default"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-md h-full overflow-y-auto bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-8"
          >
            <div className="space-y-7">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    {t.appearance.dialogTitle}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.appearance.languageHint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.appearance.closeAria}
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Language Selector */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.appearance.languageSection}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'pt-BR', label: t.common.portugueseBr },
                      { id: 'en', label: t.common.english },
                    ] as { id: AppLanguage; label: string }[]
                  ).map((opt) => {
                    const active = draft.language === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => applyImmediate({ language: opt.id })}
                        aria-pressed={active}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[var(--accent-500)] bg-[var(--accent-soft)] text-[var(--accent-link)]'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Mode */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.appearance.themeModeSection}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'light', label: t.appearance.themeModes.light, icon: Sun },
                      { id: 'dark', label: t.appearance.themeModes.dark, icon: Moon },
                      { id: 'system', label: t.appearance.themeModes.system, icon: Monitor },
                    ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
                  ).map((mode) => {
                    const Icon = mode.icon;
                    const active = draft.themeMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => applyImmediate({ themeMode: mode.id })}
                        aria-pressed={active}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'border-[var(--accent-500)] bg-[var(--accent-soft)] text-[var(--accent-link)]'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.appearance.amoledHint}
                </p>
              </div>

              {/* Accent Color Picker */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.appearance.accentColorSection}
                </p>
                <div className="grid grid-cols-7 gap-2">
                  {ACCENT_PRESETS.map((preset) => {
                    const active = preset.hex.toUpperCase() === draft.accentHex.toUpperCase();
                    const localizedName = t.appearance.accentNames[preset.name] || preset.name;
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => applyImmediate({ accentHex: preset.hex })}
                        aria-label={t.landing.setAccentAria(localizedName)}
                        aria-pressed={active}
                        className={`h-9 rounded-lg flex items-center justify-center transition-transform ${
                          active
                            ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                      >
                        {active && <Check className="w-4 h-4 text-white" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <label htmlFor="custom-accent-picker" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {t.appearance.customColor}
                  </label>
                  <input
                    id="custom-accent-picker"
                    type="color"
                    aria-label={t.appearance.colorPickerAria}
                    value={isValidHexColor(draft.accentHex) ? draft.accentHex : '#2563EB'}
                    onChange={(e) => applyImmediate({ accentHex: e.target.value.toUpperCase() })}
                    className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    aria-label={t.appearance.customHexAria}
                    value={customHexInput}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setCustomHexInput(val);
                      if (isValidHexColor(val)) {
                        void applyImmediate({ accentHex: val });
                      }
                    }}
                    className="w-28 px-3 py-1.5 text-xs font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                {hexInvalid && (
                  <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                    {t.appearance.hexError}
                  </p>
                )}
              </div>

              {/* Units & Daily Nutrition Targets */}
              <form onSubmit={handleSaveGoals} className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.appearance.weightUnitSection}
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
                    {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setDraft({ ...draft, weightUnit: u })}
                        title={u === 'kg' ? t.appearance.kilograms : t.appearance.pounds}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                          draft.weightUnit === u
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {u.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.appearance.nutritionGoalsSection}
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="goal-kcal" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {t.appearance.caloriesLabel}
                    </label>
                    <input
                      id="goal-kcal"
                      type="number"
                      min={500}
                      max={10000}
                      value={draft.calorieGoal}
                      onChange={(e) => setDraft({ ...draft, calorieGoal: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="goal-protein" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {t.appearance.proteinLabel}
                    </label>
                    <input
                      id="goal-protein"
                      type="number"
                      min={10}
                      max={600}
                      value={draft.proteinGoal}
                      onChange={(e) => setDraft({ ...draft, proteinGoal: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="goal-carbs" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {t.appearance.carbsLabel}
                    </label>
                    <input
                      id="goal-carbs"
                      type="number"
                      min={10}
                      max={1200}
                      value={draft.carbsGoal}
                      onChange={(e) => setDraft({ ...draft, carbsGoal: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="goal-fat" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {t.appearance.fatLabel}
                    </label>
                    <input
                      id="goal-fat"
                      type="number"
                      min={10}
                      max={400}
                      value={draft.fatGoal}
                      onChange={(e) => setDraft({ ...draft, fatGoal: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="col-span-2">
                    <label htmlFor="goal-water" className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {t.appearance.waterLabel}
                    </label>
                    <input
                      id="goal-water"
                      type="number"
                      min={250}
                      max={12000}
                      step={50}
                      value={draft.waterGoalMl}
                      onChange={(e) => setDraft({ ...draft, waterGoalMl: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full px-4 py-2.5 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors disabled:opacity-60"
                >
                  {saving ? t.appearance.savingChanges : t.appearance.saveChanges}
                </button>
              </form>
              {children}
            </div>

            {/* Account Footer */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  {isSignedIn ? t.appearance.signedInAs : t.appearance.localDeviceMode}
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {userName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{userEmail}</p>
              </div>
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.appearance.signOut}</span>
                </button>
              ) : onSignIn ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.appearance.signInForCloudSync}</span>
                </button>
              ) : null}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
