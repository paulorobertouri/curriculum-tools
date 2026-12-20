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
import { extractChatCompletionText } from '@/provider/responseParsing';

const DEEPSEEK_CHAT_URL = 'https://api.deepseek.com/chat/completions';
const DEEPSEEK_MODELS_URL = 'https://api.deepseek.com/models';

export const deepseekProvider: AiProviderAdapter = {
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
      return { ok: true, message: 'DeepSeek responded successfully.' };
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  async listModels(config, signal): Promise<string[]> {
    try {
      const response = await fetch(DEEPSEEK_MODELS_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
        },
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

  const response = await fetchWithRetry(
    DEEPSEEK_CHAT_URL,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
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
