import {
  AiConfig,
  AiProviderAdapter,
  DEFAULT_BEDROCK_REGION,
  SUGGESTED_MODELS,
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
import { extractBedrockConverseText } from '@/provider/responseParsing';

const resolveBedrockRuntimeUrl = (config: AiConfig): string => {
  const region = config.region?.trim() || DEFAULT_BEDROCK_REGION;
  return normalizeBaseUrl(
    config.baseUrl,
    `https://bedrock-runtime.${region}.amazonaws.com`,
  );
};

export const bedrockProvider: AiProviderAdapter = {
  async testConnection(config, signal): Promise<TestResult> {
    try {
      const text = await converse(config, TEST_PROMPT, 64, signal, 0);
      ensureHello(text);
      return { ok: true, message: 'Amazon Bedrock responded successfully.' };
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  async listModels(): Promise<string[]> {
    return [...SUGGESTED_MODELS.bedrock];
  },

  ...createStandardWorkflows((config, prompt, _, signal) =>
    converse(config, prompt, 4096, signal, 2),
  ),
};

const converse = async (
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

  const endpoint = `${resolveBedrockRuntimeUrl(config)}/model/${encodeURIComponent(
    config.model,
  )}/converse`;

  const response = await fetchWithRetry(
    endpoint,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: [{ text: sanitizedPrompt }],
          },
        ],
        inferenceConfig: {
          maxTokens,
        },
      }),
      signal,
    },
    { maxRetries },
  );

  await assertSuccessfulResponse(response);

  const body = await response.json();
  return extractBedrockConverseText(body);
};
