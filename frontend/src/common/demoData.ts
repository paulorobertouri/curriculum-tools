import { CandidateReview, HrCvInput, HrRankingResult } from '@/common/aiTypes';

export const DEMO_CANDIDATE_INPUT = {
  jobTitle: 'Senior Frontend Engineer',
  jobDescription:
    'Lead React and TypeScript architecture, improve Core Web Vitals, build accessible design systems, mentor engineers, and partner closely with product and backend teams.',
  cvText: `Alex Rivera
Senior Frontend Developer

Summary
Frontend engineer with 7 years building React, TypeScript, and Vite web applications.

Experience
- Led migration of customer portal from legacy SPA to React 19 + TypeScript, cutting bundle size by 38% and LCP by 1.2s.
- Built an accessible component library adopted across 4 product squads with 90% unit test coverage.
- Mentored 3 mid-level developers through code reviews and weekly architecture sessions.

Skills
React, TypeScript, Vite, Tailwind CSS, Vitest, Playwright, GraphQL, Accessibility (WCAG 2.1)`,
};

export const DEMO_CANDIDATE_REVIEW: CandidateReview = {
  score: 8.7,
  summary:
    'Strong Senior Frontend Engineer match with clear React, TypeScript, performance, and mentoring evidence. Adding explicit cross-functional product discovery examples and backend API contract leadership would strengthen the narrative further.',
  strengths: [
    'Led React 19 and TypeScript migration with measurable 38% bundle size reduction and 1.2s LCP improvement.',
    'Built an accessible component library adopted across 4 product squads with 90% test coverage.',
    'Demonstrated mentoring track record supporting 3 mid-level developers.',
  ],
  gaps: [
    'Limited explicit detail on product roadmap collaboration and KPI ownership.',
    'No mention of CI/CD observability or production error-monitoring workflows.',
  ],
  recommendations: [
    'Add 1-2 bullets quantifying product outcomes (conversion, retention, or cycle time) delivered with product and backend partners.',
    'Highlight accessibility testing tools (axe, screen readers) and WCAG compliance milestones.',
    'Include production monitoring and release safety practices (feature flags, telemetry, rollback metrics).',
  ],
  rewrittenBullets: [
    'Architected React 19 + TypeScript portal modernization, reducing initial JS bundle by 38% and improving LCP by 1.2s across core workflows.',
    'Created and maintained a WCAG 2.1 component library adopted by 4 squads, achieving 90% automated test coverage and cutting UI defect rates.',
    'Mentored 3 engineers via structured architecture reviews, accelerating onboarding and standardizing frontend testing practices.',
  ],
  rewrittenCv: `SENIOR FRONTEND ENGINEER

Profile
Frontend engineer with 7+ years specializing in React, TypeScript, performance engineering, and accessible design systems.

Selected Impact
- Modernized customer portal to React 19 + TypeScript, cutting JS payload by 38% and improving LCP by 1.2s.
- Built a shared WCAG 2.1 design system used by 4 squads with 90% automated test coverage.
- Mentored 3 engineers through architecture reviews and hands-on pairing.

Core Stack
React, TypeScript, Vite, Tailwind CSS, Vitest, Playwright, GraphQL, WCAG 2.1`,
  coverLetter: `Dear Hiring Team,

I am excited to apply for the Senior Frontend Engineer role. Over the past seven years, I have focused on React and TypeScript architecture, measurable Core Web Vitals improvements, and accessible component libraries built for multi-squad adoption.

In my most recent role, I led a migration to React 19 and TypeScript that reduced bundle size by 38% and improved LCP by 1.2 seconds, while establishing a shared WCAG 2.1 component library with 90% test coverage used by four product teams.

I would welcome the opportunity to discuss how my experience scaling frontend architecture and mentoring engineers can support your roadmap.

Best regards,
Alex Rivera`,
  interviewQa: [
    {
      question:
        'Walk through how you reduced bundle size by 38% and improved LCP by 1.2s.',
      suggestedAnswer:
        'Start with baseline profiling (Lighthouse and bundle analyzer), explain the highest-leverage splits (route-level lazy loading, dependency pruning, asset preloading), and close with how you prevented regressions in CI.',
    },
    {
      question:
        'How did you drive adoption of your design system across 4 product squads?',
      suggestedAnswer:
        'Focus on co-designing APIs with squad engineers, clear documentation, automated accessibility checks, and incremental migration guides rather than top-down mandates.',
    },
  ],
};

