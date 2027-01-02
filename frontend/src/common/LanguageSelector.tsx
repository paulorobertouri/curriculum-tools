import { Globe2 } from 'lucide-react';

import { Locale, useI18n } from '@/common/i18n';

type LanguageSelectorProps = {
  compact?: boolean;
};

export function LanguageSelector({ compact = false }: LanguageSelectorProps) {
  const { locale, setLocale, t } = useI18n();

  const localeLabels: Record<Locale, string> = {
    'en-US': 'English (US)',
    'pt-BR': 'Português (Brasil)',
    'es-MX': 'Español (México)',
    'fr-CA': 'Français (Canada)',
  };

  return (
    <details className={compact ? 'relative' : 'space-y-2'}>
      {compact ? null : (
        <span className='field-label'>{t('language.label')}</span>
      )}
      <summary
        className={
          compact
            ? 'status-button touch-target h-10 list-none items-center gap-2 px-0 lg:w-[118px] lg:px-3'
            : 'status-button touch-target cursor-pointer list-none'
        }
        aria-label={t('language.label')}
      >
        <Globe2
          aria-hidden='true'
          className='h-4 w-4 text-slate-700 dark:text-slate-200'
        />
        {compact ? (
          <span className='hidden max-w-[74px] truncate text-xs font-semibold lg:inline'>
            {localeLabels[locale]}
          </span>
        ) : null}
      </summary>
      <div className='absolute right-0 z-50 mt-2 w-52 rounded-xl border border-slate-300 bg-white p-2 text-slate-950 shadow-xl dark:border-slate-600 dark:bg-slate-900 dark:text-white'>
        {Object.entries(localeLabels).map(([value, label]) => (
          <button
            type='button'
            key={value}
            className='flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-semibold text-slate-900 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800'
            aria-current={locale === value ? 'true' : undefined}
            onClick={() => setLocale(value as Locale)}
          >
            {label}
          </button>
        ))}
      </div>
    </details>
  );
}
