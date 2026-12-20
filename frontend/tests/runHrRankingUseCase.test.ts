import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AiConfig, ProviderError } from '@/common/aiTypes';
import { runHrRankingUseCase } from '@/hr/runHrRankingUseCase';

const rankHrCvsMock = vi.fn();

vi.mock('@/provider', () => {
  return {
    getProviderAdapter: vi.fn(() => ({
      rankHrCvs: rankHrCvsMock,
    })),
  };
});

describe('runHrRankingUseCase', () => {
  const config: AiConfig = {
    provider: 'openai',
    apiKey: 'key',
    model: 'gpt-6-luna',
    savedAt: '2026-12-20',
  };

  beforeEach(() => {
    rankHrCvsMock.mockReset();
  });

  it('calls the provider for each CV and sorts results', async () => {
    rankHrCvsMock
      .mockResolvedValueOnce({
        candidates: [
          {
            id: 'c1',
            score: 8,
            filename: 'f1.txt',
            justification: 'j1',
            strengths: [],
            concerns: [],
            interviewRecommendation: 'maybe',
            interviewQuestions: [],
          },
        ],
      })
      .mockResolvedValueOnce({
        candidates: [
          {
            id: 'c2',
            score: 9,
            filename: 'f2.txt',
            justification: 'j2',
            strengths: [],
            concerns: [],
            interviewRecommendation: 'maybe',
            interviewQuestions: [],
          },
        ],
      });

    const result = await runHrRankingUseCase({
      config,
      jobTitle: 'T',
      jobDescription: 'D',
      cvs: [
        { id: 'c1', filename: 'f1.txt', text: 't1' },
        { id: 'c2', filename: 'f2.txt', text: 't2' },
      ],
    });

    expect(result.ranking.candidates).toHaveLength(2);
    expect(result.ranking.candidates[0].id).toBe('c2');
    expect(result.ranking.candidates[1].id).toBe('c1');
    expect(rankHrCvsMock).toHaveBeenCalledTimes(2);
  });

  it('isolates per-candidate non-auth failures without dropping successful CVs', async () => {
    rankHrCvsMock
      .mockResolvedValueOnce({
        candidates: [
          {
            id: 'c1',
            score: 8.5,
            filename: 'good.txt',
            justification: 'Strong fit',
            strengths: ['React'],
            concerns: [],
            interviewRecommendation: 'yes',
            interviewQuestions: [],
          },
        ],
      })
      .mockRejectedValueOnce(new ProviderError('parse', 'Malformed output'));

    const result = await runHrRankingUseCase({
      config,
      jobTitle: 'T',
      jobDescription: 'D',
      cvs: [
        { id: 'c1', filename: 'good.txt', text: 't1' },
        { id: 'c2', filename: 'bad.txt', text: 't2' },
      ],
      concurrency: 1,
    });

    expect(result.ranking.candidates).toHaveLength(2);
    expect(result.ranking.candidates[0]).toMatchObject({
      id: 'c1',
      score: 8.5,
    });
    expect(result.ranking.candidates[1]).toMatchObject({
      id: 'c2',
      score: 0,
      concerns: ['Evaluation error: Malformed output'],
    });
  });

  it('fails fast on auth errors', async () => {
    rankHrCvsMock.mockRejectedValueOnce(
      new ProviderError('auth', 'Invalid API key'),
    );

    await expect(
      runHrRankingUseCase({
        config,
        jobTitle: 'T',
        jobDescription: 'D',
        cvs: [{ id: 'c1', filename: 'f1.txt', text: 't1' }],
      }),
    ).rejects.toMatchObject({ kind: 'auth' });
  });
});
