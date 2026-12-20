import {
  AI_CONFIG_STORAGE_KEY,
  AiConfig,
  AiProviderId,
  AiStorageMode,
  providerRequiresApiKey,
} from '@/common/aiTypes';

const VALID_PROVIDERS: ReadonlySet<AiProviderId> = new Set([
  'openai',
  'gemini',
  'claude',
  'bedrock',
  'deepseek',
  'openai-compatible',
]);

const VALID_STORAGE_MODES: ReadonlySet<AiStorageMode> = new Set([
  'memory',
  'session',
  'local',
]);

const isProvider = (value: unknown): value is AiProviderId =>
  typeof value === 'string' && VALID_PROVIDERS.has(value as AiProviderId);

const isStorageMode = (value: unknown): value is AiStorageMode =>
  typeof value === 'string' && VALID_STORAGE_MODES.has(value as AiStorageMode);

export const isValidHttpUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isAiConfig = (value: unknown): value is AiConfig => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Partial<AiConfig>;

  if (
    candidate.storageMode !== undefined &&
    !isStorageMode(candidate.storageMode)
  ) {
    return false;
  }

  if (
    candidate.baseUrl !== undefined &&
    (typeof candidate.baseUrl !== 'string' ||
      (candidate.baseUrl.trim().length > 0 &&
        !isValidHttpUrl(candidate.baseUrl.trim())))
  ) {
    return false;
  }

  if (candidate.region !== undefined && typeof candidate.region !== 'string') {
    return false;
  }

  return (
    isProvider(candidate.provider) &&
    typeof candidate.apiKey === 'string' &&
    (providerRequiresApiKey(candidate.provider)
      ? candidate.apiKey.trim().length > 0
      : true) &&
    typeof candidate.model === 'string' &&
    candidate.model.trim().length > 0 &&
    typeof candidate.savedAt === 'string' &&
    (typeof candidate.redactSensitiveData === 'boolean' ||
      candidate.redactSensitiveData === undefined)
  );
};

const readFromStorage = (
  storage: Storage,
  fallbackMode: AiStorageMode,
): AiConfig | null => {
  const raw = storage.getItem(AI_CONFIG_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!isAiConfig(parsed)) {
      return null;
    }

    return {
      ...parsed,
      redactSensitiveData: parsed.redactSensitiveData !== false,
      storageMode: parsed.storageMode ?? fallbackMode,
    };
  } catch {
    return null;
  }
};

export const readAiConfig = (storage?: Storage): AiConfig | null => {
  if (storage) {
    return readFromStorage(storage, 'local');
  }

  const sessionConfig = readFromStorage(globalThis.sessionStorage, 'session');
  if (sessionConfig) {
    return sessionConfig;
  }

  return readFromStorage(globalThis.localStorage, 'local');
};

export const saveAiConfig = (config: AiConfig, storage?: Storage) => {
  if (storage) {
    storage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(config));
    return;
  }

  const mode: AiStorageMode = config.storageMode ?? 'memory';
  globalThis.sessionStorage.removeItem(AI_CONFIG_STORAGE_KEY);
  globalThis.localStorage.removeItem(AI_CONFIG_STORAGE_KEY);

  if (mode === 'session') {
    globalThis.sessionStorage.setItem(
      AI_CONFIG_STORAGE_KEY,
      JSON.stringify({ ...config, storageMode: 'session' }),
    );
    return;
  }

  if (mode === 'local') {
    globalThis.localStorage.setItem(
      AI_CONFIG_STORAGE_KEY,
      JSON.stringify({ ...config, storageMode: 'local' }),
    );
  }
};

export const clearAiConfig = (storage?: Storage) => {
  if (storage) {
    storage.removeItem(AI_CONFIG_STORAGE_KEY);
    return;
  }

  globalThis.sessionStorage.removeItem(AI_CONFIG_STORAGE_KEY);
  globalThis.localStorage.removeItem(AI_CONFIG_STORAGE_KEY);
};

export const maskApiKey = (apiKey: string) => {
  const trimmed = apiKey.trim();

  if (trimmed.length <= 8) {
    return '••••';
  }

  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
};