export const DEMO_HR_INPUT = {
  jobTitle: 'Staff Full-Stack Engineer',
  jobDescription:
    'Architect TypeScript/Node.js services and React frontends, lead cloud reliability on AWS, mentor engineers, and ship measurable product outcomes.',
  cvs: [
    {
      id: 'demo-cv-1',
      filename: 'jordan-silva.txt',
      text: 'Jordan Silva. 9 years TypeScript, Node.js, React, AWS ECS/Lambda. Led checkout redesign reducing latency by 45% and mentored 6 engineers.',
    },
    {
      id: 'demo-cv-2',
      filename: 'samira-patel.txt',
      text: 'Samira Patel. 6 years React, TypeScript, GraphQL, PostgreSQL. Built analytics dashboard serving 80k MAU and improved test coverage to 88%.',
    },
    {
      id: 'demo-cv-3',
      filename: 'lucas-mendes.txt',
      text: 'Lucas Mendes. 3 years frontend development with HTML, CSS, JavaScript, and basic React components.',
    },
  ] as HrCvInput[],
};

export const DEMO_HR_RESULT: HrRankingResult = {
  candidates: [
    {
      id: 'demo-cv-1',
      filename: 'jordan-silva.txt',
      detectedName: 'Jordan Silva',
      score: 9.1,
      justification:
        'Strongest end-to-end alignment across TypeScript, Node.js, React, AWS cloud workloads, and senior mentoring.',
      strengths: [
        '9 years full-stack experience covering TypeScript, Node.js, React, and AWS ECS/Lambda.',
        'Quantified checkout latency reduction of 45% and mentoring of 6 engineers.',
      ],
      concerns: [
        'Verify depth of cross-team architectural RFCs and incident leadership.',
      ],
      interviewRecommendation: 'strong_yes',
      interviewQuestions: [
        'How did you diagnose and sustain the 45% checkout latency reduction?',
        'How do you balance ECS vs Lambda tradeoffs for spiky workloads?',
      ],
    },
    {
      id: 'demo-cv-2',
      filename: 'samira-patel.txt',
      detectedName: 'Samira Patel',
      score: 7.6,
      justification:
        'Solid React, TypeScript, and database experience at meaningful scale, with less explicit AWS infrastructure leadership.',
      strengths: [
        'Built analytics dashboard serving 80k MAU with 88% test coverage.',
        'Strong React, TypeScript, GraphQL, and PostgreSQL background.',
      ],
      concerns: [
        'Limited explicit AWS infrastructure ownership and multi-team mentoring evidence.',
      ],
      interviewRecommendation: 'yes',
      interviewQuestions: [
        'Describe your backend and cloud deployment responsibilities on the analytics platform.',
        'How have you guided architectural decisions across squads?',
      ],
    },
    {
      id: 'demo-cv-3',
      filename: 'lucas-mendes.txt',
      detectedName: 'Lucas Mendes',
      score: 4.5,
      justification:
        'Early-career frontend profile that lacks required backend, AWS, and staff-level leadership scope.',
      strengths: ['Foundational HTML, CSS, JavaScript, and React experience.'],
      concerns: [
        'No TypeScript, Node.js, AWS cloud, or engineering leadership evidence.',
      ],
      interviewRecommendation: 'no',
      interviewQuestions: [
        'What backend or production ownership challenges have you taken on so far?',
      ],
    },
  ],
};
