import { ProviderPromptContext } from '@/provider/providerWorkflows';

export type JsonSchema = Record<string, unknown>;

const stringArraySchema = {
  type: 'array',
  items: { type: 'string' },
} as const;

export const candidateReviewSchema: JsonSchema = {
  type: 'object',
  properties: {
    score: { type: 'number' },
    summary: { type: 'string' },
    strengths: stringArraySchema,
    gaps: stringArraySchema,
    recommendations: stringArraySchema,
    rewrittenBullets: stringArraySchema,
  },
  required: [
    'score',
    'summary',
    'strengths',
    'gaps',
    'recommendations',
    'rewrittenBullets',
  ],
  additionalProperties: false,
};

export const candidateToolkitSchema: JsonSchema = {
  type: 'object',
  properties: {
    rewrittenCv: { type: 'string' },
    coverLetter: { type: 'string' },
    interviewQa: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          suggestedAnswer: { type: 'string' },
        },
        required: ['question', 'suggestedAnswer'],
        additionalProperties: false,
      },
    },
  },
  required: ['rewrittenCv', 'coverLetter', 'interviewQa'],
  additionalProperties: false,
};

export const hrCandidateSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    filename: { type: 'string' },
    detectedName: { type: 'string' },
    score: { type: 'number' },
    justification: { type: 'string' },
    strengths: stringArraySchema,
    concerns: stringArraySchema,
    interviewRecommendation: {
      type: 'string',
      enum: ['strong_yes', 'yes', 'maybe', 'no'],
    },
    interviewQuestions: stringArraySchema,
  },
  required: [
    'id',
    'filename',
    'detectedName',
    'score',
    'justification',
    'strengths',
    'concerns',
    'interviewRecommendation',
    'interviewQuestions',
  ],
  additionalProperties: false,
} as const;

export const hrRankingSchema: JsonSchema = {
  type: 'object',
  properties: {
    candidates: {
      type: 'array',
      items: hrCandidateSchema,
    },
  },
  required: ['candidates'],
  additionalProperties: false,
};

export const schemaByContext: Record<ProviderPromptContext, JsonSchema> = {
  candidateReview: candidateReviewSchema,
  candidateToolkit: candidateToolkitSchema,
  hrRanking: hrRankingSchema,
};

export const toGeminiSchema = (schema: unknown): unknown => {
  if (Array.isArray(schema)) {
    return schema.map(toGeminiSchema);
  }

  if (typeof schema === 'object' && schema !== null) {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(schema)) {
      if (key === 'additionalProperties') {
        continue;
      }
      result[key] = toGeminiSchema(value);
    }
    return result;
  }

  return schema;
};
