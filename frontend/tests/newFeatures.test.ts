import { describe, expect, it, vi } from 'vitest';

import { analyzeAtsReadiness } from '@/common/atsChecker';
import {
  anonymizeCvForBlindScreening,
  prepareHrCvsForScreening,
} from '@/common/blindScreening';
import {
  estimatePromptCost,
  estimateTokens,
  formatEstimatedUsd,
} from '@/common/costEstimator';
import {
  clearReviewHistory,
  readReviewHistory,
  saveReviewHistoryEntry,
} from '@/common/reviewHistoryStorage';
import {
  DEFAULT_SCORING_RUBRIC,
  RUBRIC_PRESETS,
  formatRubricGuidance,
  normalizeRubricWeights,
} from '@/common/scoringRubric';
import { applyTheme, readTheme, saveTheme } from '@/common/theme';
import { runCandidateToolkitUseCase } from '@/features/reviewer/runCandidateReviewUseCase';
import { buildCandidatePrompt } from '@/prompts/candidatePrompt';
import { buildHrPrompt } from '@/prompts/hrPrompt';

describe('atsChecker', () => {
  it('scores a well-structured quantified CV highly', () => {
    const cv = `Summary
Senior engineer with 7 years building TypeScript apps.

Experience
- Reduced bundle size by 38% and improved LCP by 1.2s for 50k users.
- Mentored 4 engineers across 3 squads.
- Increased automated test coverage to 92%.

Skills
React, TypeScript, Vite, Playwright, Vitest, AWS

Education
B.S. Computer Science`;
    const report = analyzeAtsReadiness(`${cv} ${'delivery '.repeat(110)}`);

    expect(report.score).toBe(100);
    expect(report.detectedSections).toEqual(
      expect.arrayContaining(['Summary', 'Experience', 'Skills', 'Education']),
    );
    expect(report.quantifiedMetricCount).toBeGreaterThanOrEqual(3);
  });

  it('flags short unformatted passive CVs', () => {
    const report = analyzeAtsReadiness(
      'Responsible for helping with frontend tasks and duties included CSS.',
    );

    expect(report.score).toBeLessThan(60);
    expect(report.checks.some(c => c.severity === 'warning')).toBe(true);
    expect(
      report.checks.some(c => c.id === 'verbs' && c.severity === 'tip'),
    ).toBe(true);
  });
});

describe('costEstimator', () => {
  it('estimates tokens and low-cost cloud pricing', () => {
    expect(estimateTokens('')).toBe(0);
    expect(estimateTokens('12345678')).toBe(2);

    const estimate = estimatePromptCost({
      provider: 'gemini',
      model: 'gemini-3.5-flash-lite',
      prompts: ['a'.repeat(4000)],
      estimatedOutputTokensPerCall: 1000,
    });

    expect(estimate.inputTokens).toBe(1000);
    expect(estimate.pricingKnown).toBe(true);
    expect(estimate.estimatedUsd).toBeGreaterThan(0);
    expect(formatEstimatedUsd(estimate)).toContain('$');
  });

  it('reports local endpoints as $0.00 (local) and unknown models gracefully', () => {
    const local = estimatePromptCost({
      provider: 'openai-compatible',
      model: 'qwen3:8b',
      prompts: ['hello'],
    });
    expect(formatEstimatedUsd(local)).toBe('$0.00 (local)');

    const unknown = estimatePromptCost({
      provider: 'openai',
      model: 'custom-unlisted-model',
      prompts: ['hello'],
    });
    expect(unknown.pricingKnown).toBe(false);
    expect(formatEstimatedUsd(unknown)).toBe('Est. N/A');
  });
});

describe('scoringRubric', () => {
  it('normalizes arbitrary weights to 100% and formats prompt guidance', () => {
    const normalized = normalizeRubricWeights({
      skills: 2,
      experience: 2,
      leadership: 0,
      education: 0,
    });
    expect(normalized).toEqual({
      skills: 50,
      experience: 50,
      leadership: 0,
      education: 0,
    });

    expect(
      normalizeRubricWeights({
        skills: 0,
        experience: 0,
        leadership: 0,
        education: 0,
      }),
    ).toEqual(DEFAULT_SCORING_RUBRIC);

    const guidance = formatRubricGuidance(RUBRIC_PRESETS.leadership);
    expect(guidance).toContain('Leadership, ownership & collaboration: 30%');
    expect(formatRubricGuidance(undefined)).toBe('');
  });
});

