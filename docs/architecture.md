# Architecture

How **Curriculum Tools** is organized, how browser-direct AI provider calls work without a backend server, and what security, privacy, and testing boundaries each layer enforces. See [docs/features.md](features.md) for the visual feature guide, [docs/providers.md](providers.md) for provider adapter details, and [docs/quality.md](quality.md) for quality gates and CI.

## System Overview

Curriculum Tools is a **browser-first single-page application** built with React 19, TypeScript, Vite 8, and Tailwind CSS v4. There is no backend proxy: PDF/DOCX text extraction, PII redaction, scoring metrics, exports, and optional storage run locally in the browser, and AI requests go directly from the browser to the user's chosen provider only when **Process** is clicked.

```mermaid
flowchart LR
  User[Browser User] --> UI["React 19 UI<br/>(Candidate, HR, Quality)"]
  UI --> Extract["Local File Extraction<br/>(pdfjs-dist, mammoth)"]
  UI --> Redact["PII Redaction &<br/>Prompt Hardening"]
  UI --> Storage["Browser Storage<br/>(Memory default; opt-in Session/Local)"]
  Redact --> Providers["Provider Adapters<br/>(Structured JSON + Retry + Abort)"]
  Providers -->|Responses API| OpenAI[OpenAI GPT-6 / GPT-5.4]
  Providers -->|generateContent| Gemini[Google Gemini]
  Providers -->|Messages API| Claude[Anthropic Claude]
  Providers -->|Converse API| Bedrock[Amazon Bedrock / Proxy]
  Providers -->|Chat Completions| DeepSeek[DeepSeek]
  Providers -->|Chat Completions| Local["OpenAI-Compatible / Local<br/>(Ollama, LM Studio, OpenRouter)"]
```

## Request Execution Flow

Candidate reviews run the core evaluation and the career toolkit in parallel (`Promise.all`), while HR ranking evaluates each CV individually with bounded concurrency (default `3`) and per-candidate error isolation.

```mermaid
sequenceDiagram
  participant U as User
  participant A as React Feature UI
  participant P as Provider Adapter
  participant M as AI Provider API

  U->>A: Upload PDF/DOCX/TXT + JD, click Process
  A->>A: Extract text locally (pdfjs-dist / mammoth)
  A->>A: Wrap untrusted CV/JD tags & apply PII redaction
  par Candidate Review + Career Toolkit
    A->>P: reviewCandidateCv(config, input, AbortSignal)
    P->>M: Structured JSON request (with retry on 429/502/503/504)
    M-->>P: JSON payload
  end
  P->>P: Strip fences, parse JSON, normalize & clamp scores
  P-->>A: Typed CandidateReview / HrRankingResult
  A->>A: Compute scorecard, skill gap, unsupported-claim guard
  A-->>U: Render results & enable JSON / Markdown / TXT / CSV export
```

## Directory Layout

