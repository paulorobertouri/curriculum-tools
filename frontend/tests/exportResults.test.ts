import { describe, expect, it } from 'vitest';

import { CandidateReview, HrRankingResult } from '@/common/aiTypes';
import {
  escapeCsv,
  toCandidateReviewMarkdown,
  toCandidateReviewText,
  toHrRankingCsv,
} from '@/common/exportResults';
import { buildHrMetricsSummary } from '@/common/hrMetricsSummary';

describe('exportResults', () => {
  const sampleReview: CandidateReview = {
    score: 8.6,
    summary: 'Strong fit for role.',
    strengths: ['React delivery'],
    gaps: ['Limited leadership examples'],
    recommendations: ['Quantify outcomes'],
    rewrittenBullets: ['Reduced page load by 20%'],
    rewrittenCv: 'Updated CV text',
    coverLetter: 'Tailored cover letter text',
    interviewQa: [
      {
        question: 'How do you measure impact?',
        suggestedAnswer: 'I define baseline metrics and track improvements.',
      },
    ],
  };

  it('builds candidate review export text with new sections', () => {
    const text = toCandidateReviewText(sampleReview);

    expect(text).toContain('Score: 8.6/10');
    expect(text).toContain('Rewritten CV:');
    expect(text).toContain('Cover letter:');
    expect(text).toContain('Interview questions and suggested answers:');
    expect(text).toContain('Suggested answer: I define baseline metrics');
  });

  it('builds candidate review export markdown', () => {
    const md = toCandidateReviewMarkdown(sampleReview);

    expect(md).toContain('# Candidate CV Review');
    expect(md).toContain('**Score:** 8.6 / 10');
    expect(md).toContain('## Strengths');
    expect(md).toContain('### 1. How do you measure impact?');
  });

  it('neutralizes CSV formula injection while keeping numeric values intact', () => {
    expect(escapeCsv('=HYPERLINK("http://evil.example")')).toBe(
      '"\'=HYPERLINK(""http://evil.example"")"',
    );
    expect(escapeCsv('+1+1')).toBe("'+1+1");
    expect(escapeCsv('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(escapeCsv('-cmd')).toBe("'-cmd");
    expect(escapeCsv('-1.5')).toBe('-1.5');
    expect(escapeCsv(9.1)).toBe('9.1');
  });

  it('builds HR ranking csv with metrics and interview questions', () => {
    const result: HrRankingResult = {
      candidates: [
        {
          id: 'candidate-1',
          filename: '=malicious.txt',
          detectedName: 'Alice',
          score: 9.1,
          justification: 'Strong evidence.',
          strengths: ['System design'],
          concerns: ['Domain depth'],
          interviewRecommendation: 'strong_yes',
          interviewQuestions: ['How do you mentor engineers?'],
        },
      ],
    };

    const summary = buildHrMetricsSummary(result);
    const csv = toHrRankingCsv(result, summary);

    expect(csv).toContain('rank,id,filename,detectedName,score,recommendation');
    expect(csv).toContain("'=malicious.txt");
    expect(csv).toContain('How do you mentor engineers?');
    expect(csv).toContain('section,key,value');
    expect(csv).toContain('metric,medianScore,9.1');
  });
});
