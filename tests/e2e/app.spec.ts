import fs from 'node:fs';
import path from 'node:path';

import { expect, test } from '@playwright/test';

const EVIDENCE_DIR = 'tests/e2e/evidence';
const DOCS_SCREENSHOTS_DIR = 'docs/screenshots';
const CAPTURE_DOCS = process.env.E2E_DOCS_SCREENSHOTS === '1';

fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
if (CAPTURE_DOCS) {
  fs.mkdirSync(DOCS_SCREENSHOTS_DIR, { recursive: true });
}

const saveDocShot = async (
  page: import('@playwright/test').Page,
  filename: string,
) => {
  if (!CAPTURE_DOCS) return;
  await page.screenshot({
    path: path.join(DOCS_SCREENSHOTS_DIR, filename),
    fullPage: true,
  });
};

test.describe('Curriculum Tools', () => {
  test('loads provider setup, lists modern providers, and switches locale', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    await expect(
      page.getByRole('heading', { name: 'Curriculum Tools' }),
    ).toBeVisible();

    const providerSelect = page.getByLabel('Provider');
    await expect(providerSelect).toContainText('OpenAI (GPT)');
    await expect(providerSelect).toContainText('Google Gemini');
    await expect(providerSelect).toContainText('Anthropic Claude');
    await expect(providerSelect).toContainText('Amazon Bedrock');
    await expect(providerSelect).toContainText('DeepSeek');
    await expect(providerSelect).toContainText('OpenAI-Compatible / Local');

    await page.screenshot({
      path: path.join(EVIDENCE_DIR, '01_homepage.png'),
      fullPage: true,
    });
    await saveDocShot(page, '01-provider-setup.png');

    await page.getByLabel('Language').selectOption('pt-BR');
    await expect(
      page.getByRole('button', { name: 'Testar e Salvar' }),
    ).toBeVisible();
    await saveDocShot(page, '02-provider-setup-pt-br.png');
  });

  test('runs Demo Mode candidate review, HR ranking, and mobile viewport check', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');

    await page.getByRole('button', { name: 'Try Demo Mode' }).click();
    await expect(page.getByText('Demo mode active')).toBeVisible();
    await expect(page.getByText(/Instant ATS Readiness Check/i)).toBeVisible();
    await saveDocShot(page, '03-demo-mode-workspace.png');

    // Verify Prompt Preview modal
    await page.getByRole('button', { name: 'Preview prompt' }).click();
    await expect(
      page.getByRole('dialog', { name: 'Outbound prompt preview' }),
    ).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Process' }).click();
    await expect(page.getByText('8.7', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Export Markdown' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Print / Save PDF' }),
    ).toBeVisible();

    // Verify Dark Mode toggle and capture dark-mode screenshot
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(300);
    await saveDocShot(page, '10-dark-mode-workspace.png');
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.waitForTimeout(300);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText('8.7', { exact: true })).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(hasHorizontalOverflow).toBe(false);
    await saveDocShot(page, '09-mobile-candidate-review.png');

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole('tab', { name: /^HR$/ }).click();
    await page.getByLabel(/Blind screening mode/i).check();
    await page.getByRole('button', { name: /^Process$/ }).click();
    await expect(
      page.getByRole('heading', { name: 'Candidate #1' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Reveal identities' }).click();
    await expect(
      page.getByRole('heading', { name: 'Jordan Silva' }),
    ).toBeVisible();
  });

  test('connects mocked OpenAI provider with memory-only storage and clears data', async ({
    page,
  }) => {
    await page.route('https://api.openai.com/v1/responses', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ output_text: 'hello' }),
      });
    });

    await page.goto('/');
    await page.getByLabel('API key', { exact: true }).fill('sk-e2e-test-key');
    await page.getByRole('button', { name: 'Test and Save' }).click();

    await expect(
      page.getByRole('heading', { name: 'AI tools for candidates and HR' }),
    ).toBeVisible();

    const storedLocal = await page.evaluate(() =>
      window.localStorage.getItem('curriculum-tools.aiConfig.v1'),
    );
    expect(storedLocal).toBeNull();

    await page.getByRole('button', { name: 'Clear all local data' }).click();
    await expect(
      page.getByRole('button', { name: 'Test and Save' }),
    ).toBeVisible();
  });
});
