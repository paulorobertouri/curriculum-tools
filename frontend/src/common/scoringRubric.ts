export type ScoringRubricWeights = {
  skills: number;
  experience: number;
  leadership: number;
  education: number;
};

export type RubricPresetId =
  | 'balanced'
  | 'technical'
  | 'leadership'
  | 'early_career';

export const DEFAULT_SCORING_RUBRIC: ScoringRubricWeights = {
  skills: 40,
  experience: 30,
  leadership: 15,
  education: 15,
};

export const RUBRIC_PRESETS: Record<RubricPresetId, ScoringRubricWeights> = {
  balanced: { skills: 40, experience: 30, leadership: 15, education: 15 },
  technical: { skills: 50, experience: 35, leadership: 5, education: 10 },
  leadership: { skills: 25, experience: 35, leadership: 30, education: 10 },
  early_career: { skills: 45, experience: 15, leadership: 10, education: 30 },
};

export const normalizeRubricWeights = (
  weights: ScoringRubricWeights,
): ScoringRubricWeights => {
  const safe = {
    skills: Math.max(0, Number(weights.skills) || 0),
    experience: Math.max(0, Number(weights.experience) || 0),
    leadership: Math.max(0, Number(weights.leadership) || 0),
    education: Math.max(0, Number(weights.education) || 0),
  };
  const total =
    safe.skills + safe.experience + safe.leadership + safe.education;

  if (total <= 0) {
    return { ...DEFAULT_SCORING_RUBRIC };
  }

  const skills = Math.round((safe.skills / total) * 100);
  const experience = Math.round((safe.experience / total) * 100);
  const leadership = Math.round((safe.leadership / total) * 100);
  const education = Math.max(0, 100 - skills - experience - leadership);

  return { skills, experience, leadership, education };
};

export const formatRubricGuidance = (rubric?: ScoringRubricWeights): string => {
  if (!rubric) {
    return '';
  }

  const normalized = normalizeRubricWeights(rubric);
  return `Custom weighted scoring criteria (total 100%):
- Technical & role-specific skills: ${normalized.skills}%
- Relevant experience & measurable impact: ${normalized.experience}%
- Leadership, ownership & collaboration: ${normalized.leadership}%
- Education, certifications & foundational training: ${normalized.education}%`;
};
