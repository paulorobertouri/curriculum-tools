import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AiConfig } from '@/common/aiTypes';
import { getProviderAdapter } from '@/provider';
import { bedrockProvider } from '@/provider/bedrockProvider';
import { claudeProvider } from '@/provider/claudeProvider';
import { deepseekProvider } from '@/provider/deepseekProvider';
import { geminiProvider } from '@/provider/geminiProvider';
import { openaiCompatibleProvider } from '@/provider/openaiCompatibleProvider';
import { openaiProvider } from '@/provider/openaiProvider';
import { fetchWithRetry } from '@/provider/providerUtils';

const config: AiConfig = {
  provider: 'openai',
  apiKey: 'test-key',
  model: 'gpt-6-luna',
  savedAt: '2026-12-20T00:00:00.000Z',
};

describe('provider adapters', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves all supported providers from registry', () => {
    expect(getProviderAdapter('openai')).toBe(openaiProvider);
    expect(getProviderAdapter('gemini')).toBe(geminiProvider);
    expect(getProviderAdapter('claude')).toBe(claudeProvider);
    expect(getProviderAdapter('bedrock')).toBe(bedrockProvider);
    expect(getProviderAdapter('deepseek')).toBe(deepseekProvider);
    expect(getProviderAdapter('openai-compatible')).toBe(
      openaiCompatibleProvider,
    );
  });

  it('normalizes auth errors for OpenAI test connection', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Unauthorized' } }),
    } as Response);

    await expect(openaiProvider.testConnection(config)).rejects.toMatchObject({
      kind: 'auth',
      message: 'The API key was rejected by the provider.',
    });
  });

  it('normalizes quota errors for Gemini test connection', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: { message: 'Rate limited' } }),
    } as Response);

    await expect(
      geminiProvider.testConnection({ ...config, provider: 'gemini' }),
    ).rejects.toMatchObject({
      kind: 'quota',
      message: 'The provider reported quota, billing, or rate limit trouble.',
    });
  });

  it('normalizes network failures for DeepSeek test connection', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));

    await expect(
      deepseekProvider.testConnection({ ...config, provider: 'deepseek' }),
    ).rejects.toMatchObject({
      kind: 'network',
      message: 'Network down',
    });
  });

  it('calls OpenAI Responses API for connection tests', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ output_text: 'hello' }),
    } as Response);

    await expect(openaiProvider.testConnection(config)).resolves.toEqual({
      ok: true,
      message: 'OpenAI responded successfully.',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.openai.com/v1/responses',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('lists OpenAI models while filtering out non-text models', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { id: 'gpt-6.1-terra' },
          { id: 'gpt-6-luna' },
          { id: 'whisper-1' },
          { id: 'dall-e-3' },
          { id: 'text-embedding-3-large' },
          { id: 'gpt-realtime-2.1' },
        ],
      }),
    } as Response);

    await expect(openaiProvider.listModels?.(config)).resolves.toEqual([
      'gpt-6-luna',
      'gpt-6.1-terra',
    ]);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.openai.com/v1/models',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('sends structured-output schemas in parallel for OpenAI candidate review', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          output_text: JSON.stringify({
            score: 8.4,
            summary: 'Strong fit for the role.',
            strengths: ['React delivery'],
            gaps: ['Leadership examples'],
            recommendations: ['Quantify impact'],
            rewrittenBullets: [
              'Improved page performance by 30% in React app.',
            ],
          }),
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          output_text: JSON.stringify({
            rewrittenCv: 'Updated CV',
            coverLetter: 'Tailored cover letter',
            interviewQa: [
              {
                question: 'How do you measure impact?',
                suggestedAnswer:
                  'I use delivery and outcome metrics aligned to business goals.',
              },
            ],
          }),
        }),
      } as Response);

    const review = await openaiProvider.reviewCandidateCv(
      { ...config },
      {
        jobTitle: 'Frontend Engineer',
        jobDescription: 'Build React apps.',
        cvText: 'Built React apps.',
      },
    );

    expect(review.score).toBe(8.4);
    expect(review.coverLetter).toBe('Tailored cover letter');
    const body = JSON.parse(
      String((fetchMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(body.text.format.type).toBe('json_schema');
    expect(body.text.format.schema.required).toContain('rewrittenBullets');
  });

  it('supports review-only mode (includeToolkit: false) and on-demand toolkit generation', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          output_text: JSON.stringify({
            score: 8.1,
            summary: 'Solid match.',
            strengths: ['TypeScript'],
            gaps: ['GraphQL'],
            recommendations: ['Highlight API design'],
            rewrittenBullets: ['Built TS apps.'],
          }),
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          output_text: JSON.stringify({
            rewrittenCv: 'Rewritten CV',
            coverLetter: 'Cover letter',
            interviewQa: [
              { question: 'Why TS?', suggestedAnswer: 'Type safety.' },
            ],
          }),
        }),
      } as Response);

    const reviewOnly = await openaiProvider.reviewCandidateCv(
      { ...config },
      {
        jobTitle: 'Frontend Engineer',
        jobDescription: 'Build TS apps.',
        cvText: 'Built TS apps.',
        includeToolkit: false,
      },
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(reviewOnly.score).toBe(8.1);
    expect(reviewOnly.rewrittenCv).toBe('');

    const toolkit = await openaiProvider.generateCandidateToolkit?.(
      { ...config },
      {
        jobTitle: 'Frontend Engineer',
        jobDescription: 'Build TS apps.',
        cvText: 'Built TS apps.',
      },
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(toolkit?.rewrittenCv).toBe('Rewritten CV');
    expect(toolkit?.interviewQa).toHaveLength(1);
  });

  it('sends a valid structured-output schema for OpenAI HR ranking', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        output_text: JSON.stringify({
          candidates: [
            {
              id: 'candidate-1',
              filename: 'alice.txt',
              detectedName: 'Alice',
              score: 9.2,
              justification: 'Strong leadership and delivery evidence.',
              strengths: ['Team leadership'],
              concerns: ['Limited domain depth'],
              interviewRecommendation: 'strong_yes',
              interviewQuestions: ['Describe your approach to mentoring.'],
            },
          ],
        }),
      }),
    } as Response);

    await openaiProvider.rankHrCvs(
      { ...config },
      {
        jobTitle: 'Engineering Manager',
        jobDescription: 'Lead engineering teams and execute roadmap.',
        cvs: [
          { id: 'candidate-1', filename: 'alice.txt', text: 'Alice CV text' },
        ],
      },
    );

    const body = JSON.parse(
      String((fetchMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(
      body.text.format.schema.properties.candidates.items.required,
    ).toContain('interviewRecommendation');
  });

  it('calls Gemini generateContent and sends JSON schema on workflows', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    candidates: [
                      {
                        id: 'c1',
                        filename: 'a.txt',
                        score: 8.5,
                        justification: 'Good match',
                        strengths: ['TypeScript'],
                        concerns: [],
                        interviewRecommendation: 'yes',
                        interviewQuestions: ['Q1'],
                      },
                    ],
                  }),
                },
              ],
            },
          },
        ],
      }),
    } as Response);

    await geminiProvider.rankHrCvs(
      { ...config, provider: 'gemini', model: 'gemini-3.8-flash' },
      {
        jobTitle: 'Engineer',
        jobDescription: 'TypeScript',
        cvs: [{ id: 'c1', filename: 'a.txt', text: 'TypeScript CV' }],
      },
    );

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
    );
    const body = JSON.parse(String((init as RequestInit).body));
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(body.generationConfig.responseSchema).toBeDefined();
    expect(
      body.generationConfig.responseSchema.additionalProperties,
    ).toBeUndefined();
  });

  it('lists Gemini models using x-goog-api-key header instead of query string', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        models: [
          {
            name: 'models/gemini-3.8-flash',
            supportedGenerationMethods: ['generateContent'],
          },
          {
            name: 'models/gemini-3-pro-image',
            supportedGenerationMethods: ['generateContent'],
          },
          {
            name: 'models/gemini-3.8-flash-tts',
            supportedGenerationMethods: ['generateContent'],
          },
          {
            name: 'models/text-embedding-004',
            supportedGenerationMethods: ['embedContent'],
          },
        ],
      }),
    } as Response);

    await expect(
      geminiProvider.listModels?.({ ...config, provider: 'gemini' }),
    ).resolves.toEqual(['gemini-3.8-flash']);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://generativelanguage.googleapis.com/v1beta/models',
      expect.objectContaining({
        method: 'GET',
        headers: { 'x-goog-api-key': 'test-key' },
      }),
    );
  });

  it('calls DeepSeek chat completions with json_object mode on workflows', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{"candidates":[]}' } }],
      }),
    } as Response);

    await deepseekProvider.rankHrCvs(
      { ...config, provider: 'deepseek', model: 'deepseek-flash' },
      {
        jobTitle: 'Engineer',
        jobDescription: 'Desc',
        cvs: [{ id: '1', filename: 'a.txt', text: 'CV' }],
      },
    );

    const body = JSON.parse(
      String((fetchMock.mock.calls[0]?.[1] as RequestInit).body),
    );
    expect(body.response_format).toEqual({ type: 'json_object' });
  });

  it('lists DeepSeek models', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ id: 'deepseek-flash' }] }),
    } as Response);

    await expect(
      deepseekProvider.listModels?.({ ...config, provider: 'deepseek' }),
    ).resolves.toEqual(['deepseek-flash']);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.deepseek.com/models',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('calls Anthropic Claude Messages API with browser access header', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        content: [{ type: 'text', text: 'hello' }],
      }),
    } as Response);

    await expect(
      claudeProvider.testConnection({
        ...config,
        provider: 'claude',
        model: 'claude-sonnet-5-6',
      }),
    ).resolves.toEqual({
      ok: true,
      message: 'Claude responded successfully.',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.anthropic.com/v1/messages',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'x-api-key': 'test-key',
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        }),
      }),
    );
  });

  it('lists Claude models', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{ id: 'claude-sonnet-5-6' }, { id: 'claude-haiku-5-5' }],
      }),
    } as Response);

    await expect(
      claudeProvider.listModels?.({ ...config, provider: 'claude' }),
    ).resolves.toEqual(['claude-haiku-5-5', 'claude-sonnet-5-6']);
  });

  it('calls Amazon Bedrock Converse API with region and optional proxy baseUrl', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        output: { message: { content: [{ text: 'hello' }] } },
      }),
    } as Response);

    await expect(
      bedrockProvider.testConnection({
        ...config,
        provider: 'bedrock',
        model: 'us.anthropic.claude-sonnet-5-6',
        region: 'us-west-2',
      }),
    ).resolves.toEqual({
      ok: true,
      message: 'Amazon Bedrock responded successfully.',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://bedrock-runtime.us-west-2.amazonaws.com/model/us.anthropic.claude-sonnet-5-6/converse',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-key',
        }),
      }),
    );

    const models = await bedrockProvider.listModels?.({
      ...config,
      provider: 'bedrock',
    });
    expect(models).toContain('us.amazon.nova-micro-v1:0');
    expect(models).toContain('us.anthropic.claude-haiku-5-5');
  });

  it('calls OpenAI-compatible local endpoints with optional API key', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'hello' } }],
      }),
    } as Response);

    await expect(
      openaiCompatibleProvider.testConnection({
        ...config,
        provider: 'openai-compatible',
        apiKey: '',
        model: 'llama3.3',
        baseUrl: 'http://localhost:11434/v1/',
      }),
    ).resolves.toEqual({
      ok: true,
      message: 'OpenAI-compatible endpoint responded successfully.',
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:11434/v1/chat/completions');
    expect((init as RequestInit).headers).not.toHaveProperty('Authorization');
  });

  it('retries transient 503 responses with fetchWithRetry', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 503 } as Response)
      .mockResolvedValueOnce({ ok: true, status: 200 } as Response);

    const res = await fetchWithRetry(
      'https://example.com',
      { method: 'POST' },
      { maxRetries: 1, baseDelayMs: 1 },
    );

    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
