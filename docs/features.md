# Curriculum Tools: Features and Screenshots

Visual overview of **Curriculum Tools**, a browser-first AI workspace for candidates and HR teams. Every screenshot below was captured directly by the Playwright end-to-end suite (`tests/e2e/app.spec.ts` and `tests/e2e/live-gemini.spec.ts`); the live review, career toolkit, and HR ranking screenshots come from real Google Gemini (`gemini-3.5-flash-lite`) API calls with structured JSON schemas.

## Feature Summary

| Area                                    | Capabilities                                                                                                                                                                                                                                                                                                                                                                                                                 | Section                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Multi-provider setup & privacy controls | Connect OpenAI (GPT-6/5.4), Google Gemini, Anthropic Claude, Amazon Bedrock (Converse API), DeepSeek, or OpenAI-compatible/local endpoints. Memory-only API key storage by default (opt-in `sessionStorage` or `localStorage`), PII redaction toggle, live model discovery, and one-click `Clear all local data`.                                                                                                            | [Provider Setup & Localization](#provider-setup-and-localization)     |
| Offline Demo Mode                       | Try the full Candidate CV Reviewer and HR CV Ranking flows with pre-loaded sample roles and CVs before entering an API key.                                                                                                                                                                                                                                                                                                  | [Demo Mode Workspace](#demo-mode-workspace)                           |
| Candidate CV Reviewer                   | Upload `.txt`, `.pdf`, or `.docx` (drag-and-drop, up to 10 MB) or paste CV text with opt-in draft saving. Instant Zero-AI ATS Readiness Check, Custom Weighted Scoring Rubric, interactive outbound Prompt Preview with redaction count, token/cost estimator, on-demand or parallel Career Toolkit, multi-dimensional Scorecard, keyword Skill Gap Analysis, local Review History, and JSON/Text/Markdown/Print-PDF export. | [Candidate CV Review (Live Gemini)](#candidate-cv-review-live-gemini) |
| Career Toolkit                          | Interactive Resume Bullet Enhancer playground, Mock Interview Q&A Simulator with keyword coverage scoring, tailored rewritten CV, and cover letter.                                                                                                                                                                                                                                                                          | [Career Toolkit (Live Gemini)](#career-toolkit-live-gemini)           |
| HR CV Ranking & Analytics               | Multi-CV drag-and-drop batch upload, Custom Weighted Scoring Rubric, Blind Screening Mode (anonymizes names/demographics until revealed), bounded-concurrency evaluation, Ranking Metrics dashboard, Interview Funnel, Score Histogram, decision toggles (`Shortlist` / `Hold` / `Reject`), notes, interviewer brief export, Print/PDF, and formula-safe CSV export.                                                         | [HR CV Ranking (Live Gemini)](#hr-cv-ranking-live-gemini)             |
| Side-by-Side Comparison Matrix          | Modal comparing shortlisted candidates across overall fit score, confidence level, interview readiness, unsupported claims, and score overlaps.                                                                                                                                                                                                                                                                              | [Candidate Comparison Matrix](#candidate-comparison-matrix)           |
| Quality Evaluation Harness              | Fixed fixture pack runner tracking prompt version deltas, average score drift, evidence coverage, and HR rank swaps across model or prompt changes.                                                                                                                                                                                                                                                                          | [Quality Evaluation Harness](#quality-evaluation-harness)             |
| Dark Mode & Mobile responsiveness       | Native Light/Dark theme switcher, print-friendly PDF layout (`@media print`), and verified `390x844` smartphone viewport with zero horizontal overflow.                                                                                                                                                                                                                                                                      | [Dark Mode and Mobile Experience](#dark-mode-and-mobile-experience)   |

---

## How the Evidence Was Produced

Screenshots were generated on **2026-12-20** by running `pnpm run test:e2e:docs` against the Vite dev server on `http://localhost:4173`:

- `tests/e2e/app.spec.ts`: Provider setup (`en-US` and `pt-BR`), Demo Mode workspace, and `390x844` mobile layout check.
- `tests/e2e/live-gemini.spec.ts`: Real Google Gemini (`gemini-3.5-flash-lite`) connection via header-only auth (`x-goog-api-key`), memory-only key storage, live Candidate CV Review + Career Toolkit, live 2-CV HR Ranking, Side-by-Side Comparison Matrix, and Quality Harness.

---

## Provider Setup and Localization

Choose from six AI providers with curated latest model suggestions, live model fetching, memory-only default key storage, sensitive data redaction enabled by default, and instant **Try Demo Mode**.

![Provider setup screen in English with 6 AI providers and privacy controls](screenshots/01-provider-setup.png)

### Localized Experience (EN-US, PT-BR, ES-ES)

Switching language translates both the UI and the AI output locale guidance (`en-US`, `pt-BR`, `es-ES`).

![Provider setup screen localized in Portuguese (pt-BR)](screenshots/02-provider-setup-pt-br.png)

---

## Demo Mode Workspace

Visitors without an API key can launch **Demo Mode** to explore pre-loaded roles, CVs, scorecards, and ranking analytics offline, or connect a live provider at any time from the top banner.

![Demo Mode workspace with sample CV pre-loaded and opt-in draft controls](screenshots/03-demo-mode-workspace.png)

---

## Candidate CV Review (Live Gemini)

After clicking **Process**, the browser runs the review and toolkit requests in parallel against the selected provider using structured JSON schemas, then computes the multi-dimensional Scorecard, keyword Skill Gap breakdown, Fit Metrics, and unsupported-claim guard locally.

![Live Gemini Candidate CV Review overview showing score, scorecard, skill gap, and recommendations](screenshots/04-live-gemini-candidate-overview.png)

---

## Career Toolkit (Live Gemini)

The **Career Toolkit** tab pairs the interactive **Resume Bullet Enhancer** and **Mock Interview Q&A Simulator** with a tailored rewritten CV and cover letter, exportable as JSON, plain text, or Markdown.

![Live Gemini Career Toolkit with Resume Bullet Enhancer, Mock Interview Simulator, Rewritten CV, and Cover Letter](screenshots/05-live-gemini-career-toolkit.png)

---

## HR CV Ranking (Live Gemini)

Upload multiple CVs to evaluate each candidate independently with bounded concurrency. Results include pool metrics, an Interview Funnel, a Score Histogram, expandable candidate cards with decision notes, and formula-injection-hardened CSV export.

![Live Gemini HR CV Ranking dashboard with metrics, funnel, histogram, and ranked candidate cards](screenshots/06-live-gemini-hr-ranking.png)

---

## Candidate Comparison Matrix

Click **Compare** from the HR ranking view to inspect ranked candidates side by side across fit score, evidence confidence, interview readiness, and unsupported claims.

![Candidate Side-by-Side Comparison Matrix modal](screenshots/07-live-gemini-comparison-matrix.png)

---

## Quality Evaluation Harness

Run deterministic fixture packs after prompt or model changes to track candidate average deltas, HR rank swaps, and score drift over time.

![Quality Evaluation Harness view](screenshots/08-quality-harness.png)

---

## Dark Mode and Mobile Experience

Switch between light and dark themes from the header or setup view, and print or save clean PDF reports directly from the browser.

![Candidate review in dark mode](screenshots/10-dark-mode-workspace.png)

Verified at `390x844` smartphone viewport with zero horizontal overflow.

![Candidate review rendered on a 390x844 mobile viewport](screenshots/09-mobile-candidate-review.png)

---

## Regenerating Screenshots

With `GEMINI_API_KEY` set in `.env` (or in your shell environment):

```bash
pnpm run test:e2e:docs
```

Screenshots are updated in `docs/screenshots/` and the Playwright HTML report is written to `playwright-report/`.
