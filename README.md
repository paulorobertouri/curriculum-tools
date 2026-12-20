# Curriculum Tools

Browser-first AI workspace for candidates and HR teams to review CVs, prepare for interviews, and rank candidate shortlists. The application runs entirely in the browser with no backend server, sending CV content directly to your chosen AI provider only when you click **Process**.

| Area                       | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Candidate CV Reviewer      | Upload `.txt`, `.pdf`, or `.docx` (drag-and-drop, up to 10 MB) or paste CV text; receive AI scoring, multi-dimensional Scorecard, keyword Skill Gap analysis, unsupported-claim checks, and rerun diffs.                                                                                                                                                                                                                                     |
| Career Toolkit             | Interactive Resume Bullet Enhancer playground, Mock Interview Q&A Simulator, rewritten CV, and tailored cover letter, generated in parallel with the core review.                                                                                                                                                                                                                                                                            |
| HR CV Ranking              | Multi-CV drag-and-drop upload with bounded concurrency (3 in flight) and per-CV fault isolation, Ranking Metrics dashboard, Interview Funnel, Score Histogram, Side-by-Side Comparison Matrix, and decision notes (`Shortlist` / `Hold` / `Reject`).                                                                                                                                                                                         |
| Quality Evaluation Harness | Deterministic benchmark fixtures to detect score drift, evidence-coverage regressions, and HR rank swaps across prompt or model updates.                                                                                                                                                                                                                                                                                                     |
| Demo Mode                  | Offline sample workspace for both Candidate Review and HR Ranking with no API key required.                                                                                                                                                                                                                                                                                                                                                  |
| AI Providers               | OpenAI (`gpt-6-luna`, `gpt-6.2-sol`, `gpt-6.3-astra`, `gpt-5.4`), Google Gemini (`gemini-3.7-flash`, `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-2.5-pro`), Anthropic Claude (`claude-sonnet-5-5`, `claude-opus-5-5`, `claude-haiku-5-5`), Amazon Bedrock Converse API (Claude 5.5, Amazon Nova, Llama 3.3), DeepSeek (`deepseek-flash`, `deepseek-v4-pro`), and OpenAI-compatible/local endpoints (Ollama, LM Studio, OpenRouter). |
| Privacy & Exports          | Memory-only API keys by default (opt-in `sessionStorage` / `localStorage`), opt-in CV draft persistence, default PII redaction, prompt-injection delimiters, one-click `Clear all local data`, and JSON / Markdown / TXT / formula-safe CSV exports.                                                                                                                                                                                         |

See [docs/features.md](docs/features.md) for the visual feature guide with E2E-generated screenshots, [docs/architecture.md](docs/architecture.md) for the system design, [docs/providers.md](docs/providers.md) for provider and model details, and [docs/quality.md](docs/quality.md) for quality gates and CI.

## Architecture

```mermaid
flowchart LR
  User[Browser User] --> App["React 19 + Vite 8 SPA<br/>(Candidate, HR, Quality)"]
  App --> Parse["Local PDF/DOCX Parsing<br/>(pdfjs-dist, mammoth)"]
  App --> Storage["Memory default;<br/>opt-in Session/Local storage"]
  App -->|Redacted + structured JSON| Providers["OpenAI | Gemini | Claude |<br/>Bedrock | DeepSeek | Local"]
```

## Layout

```text
frontend/
  src/
    app/                App shell, tabs, Demo Mode, undo-clear flow
    common/             Domain scoring, redaction, extraction, exports, storage, i18n, UI primitives
    features/reviewer/  Candidate CV Reviewer, Scorecard, Skill Gap, Playground, Interview Simulator
    hr/                 HR CV Ranker, Comparison Matrix, Funnel, Histogram, decision gateway
    prompts/            Versioned, locale-aware, prompt-injection-hardened prompt templates
    provider/           Provider registry, setup/status UI, shared JSON schemas, 6 adapters
    quality/            Quality Evaluation Harness
  tests/                Vitest unit & component tests (35 suites)
tests/e2e/              Playwright suites (offline/mocked + live Gemini)
docs/                   Architecture, provider reference, quality gates, features + screenshots
scripts/                Build, test, lint, format, E2E, contract check, and Pages publish scripts
```

## Prerequisites

- **Node.js** 22 to 24 (tested on Node 24)
- **pnpm** 10 or 11 (`corepack enable`; pinned to `pnpm@11.9.0`)

## Quick Start

```bash
make install-dev
make run
```

Open [http://localhost:5173](http://localhost:5173). Click **Try Demo Mode** to explore immediately without an API key, or connect any supported provider.

## Build & Publish

```bash
make build          # TypeScript check + production bundle in wwwroot/
make build-pages    # Build with --base=/curriculum-tools/ for GitHub Pages
make publish        # Build and copy to ../paulorobertouri.github.io/curriculum-tools
```

## Quality Gates & Testing

```bash
make format         # Prettier formatting
make lint           # ESLint (TypeScript + React Hooks)
make test-unit      # Vitest unit/component tests
make test           # Vitest with coverage thresholds (80% stmts/lines, 79% fns, 70% branches)
make test-e2e       # Playwright E2E (offline + mocked providers)
pnpm run test:e2e:live   # Live Gemini E2E journey (requires GEMINI_API_KEY)
pnpm run test:e2e:docs   # Full E2E + refresh docs/screenshots/
```

See [docs/quality.md](docs/quality.md) for coverage metrics, CI workflows, and live E2E configuration.

## Security & Privacy Notes

- **No backend server:** CV files are parsed in the browser using `pdfjs-dist` and `mammoth`.
- **Memory-only API keys by default:** Keys are never written to `localStorage` or `sessionStorage` unless explicitly chosen in setup.
- **PII redaction on by default:** Email addresses, URLs, phone numbers, and labeled personal identifiers (name, address, CPF, CNPJ, SSN) are redacted before outbound provider requests.
- **Header-based credentials:** Provider keys are sent only in request headers (never URL query strings).
- **Spreadsheet-safe CSV:** Exported CSV fields neutralize leading formula characters (`=`, `+`, `-`, `@`).
