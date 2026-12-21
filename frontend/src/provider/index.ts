import { AiProviderAdapter, AiProviderId } from '@/common/aiTypes';
import { bedrockProvider } from '@/provider/bedrockProvider';
import { claudeProvider } from '@/provider/claudeProvider';
import { deepseekProvider } from '@/provider/deepseekProvider';
import { geminiProvider } from '@/provider/geminiProvider';
import { openaiCompatibleProvider } from '@/provider/openaiCompatibleProvider';
import { openaiProvider } from '@/provider/openaiProvider';

export const getProviderAdapter = (
  provider: AiProviderId,
): AiProviderAdapter => {
  switch (provider) {
    case 'openai':
      return openaiProvider;
    case 'gemini':
      return geminiProvider;
    case 'claude':
      return claudeProvider;
    case 'bedrock':
      return bedrockProvider;
    case 'deepseek':
      return deepseekProvider;
    case 'openai-compatible':
      return openaiCompatibleProvider;
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
};
