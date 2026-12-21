import { AiConfig, AiProviderAdapter } from '@/common/aiTypes';
import {
  normalizeCandidateCareerToolkit,
  normalizeCandidateReview,
  normalizeHrRanking,
} from '@/common/validation';
import { buildCandidatePrompt } from '@/prompts/candidatePrompt';
import { buildCandidateToolkitPrompt } from '@/prompts/candidateToolkitPrompt';
import { buildHrPrompt } from '@/prompts/hrPrompt';
import { parseJsonResult } from '@/provider/responseParsing';

export type ProviderPromptContext =
  | 'candidateReview'
  | 'candidateToolkit'
  | 'hrRanking';

type ExecutePrompt = (
  config: AiConfig,
  prompt: string,
  context: ProviderPromptContext,
  signal?: AbortSignal,
) => Promise<string>;

export const createStandardWorkflows = (
  executePrompt: ExecutePrompt,
): Pick<
  AiProviderAdapter,
  'reviewCandidateCv' | 'generateCandidateToolkit' | 'rankHrCvs'
> => ({
  async reviewCandidateCv(config, input, signal) {
    if (input.includeToolkit === false) {
      const reviewText = await executePrompt(
        config,
        buildCandidatePrompt(input),
        'candidateReview',
        signal,
      );
      return parseJsonResult(reviewText, normalizeCandidateReview);
    }

    const [reviewText, toolkitText] = await Promise.all([
      executePrompt(
        config,
        buildCandidatePrompt(input),
        'candidateReview',
        signal,
      ),
      executePrompt(
        config,
        buildCandidateToolkitPrompt(input),
        'candidateToolkit',
        signal,
      ),
    ]);

    const review = parseJsonResult(reviewText, normalizeCandidateReview);
    const toolkit = parseJsonResult(
      toolkitText,
      normalizeCandidateCareerToolkit,
    );

    return {
      ...review,
      ...toolkit,
    };
  },

  async generateCandidateToolkit(config, input, signal) {
    const toolkitText = await executePrompt(
      config,
      buildCandidateToolkitPrompt(input),
      'candidateToolkit',
      signal,
    );
    return parseJsonResult(toolkitText, normalizeCandidateCareerToolkit);
  },

  async rankHrCvs(config, input, signal) {
    const rankingText = await executePrompt(
      config,
      buildHrPrompt(input),
      'hrRanking',
      signal,
    );
    return parseJsonResult(rankingText, normalizeHrRanking);
  },
});
