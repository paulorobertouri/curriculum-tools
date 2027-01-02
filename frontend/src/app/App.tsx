import {
  BriefcaseBusiness,
  FlaskConical,
  Grid2X2,
  UserRound,
} from 'lucide-react';
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';

import { ErrorBoundary } from '@/common/ErrorBoundary';
import { GlobalErrorPage } from '@/common/GlobalErrorPage';
import { LanguageSelector } from '@/common/LanguageSelector';
import { ThemeToggle } from '@/common/ThemeToggle';
import {
  clearAiConfig,
  readAiConfig,
  saveAiConfig,
} from '@/common/aiConfigStorage';
import { AiConfig, PROVIDER_LABELS, providerIsEnabled } from '@/common/aiTypes';
import { useI18n } from '@/common/i18n';
import { clearAllLocalData } from '@/common/privacyStorage';
import { CandidateReviewer } from '@/features/reviewer/CandidateReviewer';
import { HrRanker } from '@/hr/HrRanker';
import { getProviderAdapter } from '@/provider';
import { ProviderSetup } from '@/provider/ProviderSetup';
import { ProviderStatus } from '@/provider/ProviderStatus';
import { isAbortError } from '@/provider/providerUtils';
import { QualityHarness } from '@/quality/QualityHarness';

type ActiveTool = 'candidate' | 'hr' | 'quality';

