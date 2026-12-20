import { AiConfig, AiProviderAdapter, TestResult } from '@/common/aiTypes';
import { JsonSchema, schemaByContext } from '@/provider/providerSchemas';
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
import { extractOpenAiResponseText } from '@/provider/responseParsing';

const OPENAI_RESPONSES_URL = 'https://api.openai.com/v1/responses';
const OPENAI_MODELS_URL = 'https://api.openai.com/v1/models';

const NON_TEXT_MODEL_PATTERNS = [
  'whisper',
  'tts-',
  'dall-e',
  'gpt-image',
  'text-embedding',
  'embedding',
  'moderation',
  'babbage',
  'davinci',
  'realtime',
  'gpt-live',
  'audio',
  'transcribe',
  'sora',
];

export const isSupportedOpenAiTextModel = (modelId: string): boolean => {
  const lower = modelId.toLowerCase();
  return !NON_TEXT_MODEL_PATTERNS.some(pattern => lower.includes(pattern));
};

export const openaiProvider: AiProviderAdapter = {
  async testConnection(config, signal): Promise<TestResult> {
    try {
      const text = await createResponse(config, TEST_PROMPT, null, signal, 0);
      ensureHello(text);
      return { ok: true, message: 'OpenAI responded successfully.' };
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  async listModels(config, signal): Promise<string[]> {
    try {
      const response = await fetch(OPENAI_MODELS_URL, {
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
        .filter(id => Boolean(id) && isSupportedOpenAiTextModel(id))
        .sort((a, b) => a.localeCompare(b));
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  ...createStandardWorkflows((config, prompt, context, signal) =>
    createResponse(config, prompt, schemaByContext[context], signal, 2),
  ),
};

const createResponse = async (
  config: AiConfig,
  prompt: string,
  schema: JsonSchema | null,
  signal?: AbortSignal,
  maxRetries = 0,
) => {
  const sanitizedPrompt = sanitizePromptForProvider(
    prompt,
    isPromptRedactionEnabled(config),
  );

  const response = await fetchWithRetry(
    OPENAI_RESPONSES_URL,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: config.model,
        input: sanitizedPrompt,
        ...(schema
          ? {
              text: {
                format: {
                  type: 'json_schema',
                  name: 'curriculum_tools_result',
                  schema,
                },
              },
            }
          : {}),
      }),
      signal,
    },
    { maxRetries },
  );

  await assertSuccessfulResponse(response);

  const body = await response.json();
  return extractOpenAiResponseText(body);
};
