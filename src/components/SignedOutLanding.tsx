import React from 'react';
import {
  Calendar,
  CheckSquare,
  Dumbbell,
  Flame,
  Globe,
  GraduationCap,
  Moon,
  Palette,
  Smartphone,
  Sun,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';
import { ACCENT_PRESETS, type ThemeMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SignedOutLandingProps {
  onSignIn: () => void;
  onContinueLocal: () => void;
  isSigningIn: boolean;
  notice: string | null;
  themeMode: ThemeMode;
  isDarkResolved: boolean;
  accentHex: string;
  onToggleTheme: () => void;
  onSelectAccent: (hex: string) => void;
}

export const SignedOutLanding: React.FC<SignedOutLandingProps> = ({
  onSignIn,
  onContinueLocal,
  isSigningIn,
  notice,
  isDarkResolved,
  accentHex,
  onToggleTheme,
  onSelectAccent,
}) => {
  const { language, setLanguage, t } = useLanguage();

  const capabilities = [
    { icon: Calendar, ...t.landing.capabilities.calendar },
    { icon: CheckSquare, ...t.landing.capabilities.tasks },
    { icon: Flame, ...t.landing.capabilities.habits },
    { icon: Dumbbell, ...t.landing.capabilities.fitness },
    { icon: Palette, ...t.landing.capabilities.studio },
    { icon: GraduationCap, ...t.landing.capabilities.college },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4 sm:gap-8 border-b border-slate-200 dark:border-slate-800">
        <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0">
          Cadence
        </span>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div
            className="hidden md:flex items-center gap-1.5"
            role="group"
            aria-label={t.landing.accentColorPreviewAria}
          >
            {ACCENT_PRESETS.slice(0, 5).map((preset) => {
              const active = preset.hex.toUpperCase() === accentHex.toUpperCase();
              const labelName = t.appearance.accentNames[preset.name] || preset.name;
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => onSelectAccent(preset.hex)}
                  aria-label={t.landing.setAccentAria(labelName)}
                  aria-pressed={active}
                  className={`w-6 h-6 rounded-full transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-500)] ${
                    active
                      ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-950 scale-105'
                      : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                />
              );
            })}
          </div>

          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setLanguage(language === 'pt-BR' ? 'en' : 'pt-BR')}
            aria-label={t.common.switchLanguageAria}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{language === 'pt-BR' ? 'PT-BR' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDarkResolved ? t.common.switchToLight : t.common.switchToAmoled}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            {isDarkResolved ? (
              <>
                <Sun className="w-4 h-4" aria-hidden="true" />
                <span>{t.common.light}</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" aria-hidden="true" />
                <span>{t.common.amoled}</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-12 items-start">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 space-y-6"
        >
          <div className="space-y-4">
            <p className="text-sm font-medium text-[var(--accent-text)]">{t.landing.eyebrow}</p>
            <h1 className="font-display text-4xl sm:text-[2.75rem] font-bold tracking-tight leading-[1.12] text-slate-900 dark:text-white">
              {t.landing.headline}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
              {t.landing.subtitle}
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="gsi-material-button w-full sm:w-auto min-w-[220px]"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isSigningIn ? t.landing.connectingToGoogle : t.landing.signInWithGoogle}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={onContinueLocal}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Smartphone className="w-4 h-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <span>{t.landing.continueOnDevice}</span>
              </button>
            </div>

            {notice && (
              <p
                role="alert"
                className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-4 py-3"
              >
                {notice}
              </p>
            )}

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.landing.privacyNote}
            </p>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8"
        >
          <div className="pb-5 mb-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {t.landing.unlocksHeading}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t.landing.unlocksSubtitle}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div key={cap.title} className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className="w-4 h-4 text-[var(--accent-text)] shrink-0"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {cap.title}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {cap.description}
                  </p>
                </div>
              );
            })}
          </div>
        </motion.section>
      </main>
    </div>
  );
};
