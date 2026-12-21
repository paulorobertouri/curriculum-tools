import { AiConfig, AiProviderAdapter, TestResult } from '@/common/aiTypes';
import {
  TEST_PROMPT,
  assertSuccessfulResponse,
  ensureHello,
  fetchWithRetry,
  isAbortError,
  isPromptRedactionEnabled,
  sanitizePromptForProvider,
  toProviderError,
} from '@/provider/providerUtils';
import { createStandardWorkflows } from '@/provider/providerWorkflows';
import { extractAnthropicText } from '@/provider/responseParsing';

const ANTHROPIC_MESSAGES_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_MODELS_URL = 'https://api.anthropic.com/v1/models';
const ANTHROPIC_VERSION = '2023-06-01';

const buildAnthropicHeaders = (apiKey: string): Record<string, string> => ({
  'x-api-key': apiKey,
  'anthropic-version': ANTHROPIC_VERSION,
  'anthropic-dangerous-direct-browser-access': 'true',
  'content-type': 'application/json',
});

export const claudeProvider: AiProviderAdapter = {
  async testConnection(config, signal): Promise<TestResult> {
    try {
      const text = await createMessage(config, TEST_PROMPT, 64, signal, 0);
      ensureHello(text);
      return { ok: true, message: 'Claude responded successfully.' };
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  async listModels(config, signal): Promise<string[]> {
    try {
      const response = await fetch(ANTHROPIC_MODELS_URL, {
        method: 'GET',
        headers: buildAnthropicHeaders(config.apiKey),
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
    createMessage(config, prompt, 4096, signal, 2),
  ),
};

const createMessage = async (
  config: AiConfig,
  prompt: string,
  maxTokens: number,
  signal?: AbortSignal,
  maxRetries = 0,
) => {
  const sanitizedPrompt = sanitizePromptForProvider(
    prompt,
    isPromptRedactionEnabled(config),
  );

  const response = await fetchWithRetry(
    ANTHROPIC_MESSAGES_URL,
    {
      method: 'POST',
      headers: buildAnthropicHeaders(config.apiKey),
      body: JSON.stringify({
        model: config.model,
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: sanitizedPrompt }],
      }),
      signal,
    },
    { maxRetries },
  );

  await assertSuccessfulResponse(response);

  const body = await response.json();
  return extractAnthropicText(body);
};
