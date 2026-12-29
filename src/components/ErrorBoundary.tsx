import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { normalizeAppLanguage, TRANSLATIONS } from '../i18n/translations';

interface State {
  hasError: boolean;
  message: string;
}

function getActiveTranslations() {
  try {
    const raw = window.localStorage.getItem('cadence_theme_pref_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as { language?: unknown };
      return TRANSLATIONS[normalizeAppLanguage(parsed.language)];
    }
  } catch {
    // Fallback to pt-BR
  }
  return TRANSLATIONS['pt-BR'];
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || getActiveTranslations().common.errorFallback,
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      const t = getActiveTranslations();
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed.error) {
          friendly = `${parsed.error}${parsed.path ? ` (${parsed.operationType} on ${parsed.path})` : ''}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h1 className="text-lg font-semibold">{t.common.errorHeading}</h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              {t.common.reloadApp}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