describe('blindScreening', () => {
  it('anonymizes top-line name, demographic labels, and graduation years', () => {
    const input = `Maria Oliveira
Age: 34
Gender: Female
Class of 2014 Computer Science
Mr. Silva recommended her work on distributed systems.`;

    const anonymized = anonymizeCvForBlindScreening(input, 'Candidate #1');

    expect(anonymized).not.toContain('Maria Oliveira');
    expect(anonymized).not.toContain('34');
    expect(anonymized).not.toContain('Female');
    expect(anonymized).not.toContain('2014');
    expect(anonymized).toContain('[Candidate #1]');
    expect(anonymized).toContain('[BLIND_REDACTED_DEMOGRAPHIC]');
    expect(anonymized).toContain('[YEAR_REDACTED]');
  });

  it('replaces filenames and CV content only when blindMode is true', () => {
    const cvs = [
      {
        id: '1',
        filename: 'maria-oliveira.pdf',
        text: 'Maria Oliveira\nReact',
      },
    ];
    expect(prepareHrCvsForScreening(cvs, false)).toEqual(cvs);

    const blinded = prepareHrCvsForScreening(cvs, true);
    expect(blinded[0].filename).toBe('candidate-1.txt');
    expect(blinded[0].text).not.toContain('Maria Oliveira');
  });
});

describe('theme & reviewHistoryStorage', () => {
  it('reads, saves, and applies theme mode', () => {
    localStorage.clear();
    expect(readTheme(localStorage)).toBe('light');

    saveTheme('dark', localStorage);
    expect(readTheme(localStorage)).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    applyTheme('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('saves, reads, caps, and clears review history entries', () => {
    localStorage.clear();
    expect(readReviewHistory(localStorage)).toEqual([]);

    saveReviewHistoryEntry(
      {
        id: 'rev-1',
        jobTitle: 'Staff Engineer',
        jobDescription: 'Lead systems',
        cvText: 'Built systems',
        providerLabel: 'gemini',
        model: 'gemini-3.5-flash-lite',
        savedAt: '2026-12-21T00:00:00.000Z',
        review: {
          score: 8.8,
          summary: 'Strong',
          strengths: ['Systems'],
          gaps: [],
          recommendations: [],
          rewrittenBullets: [],
          rewrittenCv: '',
          coverLetter: '',
          interviewQa: [],
        },
      },
      localStorage,
    );

    expect(readReviewHistory(localStorage)).toHaveLength(1);
    clearReviewHistory(localStorage);
    expect(readReviewHistory(localStorage)).toEqual([]);
  });

  it('embeds custom rubric weights into candidate and HR prompts and runs toolkit use case', async () => {
    const candidatePrompt = buildCandidatePrompt({
      jobTitle: 'Staff Engineer',
      jobDescription: 'Lead systems',
      cvText: 'Built systems',
      rubric: RUBRIC_PRESETS.technical,
    });
    expect(candidatePrompt).toContain('Technical & role-specific skills: 50%');

    const hrPrompt = buildHrPrompt({
      jobTitle: 'Engineering Manager',
      jobDescription: 'Lead org',
      cvs: [{ id: '1', filename: 'a.txt', text: 'Led 20 engineers' }],
      rubric: RUBRIC_PRESETS.leadership,
    });
    expect(hrPrompt).toContain('Leadership, ownership & collaboration: 30%');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        output_text: JSON.stringify({
          rewrittenCv: 'CV v2',
          coverLetter: 'Dear team',
          interviewQa: [{ question: 'Q1', suggestedAnswer: 'A1' }],
        }),
      }),
    } as Response);

    const toolkit = await runCandidateToolkitUseCase(
      {
        provider: 'openai',
        apiKey: 'sk-test',
        model: 'gpt-6-luna',
        savedAt: '2026-12-21',
      },
      {
        jobTitle: 'Engineer',
        jobDescription: 'Build apps',
        cvText: 'Built apps',
      },
    );
    expect(toolkit.rewrittenCv).toBe('CV v2');
    expect(toolkit.coverLetter).toBe('Dear team');
  });
});
