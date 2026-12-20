import { AiConfig, AiProviderAdapter, TestResult } from '@/common/aiTypes';
import {
  JsonSchema,
  schemaByContext,
  toGeminiSchema,
} from '@/provider/providerSchemas';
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
import { extractGeminiText } from '@/provider/responseParsing';

const GEMINI_MODELS_URL =
  'https://generativelanguage.googleapis.com/v1beta/models';

const NON_TEXT_GEMINI_PATTERNS = [
  '-image',
  '-tts',
  '-transcribe',
  'computer-use',
  'robotics',
  'nano-banana',
];

export const isSupportedGeminiTextModel = (modelId: string): boolean => {
  const lower = modelId.toLowerCase();
  return !NON_TEXT_GEMINI_PATTERNS.some(pattern => lower.includes(pattern));
};

export const geminiProvider: AiProviderAdapter = {
  async testConnection(config, signal): Promise<TestResult> {
    try {
      const text = await generateContent(config, TEST_PROMPT, null, signal, 1);
      ensureHello(text);
      return { ok: true, message: 'Gemini responded successfully.' };
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  async listModels(config, signal): Promise<string[]> {
    try {
      const response = await fetch(GEMINI_MODELS_URL, {
        method: 'GET',
        headers: {
          'x-goog-api-key': config.apiKey,
        },
        signal,
      });

      await assertSuccessfulResponse(response);

      const body = (await response.json()) as {
        models?: Array<{
          name?: string;
          supportedGenerationMethods?: string[];
        }>;
      };

      return (body.models ?? [])
        .filter(model =>
          (model.supportedGenerationMethods ?? []).includes('generateContent'),
        )
        .map(model => (model.name ?? '').replace(/^models\//, '').trim())
        .filter(id => Boolean(id) && isSupportedGeminiTextModel(id))
        .sort((a, b) => a.localeCompare(b));
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw toProviderError(error);
    }
  },

  ...createStandardWorkflows((config, prompt, context, signal) =>
    generateContent(config, prompt, schemaByContext[context], signal, 2),
  ),
};

const generateContent = async (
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
    `${GEMINI_MODELS_URL}/${encodeURIComponent(config.model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: sanitizedPrompt }] }],
        ...(schema
          ? {
              generationConfig: {
                responseMimeType: 'application/json',
                responseSchema: toGeminiSchema(schema),
              },
            }
          : {}),
      }),
      signal,
    },
    { maxRetries, retryOn429: schema !== null },
  );

  await assertSuccessfulResponse(response);

  const body = await response.json();
  return extractGeminiText(body);
};
