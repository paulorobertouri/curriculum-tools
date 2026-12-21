import type { ScoringRubricWeights } from '@/common/scoringRubric';

export type AiProviderId =
  | 'openai'
  | 'gemini'
  | 'claude'
  | 'bedrock'
  | 'deepseek'
  | 'openai-compatible';

export type AiStorageMode = 'memory' | 'session' | 'local';

export type AiConfig = {
  provider: AiProviderId;
  apiKey: string;
  model: string;
  savedAt: string;
  redactSensitiveData?: boolean;
  storageMode?: AiStorageMode;
  baseUrl?: string;
  region?: string;
};

export type TestResult = {
  ok: boolean;
  message: string;
};

export type CandidateReviewInput = {
  jobTitle: string;
  jobDescription: string;
  cvText: string;
  outputLocale?: 'en-US' | 'pt-BR' | 'es-ES';
  includeToolkit?: boolean;
  rubric?: ScoringRubricWeights;
};

export type CandidateInterviewQuestion = {
  question: string;
  suggestedAnswer: string;
};

export type CandidateCareerToolkit = {
  rewrittenCv: string;
  coverLetter: string;
  interviewQa: CandidateInterviewQuestion[];
};

export type CandidateReview = {
  score: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  recommendations: string[];
  rewrittenBullets: string[];
  rewrittenCv: string;
  coverLetter: string;
  interviewQa: CandidateInterviewQuestion[];
};

export type HrCvInput = {
  id: string;
  filename: string;
  text: string;
};

export type HrRankingInput = {
  jobTitle: string;
  jobDescription: string;
  cvs: HrCvInput[];
  outputLocale?: 'en-US' | 'pt-BR' | 'es-ES';
  rubric?: ScoringRubricWeights;
};

export type InterviewRecommendation = 'strong_yes' | 'yes' | 'maybe' | 'no';

export type RankedCandidate = {
  id: string;
  filename: string;
  detectedName?: string;
  score: number;
  justification: string;
  strengths: string[];
  concerns: string[];
  interviewRecommendation: InterviewRecommendation;
  interviewQuestions: string[];
};

export type HrRankingResult = {
  candidates: RankedCandidate[];
};

export type ProviderErrorKind =
  | 'auth'
  | 'quota'
  | 'network'
  | 'provider'
  | 'parse'
  | 'validation';

export class ProviderError extends Error {
  constructor(
    public readonly kind: ProviderErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

export type AiProviderAdapter = {
  testConnection(config: AiConfig, signal?: AbortSignal): Promise<TestResult>;
  listModels?(config: AiConfig, signal?: AbortSignal): Promise<string[]>;
  reviewCandidateCv(
    config: AiConfig,
    input: CandidateReviewInput,
    signal?: AbortSignal,
  ): Promise<CandidateReview>;
  generateCandidateToolkit?(
    config: AiConfig,
    input: CandidateReviewInput,
    signal?: AbortSignal,
  ): Promise<CandidateCareerToolkit>;
  rankHrCvs(
    config: AiConfig,
    input: HrRankingInput,
    signal?: AbortSignal,
  ): Promise<HrRankingResult>;
};

export const PROVIDER_LABELS: Record<AiProviderId, string> = {
  openai: 'OpenAI (GPT)',
  gemini: 'Google Gemini',
  claude: 'Anthropic Claude',
  bedrock: 'Amazon Bedrock',
  deepseek: 'DeepSeek',
  'openai-compatible': 'OpenAI-Compatible / Local',
};

export const DEFAULT_MODELS: Record<AiProviderId, string> = {
  openai: 'gpt-6-luna',
  gemini: 'gemini-3.5-flash-lite',
  claude: 'claude-haiku-5-5',
  bedrock: 'us.amazon.nova-micro-v1:0',
  deepseek: 'deepseek-flash',
  'openai-compatible': 'qwen3:8b',
};

export const SUGGESTED_MODELS: Record<AiProviderId, string[]> = {
  openai: [
    'gpt-6-luna',
    'gpt-6.2-sol',
    'gpt-6.3-astra',
    'gpt-6.1-terra',
    'gpt-5.4-mini',
    'gpt-5.4',
  ],
  gemini: [
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.7-flash',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-3.1-pro-preview',
    'gemini-2.5-flash',
    'gemini-2.5-pro',
  ],
  claude: [
    'claude-haiku-5-5',
    'claude-sonnet-5-5',
    'claude-opus-5-5',
    'claude-fable-5-2',
    'claude-sonnet-4-6',
  ],
  bedrock: [
    'us.amazon.nova-micro-v1:0',
    'us.amazon.nova-lite-v1:0',
    'us.anthropic.claude-haiku-5-5',
    'global.anthropic.claude-haiku-5-5',
    'us.anthropic.claude-sonnet-5-5',
    'us.amazon.nova-pro-v1:0',
    'us.meta.llama3-3-70b-instruct-v1:0',
  ],
  deepseek: ['deepseek-flash', 'deepseek-v4-pro'],
  'openai-compatible': [
    'qwen3:8b',
    'llama3.3',
    'mistral-large-latest',
    'deepseek-flash',
  ],
};

export const DEFAULT_BASE_URLS: Partial<Record<AiProviderId, string>> = {
  'openai-compatible': 'http://localhost:11434/v1',
};

export const DEFAULT_BEDROCK_REGION = 'us-east-1';

export const BEDROCK_REGIONS = [
  'us-east-1',
  'us-west-2',
  'eu-west-1',
  'eu-central-1',
  'ap-southeast-1',
  'ap-northeast-1',
  'sa-east-1',
] as const;

export const PROVIDER_RISK_I18N_KEY: Partial<Record<AiProviderId, string>> = {
  claude: 'provider.setup.risk.claude',
  bedrock: 'provider.setup.risk.bedrock',
  'openai-compatible': 'provider.setup.risk.openaiCompatible',
};

export const DISABLED_PROVIDER_IDS: AiProviderId[] = [];

export const providerIsEnabled = (provider: AiProviderId): boolean =>
  !DISABLED_PROVIDER_IDS.includes(provider);

export const ENABLED_PROVIDER_IDS: AiProviderId[] = (
  Object.keys(PROVIDER_LABELS) as AiProviderId[]
).filter(providerIsEnabled);

export const PROVIDERS_WITH_OPTIONAL_API_KEY: AiProviderId[] = [
  'openai-compatible',
];

export const providerRequiresApiKey = (provider: AiProviderId): boolean =>
  !PROVIDERS_WITH_OPTIONAL_API_KEY.includes(provider);

export const providerUsesBaseUrl = (provider: AiProviderId): boolean =>
  provider === 'openai-compatible' || provider === 'bedrock';

export const providerUsesRegion = (provider: AiProviderId): boolean =>
  provider === 'bedrock';

export const AI_CONFIG_STORAGE_KEY = 'curriculum-tools.aiConfig.v1';
