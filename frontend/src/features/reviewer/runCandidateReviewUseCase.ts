import {
  AiConfig,
  CandidateCareerToolkit,
  CandidateReview,
  CandidateReviewInput,
} from '@/common/aiTypes';
import { getProviderAdapter } from '@/provider';
import { callProviderReview } from '@/provider/providerFallback';

type CandidateReviewUseCaseResult = {
  review: CandidateReview;
};

export const runCandidateReviewUseCase = async (
  config: AiConfig,
  input: CandidateReviewInput,
  signal?: AbortSignal,
): Promise<CandidateReviewUseCaseResult> => {
  const data = await callProviderReview(config, input, signal);

  return {
    review: data,
  };
};

export const runCandidateToolkitUseCase = async (
  config: AiConfig,
  input: CandidateReviewInput,
  signal?: AbortSignal,
): Promise<CandidateCareerToolkit> => {
  const adapter = getProviderAdapter(config.provider);
  if (adapter.generateCandidateToolkit) {
    return adapter.generateCandidateToolkit(config, input, signal);
  }
  const full = await adapter.reviewCandidateCv(
    config,
    { ...input, includeToolkit: true },
    signal,
  );
  return {
    rewrittenCv: full.rewrittenCv,
    coverLetter: full.coverLetter,
    interviewQa: full.interviewQa,
  };
};
