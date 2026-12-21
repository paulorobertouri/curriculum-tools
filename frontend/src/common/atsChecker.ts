export type AtsCheckSeverity = 'pass' | 'warning' | 'tip';

export type AtsCheckItem = {
  id: string;
  label: string;
  detail: string;
  severity: AtsCheckSeverity;
};

export type AtsCheckReport = {
  score: number;
  wordCount: number;
  quantifiedMetricCount: number;
  detectedSections: string[];
  checks: AtsCheckItem[];
};

const SECTION_PATTERNS: Array<{ name: string; pattern: RegExp }> = [
  {
    name: 'Summary',
    pattern: /\b(summary|profile|about|objective|resumo|perfil|objetivo)\b/i,
  },
  {
    name: 'Experience',
    pattern:
      /\b(experience|employment|work history|experiencia|experiência|carreira)\b/i,
  },
  {
    name: 'Skills',
    pattern:
      /\b(skills|technologies|stack|competencies|habilidades|tecnologias|competências)\b/i,
  },
  {
    name: 'Education',
    pattern:
      /\b(education|academic|degree|university|formacao|formação|educacao|educação|educación)\b/i,
  },
];

const QUANTIFIED_METRIC_REGEX =
  /\b(?:\d+(?:\.\d+)?%|\$\d[\d,.]*[kKmMbB]?|\d+[xX]\b|\d+\+?\s*(?:years?|anos|años|engineers?|users?|clients?|squads?|teams?|projects?|ms|seconds?))\b/gi;

const PASSIVE_PHRASES = [
  'responsible for',
  'duties included',
  'helped with',
  'worked on',
  'assisted in',
  'responsavel por',
  'responsável por',
];

const BULLET_LINE_REGEX = /^\s*(?:[-*•▪]|\d+\.)\s+/m;

export const analyzeAtsReadiness = (cvText: string): AtsCheckReport => {
  const trimmed = cvText.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const detectedSections = SECTION_PATTERNS.filter(section =>
    section.pattern.test(trimmed),
  ).map(section => section.name);

  const metricMatches = trimmed.match(QUANTIFIED_METRIC_REGEX) ?? [];
  const quantifiedMetricCount = metricMatches.length;

  const lower = trimmed.toLowerCase();
  const passiveHits = PASSIVE_PHRASES.filter(phrase => lower.includes(phrase));
  const hasBullets = BULLET_LINE_REGEX.test(trimmed);

  const checks: AtsCheckItem[] = [];
  let score = 100;

  if (wordCount < 120) {
    score -= 22;
    checks.push({
      id: 'length',
      label: 'Length balance',
      detail: `Only ${wordCount} words detected. Aim for 250 to 900 words with concrete role evidence.`,
      severity: 'warning',
    });
  } else if (wordCount > 1200) {
    score -= 10;
    checks.push({
      id: 'length',
      label: 'Length balance',
      detail: `${wordCount} words detected. Consider tightening older roles for faster recruiter scanning.`,
      severity: 'tip',
    });
  } else {
    checks.push({
      id: 'length',
      label: 'Length balance',
      detail: `${wordCount} words is within the ideal scannable ATS range.`,
      severity: 'pass',
    });
  }

  if (detectedSections.length >= 3) {
    checks.push({
      id: 'sections',
      label: 'Standard ATS headings',
      detail: `Detected ${detectedSections.join(', ')}.`,
      severity: 'pass',
    });
  } else {
    score -= 20;
    const missing = SECTION_PATTERNS.map(s => s.name).filter(
      name => !detectedSections.includes(name),
    );
    checks.push({
      id: 'sections',
      label: 'Standard ATS headings',
      detail: `Add clear headings for: ${missing.join(', ')}.`,
      severity: 'warning',
    });
  }

  if (quantifiedMetricCount >= 3) {
    checks.push({
      id: 'metrics',
      label: 'Quantified impact',
      detail: `Found ${quantifiedMetricCount} measurable figures (percentages, scale, or timeframes).`,
      severity: 'pass',
    });
  } else if (quantifiedMetricCount > 0) {
    score -= 10;
    checks.push({
      id: 'metrics',
      label: 'Quantified impact',
      detail: `Found ${quantifiedMetricCount} metric(s). Add more %, latency, revenue, or team-scale numbers.`,
      severity: 'tip',
    });
  } else {
    score -= 22;
    checks.push({
      id: 'metrics',
      label: 'Quantified impact',
      detail:
        'No quantified achievements found. Add measurable results (e.g., cut load time by 35%).',
      severity: 'warning',
    });
  }

  if (hasBullets) {
    checks.push({
      id: 'bullets',
      label: 'Scannable bullet structure',
      detail: 'Uses bullet points that parse cleanly in ATS systems.',
      severity: 'pass',
    });
  } else {
    score -= 14;
    checks.push({
      id: 'bullets',
      label: 'Scannable bullet structure',
      detail:
        'No bullet list lines detected. Break dense paragraphs into concise impact bullets.',
      severity: 'warning',
    });
  }

  if (passiveHits.length === 0) {
    checks.push({
      id: 'verbs',
      label: 'Action-oriented phrasing',
      detail: 'No generic passive phrases detected.',
      severity: 'pass',
    });
  } else {
    score -= Math.min(14, passiveHits.length * 6);
    checks.push({
      id: 'verbs',
      label: 'Action-oriented phrasing',
      detail: `Replace weak phrasing (${passiveHits.slice(0, 3).join(', ')}) with strong action verbs.`,
      severity: 'tip',
    });
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    wordCount,
    quantifiedMetricCount,
    detectedSections,
    checks,
  };
};