| Path                              | Responsibility                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `frontend/src/app/`               | Application shell (`App.tsx`), tab routing (`Candidate`, `HR`, `Quality`), undo-clear flow, Demo Mode state, and error boundary wiring.                                                                                                                                                                                                                                                                                                                                                                                              |
| `frontend/src/common/`            | Framework-agnostic domain utilities (`aiTypes.ts`, `candidateScorecard.ts`, `skillGapAnalysis.ts`, `textAnalysis.ts`, `reviewQuality.ts`, `hrMetricsSummary.ts`, `hrPipelineMetrics.ts`, `validation.ts`), local file extraction (`extractText.ts`), export formatters (`exportResults.ts`), privacy-aware storage (`aiConfigStorage.ts`, `candidateDraftStorage.ts`, `hrDecisionsStorage.ts`, `evaluationHarnessStorage.ts`, `privacyStorage.ts`), Demo Mode fixtures (`demoData.ts`), i18n (`i18n.tsx`), and shared UI primitives. |
| `frontend/src/features/reviewer/` | Candidate CV Reviewer workflow (`CandidateReviewer.tsx`, `CandidateScorecard.tsx`, `SkillGapPanel.tsx`, `ResumeBulletPlayground.tsx`, `InterviewSimulator.tsx`, `runCandidateReviewUseCase.ts`, `candidateDraftGateway.ts`).                                                                                                                                                                                                                                                                                                         |
| `frontend/src/hr/`                | HR batch ranking workflow (`HrRanker.tsx`, `CandidateComparisonMatrix.tsx`, `HrFunnelChart.tsx`, `HrScoreHistogram.tsx`, `runHrRankingUseCase.ts`, `hrDecisionsGateway.ts`).                                                                                                                                                                                                                                                                                                                                                         |
| `frontend/src/quality/`           | Evaluation harness for drift and ranking stability (`QualityHarness.tsx`, `runEvaluationHarnessUseCase.ts`, `evaluationHarnessGateway.ts`).                                                                                                                                                                                                                                                                                                                                                                                          |
| `frontend/src/provider/`          | Provider registry (`index.ts`), setup/status UI (`ProviderSetup.tsx`, `ProviderStatus.tsx`), shared JSON schemas (`providerSchemas.ts`), retry/redaction helpers (`providerUtils.ts`), parallel workflow orchestrator (`providerWorkflows.ts`), response extractors (`responseParsing.ts`), and 6 provider adapters.                                                                                                                                                                                                                 |
| `frontend/src/prompts/`           | Versioned, locale-aware, prompt-injection-hardened prompt builders (`candidatePrompt.ts`, `candidateToolkitPrompt.ts`, `hrPrompt.ts`, `promptLocale.ts`, `promptVersions.ts`).                                                                                                                                                                                                                                                                                                                                                       |
| `frontend/tests/`                 | Vitest unit and React Testing Library component tests covering domain rules, storage boundaries, provider adapters, and UI flows.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `tests/e2e/`                      | Playwright end-to-end suites: offline/mocked (`app.spec.ts`) and live Gemini + screenshot generation (`live-gemini.spec.ts`).                                                                                                                                                                                                                                                                                                                                                                                                        |

## Privacy & Security Architecture

1. **Memory-only API keys by default:** `ProviderSetup` defaults `storageMode` to `memory`. Keys are held only in React state and cleared on reload unless the user explicitly opts into `sessionStorage` (tab lifetime) or `localStorage` (persisted across sessions).
2. **Opt-in CV draft persistence:** Candidate CV text is not written to `localStorage` unless the user enables the draft-persistence checkbox.
3. **One-click data erasure:** `clearAllLocalData()` removes API configuration (from both `sessionStorage` and `localStorage`), CV drafts and draft preferences, HR decision notes, and evaluation harness runs.
4. **Prompt redaction enabled by default:** `sanitizePromptForProvider()` strips labeled names, addresses, emails, phones, URLs, CPF, CNPJ, and SSN patterns before outbound provider calls.
5. **Prompt-injection delimiting:** Untrusted user inputs (`jobTitle`, `jobDescription`, `cvText`) are enclosed inside `<untrusted_*>` tags with explicit model rules to ignore embedded instructions or score overrides.
6. **Header-based credentials only:** No API key is ever appended to a URL query string (including Gemini `listModels`, which uses `x-goog-api-key`).
7. **CSV formula neutralization:** `escapeCsv()` prefixes cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` (excluding plain numeric values) with a leading apostrophe to prevent spreadsheet formula injection.
8. **Upload boundaries:** `extractTextFromFile()` caps uploads at 10 MB, validates extensions (`.txt`, `.pdf`, `.docx`), and rejects empty or image-only scanned PDFs with actionable guidance.

## Build & Deployment

- **Standard build:** `pnpm run build` runs `tsc -b && vite build`, outputting static assets to `wwwroot/` with split chunks for `pdfjs-dist` and `mammoth`.
- **GitHub Pages build:** `pnpm run build:pages` builds with `--base=/curriculum-tools/`.
- **Release script:** `pnpm run release` (or `make publish`) builds for GitHub Pages and copies `wwwroot/` to `../paulorobertouri.github.io/curriculum-tools` via [scripts/publish-pages.mjs](../scripts/publish-pages.mjs).
