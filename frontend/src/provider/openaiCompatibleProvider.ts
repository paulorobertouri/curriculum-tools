import {
  AiConfig,
  AiProviderAdapter,
  DEFAULT_BASE_URLS,
  TestResult,
} from '@/common/aiTypes';
import {
  TEST_PROMPT,
  assertSuccessfulResponse,
  ensureHello,
  fetchWithRetry,
  isAbortError,
  isPromptRedactionEnabled,
  normalizeBaseUrl,
  sanitizePromptForProvider,
  toProviderError,
} from '@/provider/providerUtils';
import { createStandardWorkflows } from '@/provider/providerWorkflows';
import { extractChatCompletionText } from '@/provider/responseParsing';

const DEFAULT_OPENAI_COMPATIBLE_URL =
  DEFAULT_BASE_URLS['openai-compatible'] ?? 'http://localhost:11434/v1';

const buildHeaders = (apiKey: string): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (apiKey.trim()) {
    headers.Authorization = `Bearer ${apiKey.trim()}`;
  }

  return headers;
};

export const openaiCompatibleProvider: AiProviderAdapter = {
  async testConnection(config, signal): Promise<TestResult> {
    try {
      const text = await createChatCompletion(
        config,
        TEST_PROMPT,
        false,
        signal,
        0,
      );
      ensureHello(text);
      return {
        ok: true,
        message: 'OpenAI-compatible endpoint responded successfully.',
      };
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  async listModels(config, signal): Promise<string[]> {
    try {
      const baseUrl = normalizeBaseUrl(
        config.baseUrl,
        DEFAULT_OPENAI_COMPATIBLE_URL,
      );
      const response = await fetch(`${baseUrl}/models`, {
        method: 'GET',
        headers: buildHeaders(config.apiKey),
        signal,
      });

      await assertSuccessfulResponse(response);

      const body = (await response.json()) as {
        data?: Array<{ id?: string }>;
      };

      return (body.data ?? [])
        .map(model => model.id?.trim() ?? '')
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  ...createStandardWorkflows((config, prompt, _, signal) =>
    createChatCompletion(config, prompt, true, signal, 2),
  ),
};

const createChatCompletion = async (
  config: AiConfig,
  prompt: string,
  jsonMode: boolean,
  signal?: AbortSignal,
  maxRetries = 0,
) => {
  const sanitizedPrompt = sanitizePromptForProvider(
    prompt,
    isPromptRedactionEnabled(config),
  );
  const baseUrl = normalizeBaseUrl(
    config.baseUrl,
    DEFAULT_OPENAI_COMPATIBLE_URL,
  );

  const response = await fetchWithRetry(
    `${baseUrl}/chat/completions`,
    {
      method: 'POST',
      headers: buildHeaders(config.apiKey),
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'user', content: sanitizedPrompt }],
        ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal,
    },
    { maxRetries },
  );

  await assertSuccessfulResponse(response);

  const body = await response.json();
  return extractChatCompletionText(body);
};
