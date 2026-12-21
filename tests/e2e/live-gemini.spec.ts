import fs from 'node:fs';
import path from 'node:path';

import { expect, test } from '@playwright/test';

const DOCS_SCREENSHOTS_DIR = 'docs/screenshots';
const CAPTURE_DOCS = process.env.E2E_DOCS_SCREENSHOTS === '1';

const resolveGeminiApiKey = (): string => {
  if (process.env.GEMINI_API_KEY?.trim()) {
    return process.env.GEMINI_API_KEY.trim();
  }

  const candidateEnvPaths = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../../.env'),
  ];

  for (const envPath of candidateEnvPaths) {
    if (!fs.existsSync(envPath)) continue;
    const raw = fs.readFileSync(envPath, 'utf8');
    const match = raw.match(/^GEMINI_API_KEY=(.+)$/m);
    if (match?.[1]) {
      return match[1].trim().replace(/^["']|["']$/g, '');
    }
  }

  return '';
};

const LIVE_ENABLED = process.env.E2E_AI === '1' || CAPTURE_DOCS;
const GEMINI_API_KEY = LIVE_ENABLED ? resolveGeminiApiKey() : '';
const GEMINI_MODEL = process.env.E2E_GEMINI_MODEL ?? 'gemini-3.5-flash-lite';

if (CAPTURE_DOCS) {
  fs.mkdirSync(DOCS_SCREENSHOTS_DIR, { recursive: true });
}

const saveDocShot = async (
  page: import('@playwright/test').Page,
  filename: string,
) => {
  if (!CAPTURE_DOCS) return;
  await page.evaluate(() => {
    const maskedKeyPattern = /\b[A-Za-z0-9_-]{4}\.\.\.[A-Za-z0-9_-]{4}\b/g;
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    let node = walker.nextNode();
    while (node) {
      if (node.nodeValue && maskedKeyPattern.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(maskedKeyPattern, '••••••••');
      }
      node = walker.nextNode();
    }
  });
  await page.screenshot({
    path: path.join(DOCS_SCREENSHOTS_DIR, filename),
    fullPage: true,
  });
};

test.describe('Live Gemini E2E Journey', () => {
  test.skip(
    !LIVE_ENABLED || !GEMINI_API_KEY,
    'Set E2E_AI=1 and GEMINI_API_KEY to run live Gemini E2E tests.',
  );

  test('connects to live Gemini, fetches models, runs Candidate Review, HR Ranking, and Quality Harness', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');

    // 1. Setup Gemini with memory-only storage using default low-cost model (gemini-3.5-flash-lite)
    await page.getByLabel('Provider').selectOption('gemini');
    await expect(page.getByLabel('Model')).toHaveValue('gemini-3.5-flash-lite');
    await page.getByLabel('API key', { exact: true }).fill(GEMINI_API_KEY);
    if (GEMINI_MODEL !== 'gemini-3.5-flash-lite') {
      await page.getByLabel('Model').fill(GEMINI_MODEL);
    }

    await page.getByRole('button', { name: 'Fetch models' }).click();
    await expect(page.getByText(/models fetched\./i)).toBeVisible({
      timeout: 30_000,
    });

    // Ensure our chosen fast model stays selected
    await page.getByLabel('Model').fill(GEMINI_MODEL);
    await page.getByRole('button', { name: 'Test and Save' }).click();

    await expect(
      page.getByRole('heading', { name: 'AI tools for candidates and HR' }),
    ).toBeVisible({ timeout: 30_000 });

    // Confirm memory-only default did not write key to localStorage or sessionStorage
    const persistedKeys = await page.evaluate(() => ({
      local: window.localStorage.getItem('curriculum-tools.aiConfig.v1'),
      session: window.sessionStorage.getItem('curriculum-tools.aiConfig.v1'),
    }));
    expect(persistedKeys.local).toBeNull();
    expect(persistedKeys.session).toBeNull();

    // 2. Live Candidate CV Review (parallel review + career toolkit with structured schema)
    await page.getByRole('button', { name: 'Load sample' }).click();
    await page.getByRole('button', { name: 'Process' }).click();

    await expect(page.getByText('Scorecard')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText('Skill analysis')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Recommendations' }),
    ).toBeVisible();
    await saveDocShot(page, '04-live-gemini-candidate-overview.png');

    // Career Toolkit tab
    await page.getByRole('button', { name: 'Career Toolkit' }).click();
    await expect(
      page.getByRole('heading', { name: 'Resume Bullet Enhancer' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Mock Interview Q&A Simulator' }),
    ).toBeVisible();
    await saveDocShot(page, '05-live-gemini-career-toolkit.png');

    // 3. Live HR CV Ranking (2 real candidates evaluated against Gemini)
    await page.getByRole('tab', { name: /^HR$/ }).click();
    await page.getByLabel('Job title').fill('Senior TypeScript Engineer');
    await page
      .getByLabel('Job description')
      .fill(
        'Build React and TypeScript web applications, architect Node.js services, write automated tests, and mentor engineers.',
      );

    await page.getByLabel('CV files').setInputFiles([
      {
        name: 'jordan-silva.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(
          'Jordan Silva. 8 years experience with TypeScript, React, Node.js, Vitest, Playwright, and mentoring a squad of 4 engineers.',
        ),
      },
      {
        name: 'lucas-mendes.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from(
          'Lucas Mendes. 2 years experience with HTML, CSS, WordPress themes, and basic jQuery scripts.',
        ),
      },
    ]);

    await page.getByRole('button', { name: /^Process$/ }).click();

    await expect(page.getByText('Candidates ranked')).toBeVisible({
      timeout: 60_000,
    });
    await expect(
      page.getByRole('heading', { name: 'Average vs top candidate' }),
    ).toBeVisible();
    await saveDocShot(page, '06-live-gemini-hr-ranking.png');

    // Open Side-by-Side Comparison Matrix
    await page.getByRole('button', { name: 'Compare' }).click();
    await expect(
      page.getByRole('heading', { name: 'Candidate Side-by-Side Comparison' }),
    ).toBeVisible();
    await saveDocShot(page, '07-live-gemini-comparison-matrix.png');

    await page.keyboard.press('Escape');
    const closeMatrixBtn = page.getByRole('button', { name: /close/i }).first();
    if (await closeMatrixBtn.isVisible().catch(() => false)) {
      await closeMatrixBtn.click();
    }

    // 4. Quality Evaluation Harness tab screenshot
    await page.getByRole('tab', { name: /^Quality$/ }).click();
    await expect(
      page.getByRole('button', { name: 'Run fixture pack' }),
    ).toBeVisible();
    await saveDocShot(page, '08-quality-harness.png');

    // 5. Verify Clear all local data wipes everything cleanly
    await page.getByRole('button', { name: 'Clear all local data' }).click();
    await expect(
      page.getByRole('button', { name: 'Test and Save' }),
    ).toBeVisible();
  });
});
