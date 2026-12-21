export const PROMPT_VERSIONS = {
  candidateReview: 'candidate-review-v4',
  candidateToolkit: 'candidate-toolkit-v2',
  hr: 'hr-v4',
} as const;

export type PromptVersionKey = keyof typeof PROMPT_VERSIONS;
