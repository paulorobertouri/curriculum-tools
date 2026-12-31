import {
  AiConfig,
  HrCvInput,
  HrRankingResult,
  ProviderError,
} from '@/common/aiTypes';
import { prepareHrCvsForScreening } from '@/common/blindScreening';
import { ScoringRubricWeights } from '@/common/scoringRubric';
import { callProviderRanking } from '@/provider/providerFallback';
import { isAbortError } from '@/provider/providerUtils';

const DEFAULT_RANKING_CONCURRENCY = 3;

const sortCandidates = (
  result: HrRankingResult,
): HrRankingResult['candidates'] =>
  [...result.candidates].sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    const byFilename = left.filename.localeCompare(right.filename);
    if (byFilename !== 0) {
      return byFilename;
    }

    return left.id.localeCompare(right.id);
  });

export const runHrRankingUseCase = async ({
  config,
  jobTitle,
  jobDescription,
  cvs,
  outputLocale,
  rubric,
  blindMode = false,
  onProgress,
  signal,
  concurrency = DEFAULT_RANKING_CONCURRENCY,
}: {
  config: AiConfig;
  jobTitle: string;
  jobDescription: string;
  cvs: HrCvInput[];
  outputLocale?: 'en-US' | 'pt-BR' | 'es-ES' | 'fr-FR';
  rubric?: ScoringRubricWeights;
  blindMode?: boolean;
  onProgress?(index: number, total: number): void;
  signal?: AbortSignal;
  concurrency?: number;
}): Promise<{
  ranking: HrRankingResult;
}> => {
  const preparedCvs = prepareHrCvsForScreening(cvs, blindMode);
  const rankedCandidates: HrRankingResult['candidates'] = new Array(
    preparedCvs.length,
  );
  const workerCount = Math.max(1, Math.min(concurrency, preparedCvs.length));
  let nextIndex = 0;
  let startedCount = 0;
  let fatalError: unknown = null;

  const evaluateSingle = async (index: number) => {
    const cv = preparedCvs[index];
    startedCount += 1;
    onProgress?.(startedCount, preparedCvs.length);

    try {
      const partial = await callProviderRanking(
        config,
        {
          jobTitle,
          jobDescription,
          cvs: [cv],
          outputLocale,
          rubric,
        },
        signal,
      );

      const partialCandidate =
        partial.candidates.find(candidate => candidate.id === cv.id) ??
        partial.candidates[0];

      if (partialCandidate) {
        rankedCandidates[index] = partialCandidate;
        return;
      }

      rankedCandidates[index] = {
        id: cv.id,
        filename: cv.filename,
        score: 0,
        justification:
          'No candidate entry was returned for this file. Review manually.',
        strengths: [],
        concerns: ['No ranking response was returned for this candidate.'],
        interviewRecommendation: 'maybe',
        interviewQuestions: [],
      };
    } catch (error) {
      if (
        isAbortError(error) ||
        (error instanceof ProviderError && error.kind === 'auth')
      ) {
        fatalError = error;
        throw error;
      }

      const reason =
        error instanceof Error ? error.message : 'Unknown provider error.';
      rankedCandidates[index] = {
        id: cv.id,
        filename: cv.filename,
        score: 0,
        justification: `Could not evaluate this candidate (${reason}). Review manually.`,
        strengths: [],
        concerns: [`Evaluation error: ${reason}`],
        interviewRecommendation: 'maybe',
        interviewQuestions: [],
      };
    }
  };

  const workers = Array.from({ length: workerCount }, async () => {
    while (!fatalError) {
      if (signal?.aborted) {
        throw new DOMException('The operation was aborted.', 'AbortError');
      }

      const currentIndex = nextIndex;
      if (currentIndex >= cvs.length) {
        return;
      }
      nextIndex += 1;
      await evaluateSingle(currentIndex);
    }
  });

  await Promise.all(workers);

  return {
    ranking: {
      candidates: sortCandidates({
        candidates: rankedCandidates.filter(Boolean),
      }),
    },
  };
};
