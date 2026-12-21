# Code Quality & Verification

How **Curriculum Tools** is formatted, linted, type-checked, tested, and verified locally and in CI.

## Commands

| Goal                                   | Command                                                      |
| -------------------------------------- | ------------------------------------------------------------ |
| Format all files                       | `pnpm run format` (or `make format`)                         |
| Lint TypeScript & React                | `pnpm run lint` (or `make lint`)                             |
| Typecheck and production build         | `pnpm run build` (or `make build`)                           |
| Unit & component tests (single run)    | `make test-unit` (`pnpm exec vitest run`)                    |
| Unit tests with coverage thresholds    | `pnpm run test:coverage` (or `make test`)                    |
| E2E tests (offline + mocked providers) | `pnpm run test:e2e` (or `make test-e2e`)                     |
| Live Gemini E2E journey                | `pnpm run test:e2e:live` (`E2E_AI=1`)                        |
| Regenerate docs screenshots via E2E    | `pnpm run test:e2e:docs` (`E2E_AI=1 E2E_DOCS_SCREENSHOTS=1`) |
| Validate repository contract           | `bash scripts/validate-contract.sh`                          |

## Quality Gates & Tools

| Tool                                            | Scope                                                        | Local Command                       | CI Job                |
| ----------------------------------------------- | ------------------------------------------------------------ | ----------------------------------- | --------------------- |
| Prettier + import sort plugin                   | Code, JSON, Markdown formatting                              | `pnpm run format`                   | Local / pre-commit    |
| ESLint 10 + `typescript-eslint` + `react-hooks` | TypeScript and React rules (`eslint.config.js`)              | `pnpm run lint`                     | `CI / quality`        |
| TypeScript (`tsc -b`)                           | Strict project-reference type checking                       | `pnpm run build`                    | `CI / quality`        |
| Vite 8                                          | Production bundle & chunk splitting (`wwwroot/`)             | `pnpm run build`                    | `CI / quality`        |
| Vitest 4 + `@vitest/coverage-v8`                | Unit/component tests and coverage gates (`vitest.config.ts`) | `pnpm run test:coverage`            | `CI / quality`        |
| Playwright                                      | Real-browser end-to-end tests (`tests/e2e/`)                 | `pnpm run test:e2e`                 | `CI / e2e`            |
| Repository Contract                             | Standard Makefile and directory layout check                 | `bash scripts/validate-contract.sh` | `contract / validate` |
| Dependabot                                      | Weekly grouped npm and GitHub Actions updates                | `.github/dependabot.yml`            | GitHub Dependabot     |

## Coverage Thresholds

Configured in [vitest.config.ts](../vitest.config.ts) and enforced on every `pnpm run test:coverage` run and in CI:

| Metric     | Threshold | Latest Measured (2026-12-20) |
| ---------- | --------- | ---------------------------- |
| Statements | 80%       | 82.47%                       |
| Branches   | 70%       | 72.16%                       |
| Functions  | 79%       | 82.68%                       |
| Lines      | 80%       | 82.88%                       |

Coverage artifacts are written to `coverage/lcov.info` and `coverage/lcov-report/index.html` (gitignored).

## End-to-End Test Layers

Playwright tests live in `tests/e2e/` and are split into two layers:

| Layer            | Spec                            | Requirements                    | What It Verifies                                                                                                                                                                                                                                             |
| ---------------- | ------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Offline & Mocked | `tests/e2e/app.spec.ts`         | None (runs in CI)               | Provider setup with all 6 providers, locale switching (`pt-BR`), Demo Mode Candidate Review & HR Ranking, mobile viewport (`390x844`) overflow check, mocked OpenAI setup with memory-only storage, and `Clear all local data`.                              |
| Live Gemini AI   | `tests/e2e/live-gemini.spec.ts` | `E2E_AI=1` and `GEMINI_API_KEY` | Live `GET /v1beta/models` (header auth), live `Test and Save` (`memory`-only storage), real Candidate CV Review + Career Toolkit structured JSON, real HR 2-CV ranking + Side-by-Side Comparison Matrix, Quality Harness navigation, and local data erasure. |

The live Gemini spec reads `GEMINI_API_KEY` from the environment or `.env` (never logging or printing the key) and skips automatically in CI when no key is present. Override the model with `E2E_GEMINI_MODEL` (defaults to `gemini-3.5-flash-lite`).

## CI Workflows

- [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): runs on pushes to `main` and all pull requests with two jobs (`quality`: lint, typecheck/build, unit tests + coverage; `e2e`: installs Playwright Chromium and runs `pnpm run test:e2e`).
- [`.github/workflows/contract.yml`](../.github/workflows/contract.yml): validates Makefile targets and directory layout via `scripts/validate-contract.sh`.
- [`.github/dependabot.yml`](../.github/dependabot.yml): weekly dependency updates for npm and GitHub Actions.
