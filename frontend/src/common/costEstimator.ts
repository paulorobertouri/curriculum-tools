import { AiProviderId } from '@/common/aiTypes';

export type CostEstimate = {
  inputTokens: number;
  estimatedOutputTokens: number;
  estimatedUsd: number;
  isLocalFree: boolean;
  pricingKnown: boolean;
};

type ModelPricePerMillion = {
  input: number;
  output: number;
};

const MODEL_PRICES: Record<string, ModelPricePerMillion> = {
  'gpt-6-luna': { input: 0.1, output: 0.5 },
  'gpt-6.1-terra': { input: 1.0, output: 5.0 },
  'gpt-6.2-sol': { input: 2.0, output: 10.0 },
  'gpt-6.3-astra': { input: 8.0, output: 40.0 },
  'gemini-3.5-flash-lite': { input: 0.3, output: 2.5 },
  'gemini-flash-lite-latest': { input: 0.3, output: 2.5 },
  'gemini-3.8-flash': { input: 0.75, output: 3.75 },
  'gemini-flash-latest': { input: 0.75, output: 3.75 },
  'gemini-4-neon': { input: 3.0, output: 15.0 },
  'gemini-4-carbon': { input: 4.0, output: 20.0 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
  'claude-sonnet-5-6': { input: 2.0, output: 10.0 },
  'claude-opus-5-6': { input: 4.0, output: 20.0 },
  'claude-fable-5-2': { input: 8.0, output: 40.0 },
  'us.amazon.nova-micro-v1:0': { input: 0.035, output: 0.14 },
  'us.amazon.nova-lite-v1:0': { input: 0.06, output: 0.24 },
  'us.amazon.nova-pro-v1:0': { input: 0.8, output: 3.2 },
  'us.anthropic.claude-haiku-5-5': { input: 0.1, output: 0.5 },
  'global.anthropic.claude-haiku-5-5': { input: 0.1, output: 0.5 },
  'us.anthropic.claude-sonnet-5-6': { input: 2.0, output: 10.0 },
  'us.meta.llama3-3-70b-instruct-v1:0': { input: 0.72, output: 0.72 },
  'deepseek-flash': { input: 0.3, output: 1.2 },
  'deepseek-v4-pro': { input: 1.32, output: 3.96 },
};

export const estimateTokens = (text: string): number => {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
};

export const estimatePromptCost = ({
  provider,
  model,
  prompts,
  estimatedOutputTokensPerCall = 900,
}: {
  provider: AiProviderId;
  model: string;
  prompts: string[];
  estimatedOutputTokensPerCall?: number;
}): CostEstimate => {
  const inputTokens = prompts.reduce(
    (sum, prompt) => sum + estimateTokens(prompt),
    0,
  );
  const estimatedOutputTokens = prompts.length * estimatedOutputTokensPerCall;

  if (provider === 'openai-compatible') {
    return {
      inputTokens,
      estimatedOutputTokens,
      estimatedUsd: 0,
      isLocalFree: true,
      pricingKnown: true,
    };
  }

  const normalizedModel = model.trim().toLowerCase();
  const price =
    MODEL_PRICES[normalizedModel] ??
    Object.entries(MODEL_PRICES).find(([key]) =>
      normalizedModel.includes(key),
    )?.[1];

  if (!price) {
    return {
      inputTokens,
      estimatedOutputTokens,
      estimatedUsd: 0,
      isLocalFree: false,
      pricingKnown: false,
    };
  }

  const estimatedUsd =
    (inputTokens / 1_000_000) * price.input +
    (estimatedOutputTokens / 1_000_000) * price.output;

  return {
    inputTokens,
    estimatedOutputTokens,
    estimatedUsd,
    isLocalFree: false,
    pricingKnown: true,
  };
};

export const formatEstimatedUsd = (estimate: CostEstimate): string => {
  if (estimate.isLocalFree) {
    return '$0.00 (local)';
  }
  if (!estimate.pricingKnown) {
    return 'Est. N/A';
  }
  if (estimate.estimatedUsd < 0.0001) {
    return '<$0.0001';
  }
  if (estimate.estimatedUsd < 0.01) {
    return `~$${estimate.estimatedUsd.toFixed(4)}`;
  }
  return `~$${estimate.estimatedUsd.toFixed(3)}`;
};
