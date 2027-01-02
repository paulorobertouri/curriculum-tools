import { Grid2X2, KeyRound, Loader2, Play, ShieldCheck, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { LanguageSelector } from '@/common/LanguageSelector';
import { ThemeToggle } from '@/common/ThemeToggle';
import { isValidHttpUrl } from '@/common/aiConfigStorage';
import {
  AiConfig,
  AiProviderId,
  AiStorageMode,
  BEDROCK_REGIONS,
  DEFAULT_BASE_URLS,
  DEFAULT_BEDROCK_REGION,
  DEFAULT_MODELS,
  ENABLED_PROVIDER_IDS,
  PROVIDER_LABELS,
  PROVIDER_RISK_I18N_KEY,
  SUGGESTED_MODELS,
  providerIsEnabled,
  providerRequiresApiKey,
  providerUsesBaseUrl,
  providerUsesRegion,
} from '@/common/aiTypes';
import { useI18n } from '@/common/i18n';
import {
  listProviderModelsUseCase,
  testProviderConnectionUseCase,
} from '@/provider/providerSetupUseCases';
import { isAbortError } from '@/provider/providerUtils';

type ProviderSetupProps = {
  readonly initialConfig?: AiConfig | null;
  readonly onSave: (config: AiConfig) => void;
  readonly onCancel?: () => void;
  readonly onTryDemo?: () => void;
};

export function ProviderSetup({
  initialConfig,
  onSave,
  onCancel,
  onTryDemo,
}: ProviderSetupProps) {
  const { t } = useI18n();
  const modelOptionsId = 'provider-model-options';
  const initialProvider: AiProviderId =
    initialConfig && providerIsEnabled(initialConfig.provider)
      ? initialConfig.provider
      : 'openai';

  const [provider, setProvider] = useState<AiProviderId>(initialProvider);
  const [apiKey, setApiKey] = useState(
    initialConfig?.provider === initialProvider ? initialConfig.apiKey : '',
  );
  const [model, setModel] = useState(
    initialConfig?.provider === initialProvider
      ? initialConfig.model
      : DEFAULT_MODELS[initialProvider],
  );
  const [baseUrl, setBaseUrl] = useState(
    initialConfig?.provider === initialProvider
      ? (initialConfig.baseUrl ?? DEFAULT_BASE_URLS[initialProvider] ?? '')
      : (DEFAULT_BASE_URLS[initialProvider] ?? ''),
  );
  const [region, setRegion] = useState(
    initialConfig?.provider === initialProvider
      ? (initialConfig.region ?? DEFAULT_BEDROCK_REGION)
      : DEFAULT_BEDROCK_REGION,
  );
  const [storageMode, setStorageMode] = useState<AiStorageMode>(
    initialConfig?.storageMode ?? 'memory',
  );
  const [redactSensitiveData, setRedactSensitiveData] = useState(
    initialConfig?.redactSensitiveData ?? true,
  );
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [status, setStatus] = useState<{
    kind: 'error' | 'info';
    text: string;
  } | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isFetchingModels, setIsFetchingModels] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      abortControllerRef.current?.abort();
    },
    [],
  );

  const apiKeyRequired = providerRequiresApiKey(provider);
  const showBaseUrl = providerUsesBaseUrl(provider);
  const showRegion = providerUsesRegion(provider);

  const providerRiskKey = PROVIDER_RISK_I18N_KEY[provider];
  const providerRiskMessage = providerRiskKey ? t(providerRiskKey) : null;

  const modelOptions = useMemo(() => {
    const merged = new Set<string>([
      ...availableModels,
      ...(SUGGESTED_MODELS[provider] ?? []),
    ]);
    return Array.from(merged);
  }, [availableModels, provider]);

  const handleProviderChange = (nextProvider: AiProviderId) => {
    abortControllerRef.current?.abort();
    setProvider(nextProvider);
    setModel(DEFAULT_MODELS[nextProvider]);
    setBaseUrl(DEFAULT_BASE_URLS[nextProvider] ?? '');
    setRegion(DEFAULT_BEDROCK_REGION);
    setAvailableModels([]);
    setStatus(null);
  };

  const buildCandidateConfig = (): AiConfig => ({
    provider,
    apiKey: apiKey.trim(),
    model: model.trim(),
    savedAt: new Date().toISOString(),
    redactSensitiveData,
    storageMode,
    ...(showBaseUrl && baseUrl.trim() ? { baseUrl: baseUrl.trim() } : {}),
    ...(showRegion ? { region: region.trim() || DEFAULT_BEDROCK_REGION } : {}),
  });

  const validateBaseUrlIfPresent = (): boolean => {
    if (showBaseUrl && baseUrl.trim() && !isValidHttpUrl(baseUrl.trim())) {
      setStatus({ kind: 'error', text: t('provider.setup.validationUrl') });
      return false;
    }
    return true;
  };

  const handleFetchModels = async () => {
    setStatus(null);

    if (apiKeyRequired && !apiKey.trim()) {
      setStatus({ kind: 'error', text: t('provider.setup.validation') });
      return;
    }

    if (!validateBaseUrlIfPresent()) {
      return;
    }

    const config = buildCandidateConfig();
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsFetchingModels(true);

    try {
      const { supported, models } = await listProviderModelsUseCase(
        config,
        controller.signal,
      );

      if (!supported) {
        setStatus({
          kind: 'info',
          text: t('provider.setup.modelsUnsupported'),
        });
        return;
      }

      setAvailableModels(models);

      if (models.length === 0) {
        setStatus({ kind: 'info', text: t('provider.setup.modelsEmpty') });
        return;
      }

      if (!models.includes(model.trim())) {
        setModel(models[0]);
      }

      setStatus({
        kind: 'info',
        text: t('provider.setup.modelsFetched', {
          count: String(models.length),
        }),
      });
    } catch (error) {
      if (isAbortError(error)) return;

      setStatus({
        kind: 'error',
        text:
          error instanceof Error ? error.message : t('provider.status.failed'),
      });
    } finally {
      setIsFetchingModels(false);
    }
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);

    if (!model.trim()) {
      setStatus({ kind: 'error', text: t('provider.setup.validationModel') });
      return;
    }

    if (apiKeyRequired && !apiKey.trim()) {
      setStatus({ kind: 'error', text: t('provider.setup.validation') });
      return;
    }

    if (!validateBaseUrlIfPresent()) {
      return;
    }

    const config = buildCandidateConfig();
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsTesting(true);

    try {
      await testProviderConnectionUseCase(config, controller.signal);
      onSave(config);
    } catch (error) {
      if (isAbortError(error)) return;

      setStatus({
        kind: 'error',
        text:
          error instanceof Error ? error.message : t('provider.status.failed'),
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <main className='app-shell text-slate-950'>
      <div className='pointer-events-none absolute inset-0 overflow-hidden'>
        <div className='absolute -left-28 top-20 h-80 w-80 rounded-full bg-cyan-300/20 blur-3xl' />
        <div className='absolute right-0 top-24 h-80 w-80 rounded-full bg-emerald-300/20 blur-3xl' />
      </div>

      <div className='relative mx-auto grid min-h-screen max-w-7xl content-center gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8'>
        <section className='grid gap-6 rounded-4xl border border-white/70 bg-white/85 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur sm:p-8 lg:grid-cols-[1fr_0.95fr] lg:p-10'>
          <div className='space-y-6'>
            <div className='flex items-center justify-between gap-2'>
              {onCancel ? (
                <button
                  type='button'
                  onClick={onCancel}
                  className='status-button touch-target text-xs'
                >
                  <X className='h-4 w-4' />
                  {t('common.cancel')}
                </button>
              ) : (
                <span />
              )}
              <nav
                className='flex flex-wrap items-center justify-end gap-2'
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
            <span className='inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-cyan-800'>
              <ShieldCheck className='h-4 w-4' />
              {t('provider.setup.badge')}
            </span>
            <div className='space-y-3'>
              <h1 className='text-4xl font-black tracking-tight text-slate-950 sm:text-5xl lg:text-6xl'>
                {t('provider.setup.title')}
              </h1>
              <p className='max-w-2xl text-base leading-7 text-slate-600 sm:text-lg'>
                {t('provider.setup.subtitle')}
              </p>
            </div>
            <dl className='grid gap-3 sm:grid-cols-3'>
              <div className='rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm'>
                <dt className='text-xs font-bold uppercase tracking-wide text-slate-500'>
                  {t('provider.setup.feature.browser')}
                </dt>
                <dd className='mt-1 text-sm font-semibold text-slate-950'>
                  {t('provider.setup.feature.browserValue')}
                </dd>
              </div>
              <div className='rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm'>
                <dt className='text-xs font-bold uppercase tracking-wide text-slate-500'>
                  {t('provider.setup.feature.storage')}
                </dt>
                <dd className='mt-1 text-sm font-semibold text-slate-950'>
                  {t('provider.setup.feature.storageValue')}
                </dd>
              </div>
              <div className='rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm'>
                <dt className='text-xs font-bold uppercase tracking-wide text-slate-500'>
                  {t('provider.setup.feature.direct')}
                </dt>
                <dd className='mt-1 text-sm font-semibold text-slate-950'>
                  {t('provider.setup.feature.directValue')}
                </dd>
              </div>
            </dl>
            <div className='rounded-3xl border border-amber-200/70 bg-amber-50/90 p-4 text-sm leading-6 text-amber-900 shadow-sm'>
              {t('provider.setup.privacy')}
            </div>

            {onTryDemo ? (
              <div className='flex flex-wrap items-center gap-3'>
                <button
                  type='button'
                  onClick={onTryDemo}
                  className='status-button touch-target border-cyan-300 bg-cyan-50 text-cyan-900 hover:bg-cyan-100'
                >
                  <Play className='h-4 w-4' />
                  {t('provider.setup.tryDemo')}
                </button>
                <span className='text-xs text-slate-500'>
                  {t('provider.setup.tryDemoHint')}
                </span>
              </div>
            ) : null}
          </div>

          <form
            className='grid gap-4 rounded-[1.75rem] border border-slate-200 bg-white p-5 text-slate-950 shadow-[0_18px_50px_rgba(15,23,42,0.08)] sm:p-6'
            onSubmit={handleSubmit}
          >
            <div className='space-y-2'>
              <label className='text-sm font-bold' htmlFor='provider'>
                {t('provider.setup.provider')}
              </label>
              <select
                id='provider'
                className='text-input touch-target'
                value={provider}
                onChange={event =>
                  handleProviderChange(event.target.value as AiProviderId)
                }
              >
                {ENABLED_PROVIDER_IDS.map(id => (
                  <option key={id} value={id}>
                    {PROVIDER_LABELS[id]}
                  </option>
                ))}
              </select>
            </div>

            {showRegion ? (
              <div className='space-y-2'>
                <label className='text-sm font-bold' htmlFor='bedrock-region'>
                  {t('provider.setup.region')}
                </label>
                <select
                  id='bedrock-region'
                  className='text-input touch-target'
                  value={region}
                  onChange={event => setRegion(event.target.value)}
                >
                  {BEDROCK_REGIONS.map(awsRegion => (
                    <option key={awsRegion} value={awsRegion}>
                      {awsRegion}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {showBaseUrl ? (
              <div className='space-y-2'>
                <label className='text-sm font-bold' htmlFor='base-url'>
                  {provider === 'bedrock'
                    ? t('provider.setup.baseUrlOptional')
                    : t('provider.setup.baseUrl')}
                </label>
                <input
                  id='base-url'
                  className='text-input touch-target'
                  type='url'
                  value={baseUrl}
                  onChange={event => setBaseUrl(event.target.value)}
                  placeholder={
                    provider === 'bedrock'
                      ? 'https://your-bedrock-proxy.example.com'
                      : 'http://localhost:11434/v1'
                  }
                />
              </div>
            ) : null}

            <div className='space-y-2'>
              <label className='text-sm font-bold' htmlFor='api-key'>
                {apiKeyRequired
                  ? t('provider.setup.key')
                  : t('provider.setup.keyOptional')}
              </label>
              <input
                id='api-key'
                className='text-input touch-target'
                type='password'
                autoComplete='off'
                value={apiKey}
                onChange={event => setApiKey(event.target.value)}
                placeholder={
                  apiKeyRequired
                    ? t('provider.setup.placeholder')
                    : t('provider.setup.placeholderOptional')
                }
              />
            </div>

            {providerRiskMessage ? (
              <p className='rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
                <span className='font-bold'>
                  {t('provider.setup.risk.title')}{' '}
                </span>
                {providerRiskMessage}
              </p>
            ) : null}

            <div className='space-y-2'>
              <div className='flex items-center justify-between gap-3'>
                <label className='text-sm font-bold' htmlFor='model'>
                  {t('provider.setup.model')}
                </label>
                <button
                  className='status-button touch-target text-xs'
                  type='button'
                  onClick={handleFetchModels}
                  disabled={isFetchingModels || isTesting}
                >
                  {isFetchingModels
                    ? t('provider.setup.fetchingModels')
                    : t('provider.setup.fetchModels')}
                </button>
              </div>
              <input
                id='model'
                className='text-input touch-target'
                value={model}
                onChange={event => setModel(event.target.value)}
                list={modelOptions.length > 0 ? modelOptionsId : undefined}
              />
              {modelOptions.length > 0 ? (
                <datalist id={modelOptionsId}>
                  {modelOptions.map(option => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              ) : null}
            </div>

            <div className='space-y-2'>
              <label className='text-sm font-bold' htmlFor='storage-mode'>
                {t('provider.setup.storageMode.label')}
              </label>
              <select
                id='storage-mode'
                className='text-input touch-target'
                value={storageMode}
                onChange={event =>
                  setStorageMode(event.target.value as AiStorageMode)
                }
              >
                <option value='memory'>
                  {t('provider.setup.storageMode.memory')}
                </option>
                <option value='session'>
                  {t('provider.setup.storageMode.session')}
                </option>
                <option value='local'>
                  {t('provider.setup.storageMode.local')}
                </option>
              </select>
            </div>

            <label className='flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3'>
              <input
                className='mt-1 h-5 w-5 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500'
                type='checkbox'
                checked={redactSensitiveData}
                onChange={event => setRedactSensitiveData(event.target.checked)}
              />
              <span className='text-sm text-slate-700'>
                <span className='block font-bold text-slate-950'>
                  {t('provider.setup.redaction.label')}
                </span>
                {t('provider.setup.redaction.help')}
              </span>
            </label>

            {status ? (
              <p
                role={status.kind === 'error' ? 'alert' : 'status'}
                aria-live='polite'
                className={
                  status.kind === 'error'
                    ? 'rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700'
                    : 'rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900'
                }
              >
                {status.text}
              </p>
            ) : null}

            <button
              className='primary-button touch-target w-full'
              type='submit'
              disabled={isTesting}
            >
              {isTesting ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <KeyRound className='h-4 w-4' />
              )}
              {isTesting
                ? t('provider.setup.testing')
                : t('provider.setup.submit')}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
