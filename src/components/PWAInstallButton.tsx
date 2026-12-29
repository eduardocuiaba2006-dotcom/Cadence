import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { language } = useLanguage();
  const isPt = language === 'pt-BR';
  const { isInstallable, isInstalled, isIOS, isNativeCapacitor, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isNativeCapacitor) return null;
  if (!isInstallable && !isIOS) return null;

  const label = isPt ? 'Instalar app' : 'Install app';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        aria-label={label}
        className={`inline-flex items-center gap-1.5 font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
        }`}
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowIOSGuide(true)}
        aria-label={label}
        className={`inline-flex items-center gap-1.5 font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
        }`}
      >
        <Smartphone className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isPt ? 'Instalar Cadence no celular' : 'Install Cadence on your phone'}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {isPt ? 'Adicionar à Tela de Início' : 'Add to Home Screen'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isPt
                    ? 'Use o Cadence em tela cheia como aplicativo no seu celular.'
                    : 'Run Cadence full-screen like an app on your phone.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={isPt ? 'Fechar' : 'Close'}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 list-decimal list-inside">
              <li>
                {isPt ? 'Toque no botão ' : 'Tap the '}
                <Share className="inline w-3.5 h-3.5 mx-0.5 text-[var(--accent-text)]" aria-hidden="true" />
                <strong>{isPt ? 'Compartilhar' : 'Share'}</strong>
                {isPt ? ' do navegador.' : ' button in Safari.'}
              </li>
              <li>
                {isPt ? 'Selecione ' : 'Select '}
                <strong>{isPt ? 'Adicionar à Tela de Início' : 'Add to Home Screen'}</strong>.
              </li>
              <li>
                {isPt ? 'Toque em ' : 'Tap '}
                <strong>{isPt ? 'Adicionar' : 'Add'}</strong>
                {isPt ? ' para finalizar.' : ' to finish.'}
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 px-4 rounded-lg text-sm font-medium bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors"
            >
              {isPt ? 'Entendi' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
