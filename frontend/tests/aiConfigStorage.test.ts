import { beforeEach, describe, expect, it } from 'vitest';

import {
  clearAiConfig,
  isAiConfig,
  isValidHttpUrl,
  maskApiKey,
  readAiConfig,
  saveAiConfig,
} from '@/common/aiConfigStorage';
import { AI_CONFIG_STORAGE_KEY, AiConfig } from '@/common/aiTypes';
import {
  saveCandidateCvDraft,
  setCandidateDraftPersistence,
} from '@/common/candidateDraftStorage';
import { saveEvaluationRuns } from '@/common/evaluationHarnessStorage';
import { saveHrDecisions } from '@/common/hrDecisionsStorage';
import { clearAllLocalData } from '@/common/privacyStorage';

const config: AiConfig = {
  provider: 'openai',
  apiKey: 'sk-test-123456',
  model: 'gpt-6-luna',
  savedAt: '2026-12-20T00:00:00.000Z',
  redactSensitiveData: true,
  storageMode: 'local',
};

describe('aiConfigStorage', () => {
  beforeEach(() => {
    globalThis.localStorage.clear();
    globalThis.sessionStorage.clear();
  });

  it('saves and reads valid provider config with explicit storage', () => {
    const storage = globalThis.localStorage;

    saveAiConfig(config, storage);

    expect(readAiConfig(storage)).toEqual(config);
  });

  it('keeps config in memory only by default without writing to storage', () => {
    saveAiConfig({ ...config, storageMode: 'memory' });

    expect(globalThis.localStorage.getItem(AI_CONFIG_STORAGE_KEY)).toBeNull();
    expect(globalThis.sessionStorage.getItem(AI_CONFIG_STORAGE_KEY)).toBeNull();
    expect(readAiConfig()).toBeNull();
  });

  it('saves to sessionStorage when storageMode is session', () => {
    saveAiConfig({ ...config, storageMode: 'session' });

    expect(globalThis.localStorage.getItem(AI_CONFIG_STORAGE_KEY)).toBeNull();
    expect(readAiConfig()).toMatchObject({
      provider: 'openai',
      storageMode: 'session',
    });
  });

  it('saves to localStorage when storageMode is local and clears sessionStorage', () => {
    saveAiConfig({ ...config, storageMode: 'session' });
    saveAiConfig({ ...config, storageMode: 'local' });

    expect(globalThis.sessionStorage.getItem(AI_CONFIG_STORAGE_KEY)).toBeNull();
    expect(readAiConfig()).toMatchObject({
      provider: 'openai',
      storageMode: 'local',
    });
  });

  it('ignores invalid stored config', () => {
    const storage = globalThis.localStorage;
    storage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify({ provider: 'x' }));

    expect(readAiConfig(storage)).toBeNull();
  });

  it('clears saved config across session and local storage', () => {
    saveAiConfig({ ...config, storageMode: 'local' });
    clearAiConfig();

    expect(readAiConfig()).toBeNull();
  });

  it('masks API keys for display', () => {
    expect(maskApiKey('sk-test-123456')).toBe('sk-t...3456');
    expect(maskApiKey('short')).toBe('••••');
  });

  it('rejects empty apiKey for providers that require keys', () => {
    expect(
      isAiConfig({
        ...config,
        apiKey: '',
      }),
    ).toBe(false);
  });

  it('allows empty apiKey for openai-compatible provider and validates baseUrl', () => {
    expect(
      isAiConfig({
        provider: 'openai-compatible',
        apiKey: '',
        model: 'llama3.3',
        baseUrl: 'http://localhost:11434/v1',
        savedAt: '2026-12-20T00:00:00.000Z',
      }),
    ).toBe(true);

    expect(
      isAiConfig({
        provider: 'openai-compatible',
        apiKey: '',
        model: 'llama3.3',
        baseUrl: 'javascript:alert(1)',
        savedAt: '2026-12-20T00:00:00.000Z',
      }),
    ).toBe(false);

    expect(isValidHttpUrl('https://api.example.com/v1')).toBe(true);
    expect(isValidHttpUrl('ftp://example.com')).toBe(false);
  });

  it('accepts claude and bedrock provider configs', () => {
    expect(
      isAiConfig({
        provider: 'claude',
        apiKey: 'sk-ant-123',
        model: 'claude-sonnet-5-5',
        savedAt: '2026-12-20T00:00:00.000Z',
      }),
    ).toBe(true);

    expect(
      isAiConfig({
        provider: 'bedrock',
        apiKey: 'abrk-live-123',
        model: 'us.anthropic.claude-sonnet-5-5',
        region: 'us-east-1',
        savedAt: '2026-12-20T00:00:00.000Z',
      }),
    ).toBe(true);
  });

  it('defaults redaction to enabled for legacy stored config', () => {
    const storage = globalThis.localStorage;
    storage.setItem(
      AI_CONFIG_STORAGE_KEY,
      JSON.stringify({
        provider: 'openai',
        apiKey: 'sk-test-123456',
        model: 'gpt-6-luna',
        savedAt: '2026-05-18T00:00:00.000Z',
      }),
    );

    expect(readAiConfig(storage)).toMatchObject({ redactSensitiveData: true });
  });

  it('preserves explicit redaction disabled config', () => {
    const storage = globalThis.localStorage;

    saveAiConfig(
      {
        ...config,
        redactSensitiveData: false,
      },
      storage,
    );

    expect(readAiConfig(storage)).toMatchObject({ redactSensitiveData: false });
  });

  it('clears all local privacy-sensitive data in one call', () => {
    saveAiConfig({ ...config, storageMode: 'local' });
    setCandidateDraftPersistence(true);
    saveCandidateCvDraft('Sensitive CV');
    saveHrDecisions({
      'c-1': {
        candidateId: 'c-1',
        status: 'shortlist',
        note: 'Strong',
        tags: [],
        updatedAt: '2026-12-20T00:00:00.000Z',
      },
    });
    saveEvaluationRuns([
      {
        id: 'run-1',
        provider: 'openai',
        model: 'gpt-6-luna',
        promptVersions: {},
        ranAt: '2026-12-20T00:00:00.000Z',
        candidateRuns: [],
        hrRuns: [],
      },
    ]);

    clearAllLocalData();

    expect(readAiConfig()).toBeNull();
    expect(globalThis.localStorage.length).toBe(0);
    expect(globalThis.sessionStorage.length).toBe(0);
  });
});