export const App = () => {
  const { t } = useI18n();
  const [config, setConfig] = useState<AiConfig | null>(() => readAiConfig());
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [editingConfig, setEditingConfig] = useState(false);
  const [activeTool, setActiveTool] = useState<ActiveTool>('candidate');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isRetesting, setIsRetesting] = useState(false);
  const [undoClearConfig, setUndoClearConfig] = useState<AiConfig | null>(null);
  const [dataResetVersion, setDataResetVersion] = useState(0);
  const clearTimeoutRef = useRef<number | null>(null);
  const retestAbortRef = useRef<AbortController | null>(null);

  const hasDisabledProvider = config
    ? !providerIsEnabled(config.provider)
    : false;
  const shouldShowSetup =
    (!config && !isDemoMode) || hasDisabledProvider || editingConfig;
  const isRedactionEnabled = config?.redactSensitiveData !== false;

  const activeToolGuide = useMemo(() => {
    if (activeTool === 'candidate') {
      return {
        title: t('app.toolIntro.candidateTitle'),
        description: t('app.toolIntro.candidateDescription'),
        steps: t('app.toolIntro.candidateSteps'),
      };
    }

    if (activeTool === 'hr') {
      return {
        title: t('app.toolIntro.hrTitle'),
        description: t('app.toolIntro.hrDescription'),
        steps: t('app.toolIntro.hrSteps'),
      };
    }

    return {
      title: t('app.toolIntro.qualityTitle'),
      description: t('app.toolIntro.qualityDescription'),
      steps: t('app.toolIntro.qualitySteps'),
    };
  }, [activeTool, t]);

  const activeContent = useMemo(() => {
    if (!config && !isDemoMode) {
      return null;
    }

    if (activeTool === 'candidate') {
      return (
        <CandidateReviewer
          key={`candidate-${dataResetVersion}`}
          config={config}
          isDemoMode={isDemoMode}
        />
      );
    }

    if (activeTool === 'hr') {
      return (
        <HrRanker
          key={`hr-${dataResetVersion}`}
          config={config}
          isDemoMode={isDemoMode}
        />
      );
    }

    if (!config) {
      return (
        <section className='rounded-3xl border border-cyan-200 bg-cyan-50/70 p-6 text-sm text-cyan-950'>
          <p className='font-bold'>{t('quality.demoRequiresProvider')}</p>
          <button
            type='button'
            onClick={() => setEditingConfig(true)}
            className='status-button touch-target mt-3'
          >
            {t('provider.status.connectReal')}
          </button>
        </section>
      );
    }

    return (
      <QualityHarness key={`quality-${dataResetVersion}`} config={config} />
    );
  }, [activeTool, config, dataResetVersion, isDemoMode, t]);

  const handleSave = (nextConfig: AiConfig) => {
    saveAiConfig(nextConfig);
    setConfig(nextConfig);
    setIsDemoMode(false);
    setEditingConfig(false);
    setStatusMessage(t('provider.status.saved'));
  };

  const handleTryDemo = () => {
    setIsDemoMode(true);
    setEditingConfig(false);
    setStatusMessage(null);
  };

  const handleClear = () => {
    if (config) {
      setUndoClearConfig(config);

      if (clearTimeoutRef.current) {
        window.clearTimeout(clearTimeoutRef.current);
      }

      clearTimeoutRef.current = window.setTimeout(() => {
        setUndoClearConfig(null);
        clearTimeoutRef.current = null;
      }, 8000);
    }

    clearAiConfig();
    setConfig(null);
    setIsDemoMode(false);
    setEditingConfig(false);
    setStatusMessage(t('provider.status.cleared'));
  };

  const handleClearAllData = () => {
    clearAllLocalData();
    setConfig(null);
    setIsDemoMode(false);
    setUndoClearConfig(null);
    setEditingConfig(false);
    setDataResetVersion(version => version + 1);
    setStatusMessage(t('provider.status.allDataCleared'));
  };

  const handleUndoClear = () => {
    if (!undoClearConfig) {
      return;
    }

    saveAiConfig(undoClearConfig);
    setConfig(undoClearConfig);
    setUndoClearConfig(null);
    setStatusMessage(t('provider.status.saved'));

    if (clearTimeoutRef.current) {
      window.clearTimeout(clearTimeoutRef.current);
      clearTimeoutRef.current = null;
    }
  };

  useEffect(
    () => () => {
      if (clearTimeoutRef.current) {
        window.clearTimeout(clearTimeoutRef.current);
      }
      retestAbortRef.current?.abort();
    },
    [],
  );

  const toolOrder: ActiveTool[] = ['candidate', 'hr', 'quality'];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = toolOrder.indexOf(activeTool);
    let nextIndex: number;

    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % toolOrder.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + toolOrder.length) % toolOrder.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = toolOrder.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setActiveTool(toolOrder[nextIndex]);
  };

  const handleRetest = async () => {
    if (!config || !providerIsEnabled(config.provider)) {
      return;
    }

    retestAbortRef.current?.abort();
    const controller = new AbortController();
    retestAbortRef.current = controller;

    setIsRetesting(true);
    setStatusMessage(null);

    try {
      const result = await getProviderAdapter(config.provider).testConnection(
        config,
        controller.signal,
      );
      setStatusMessage(result.message);
    } catch (error) {
      if (isAbortError(error)) return;

      setStatusMessage(
        error instanceof Error ? error.message : t('provider.status.failed'),
      );
    } finally {
      setIsRetesting(false);
    }
  };

  if (shouldShowSetup) {
    return (
      <ErrorBoundary fallback={<GlobalErrorPage />}>
        <ProviderSetup
          initialConfig={hasDisabledProvider ? null : config}
          onSave={handleSave}
          onCancel={
            editingConfig && (config || isDemoMode)
              ? () => setEditingConfig(false)
              : undefined
          }
          onTryDemo={!editingConfig ? handleTryDemo : undefined}
        />
      </ErrorBoundary>
    );
  }

  const storageLabel = config
    ? t(`provider.status.storage.${config.storageMode ?? 'memory'}`)
    : t('provider.status.storage.memory');

  return (
    <ErrorBoundary fallback={<GlobalErrorPage />}>
      <main className='app-shell text-slate-950'>
        <div className='pointer-events-none absolute inset-0 overflow-hidden'>
          <div className='absolute -left-24 top-24 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl' />
          <div className='absolute right-0 top-40 h-80 w-80 rounded-full bg-emerald-300/20 blur-3xl' />
        </div>

        <ProviderStatus
          config={config}
          isDemoMode={isDemoMode}
          isTesting={isRetesting}
          message={statusMessage}
          onRetest={handleRetest}
          onEdit={() => setEditingConfig(true)}
          onClear={handleClear}
          onClearAllData={handleClearAllData}
        />

        <div className='relative mx-auto w-full max-w-6xl px-4 py-2 sm:px-6 lg:px-8 lg:py-2'>
          <header className='rounded-4xl border border-white/70 bg-white/85 p-3 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-3'>
            <div className='flex flex-col gap-2'>
              <div className='flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between'>
                <div className='max-w-3xl space-y-2'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <p className='eyebrow'>{t('app.kicker')}</p>
                    <span className='rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-600'>
                      {t('app.badge')}
                    </span>
                  </div>
                  <div className='space-y-2'>
                    <h1 className='text-3xl font-black tracking-tight text-slate-950 sm:text-4xl lg:text-5xl'>
                      {t('app.title')}
                    </h1>
                    <p className='max-w-3xl text-sm leading-7 text-slate-600 sm:text-base'>
                      {t('app.subtitle')}
                    </p>
                  </div>
                </div>
                <nav
                  className='flex flex-wrap items-center gap-2 sm:justify-end'
                  aria-label='Paulo project navigation'
                >
                  <details className='relative'>
                    <summary
                      className='status-button touch-target h-10 w-10 cursor-pointer list-none justify-center gap-2 p-0 lg:w-auto lg:px-3'
                      aria-label='Open project navigation'
                      title='Projects'
                    >
                      <Grid2X2 aria-hidden='true' className='h-4 w-4' />
                      <span className='hidden text-xs lg:inline'>Projects</span>
                    </summary>
                    <div className='absolute right-0 z-50 mt-2 w-44 rounded-xl border border-slate-300 bg-white p-2 text-slate-950 shadow-xl dark:border-slate-600 dark:bg-slate-900 dark:text-white'>
                      <a
                        className='block rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        href='/'
                      >
                        Profile
                      </a>
                      <a
                        className='block rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        href='/ai-image-detector/'
                      >
                        Image AI
                      </a>
                      <a
                        className='block rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        href='/blog/en/'
                      >
                        Blog
                      </a>
                    </div>
                  </details>
                  <ThemeToggle />
                  <LanguageSelector compact />
                </nav>
              </div>

              <nav
                className='grid gap-2 rounded-3xl border border-slate-200 bg-slate-50 p-2 sm:grid-cols-3'
                role='tablist'
                aria-orientation='horizontal'
                aria-label={t('app.navLabel')}
              >
                <button
                  className={toolButtonClass(activeTool === 'candidate')}
                  type='button'
                  onClick={() => setActiveTool('candidate')}
                  onKeyDown={handleTabKeyDown}
                  role='tab'
                  id='tab-candidate'
                  aria-selected={activeTool === 'candidate'}
                  aria-controls='panel-candidate'
                  tabIndex={activeTool === 'candidate' ? 0 : -1}
                >
                  <UserRound className='h-4 w-4' />
                  <span>{t('app.tab.candidate')}</span>
                </button>
                <button
                  className={toolButtonClass(activeTool === 'hr')}
                  type='button'
                  onClick={() => setActiveTool('hr')}
                  onKeyDown={handleTabKeyDown}
                  role='tab'
                  id='tab-hr'
                  aria-selected={activeTool === 'hr'}
                  aria-controls='panel-hr'
                  tabIndex={activeTool === 'hr' ? 0 : -1}
                >
                  <BriefcaseBusiness className='h-4 w-4' />
                  <span>{t('app.tab.hr')}</span>
                </button>
                <button
                  className={toolButtonClass(activeTool === 'quality')}
                  type='button'
                  onClick={() => setActiveTool('quality')}
                  onKeyDown={handleTabKeyDown}
                  role='tab'
                  id='tab-quality'
                  aria-selected={activeTool === 'quality'}
                  aria-controls='panel-quality'
                  tabIndex={activeTool === 'quality' ? 0 : -1}
                >
                  <FlaskConical className='h-4 w-4' />
                  <span>{t('app.tab.quality')}</span>
                </button>
              </nav>
            </div>
          </header>

          {undoClearConfig ? (
            <section
              className='mt-2 flex flex-col gap-2 rounded-3xl border border-amber-200 bg-amber-50 p-2 text-sm text-amber-900 shadow-sm sm:flex-row sm:items-center sm:justify-between'
              role='status'
              aria-live='polite'
            >
              <p>{t('app.undoClear.message')}</p>
              <button
                className='status-button touch-target border-amber-300 text-amber-900'
                type='button'
                onClick={handleUndoClear}
              >
                {t('app.undoClear.action')}
              </button>
            </section>
          ) : null}

          {config ? (
            <section className='mt-2 rounded-2xl border border-amber-200/70 bg-amber-50/90 px-3 py-2 text-xs leading-5 text-amber-900 shadow-sm no-print'>
              {t('app.privacy', {
                storage: storageLabel,
                provider: PROVIDER_LABELS[config.provider],
                redaction: isRedactionEnabled
                  ? t('provider.redaction.enabled')
                  : t('provider.redaction.disabled'),
              })}
            </section>
          ) : null}

          <details className='mt-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm no-print'>
            <summary className='flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold uppercase tracking-wide text-slate-600'>
              <span>
                {t('app.toolIntro.title')}:{' '}
                <strong className='text-slate-950'>
                  {activeToolGuide.title}
                </strong>
              </span>
              <span className='text-[11px] font-semibold text-cyan-700'>
                {t('app.toolIntro.toggle')}
              </span>
            </summary>
            <div className='mt-2 border-t border-slate-100 pt-2'>
              <p className='text-sm leading-6 text-slate-700'>
                {activeToolGuide.description}
              </p>
              <p className='mt-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-700'>
                {activeToolGuide.steps}
              </p>
            </div>
          </details>

          <div
            className='mt-2'
            role='tabpanel'
            id={`panel-${activeTool}`}
            aria-labelledby={`tab-${activeTool}`}
          >
            {activeContent}
          </div>
        </div>
      </main>
    </ErrorBoundary>
  );
};

const toolButtonClass = (active: boolean) =>
  ['tab-button sm:px-5', active ? 'state-selected' : ''].join(' ');
