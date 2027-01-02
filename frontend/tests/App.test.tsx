import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from '@/app/App';
import { AI_CONFIG_STORAGE_KEY } from '@/common/aiTypes';
import { I18nProvider } from '@/common/i18n';

const successfulOpenAiResponse = {
  ok: true,
  json: async () => ({ output_text: 'hello' }),
} as Response;

const savedConfig = {
  provider: 'openai',
  apiKey: 'sk-test-key',
  model: 'gpt-6-luna',
  savedAt: '2026-12-20T00:00:00.000Z',
  redactSensitiveData: true,
  storageMode: 'local',
};

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  const seedSavedConfig = () => {
    localStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(savedConfig));
  };

  const renderApp = () => {
    return render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    );
  };

  it('shows provider setup when no saved config exists', () => {
    renderApp();

    expect(
      screen.getByRole('heading', { name: 'Curriculum Tools' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Test and Save' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Try Demo Mode' })).toBeVisible();
  });

  it('switches setup copy when language changes', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByLabelText('Language'));
    await user.click(
      screen.getByRole('button', { name: 'Português (Brasil)' }),
    );

    expect(
      screen.getByRole('heading', { name: 'Curriculum Tools' }),
    ).toBeVisible();
    expect(
      screen.getByText(/Conecte OpenAI, Gemini, Claude, Amazon Bedrock/),
    ).toBeVisible();
    await user.click(screen.getByLabelText('Idioma'));
    expect(
      screen.getByRole('button', { name: 'English (US)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Português (Brasil)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Español (México)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Français (Canada)' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Testar e Salvar' }),
    ).toBeVisible();
  });

  it('keeps API key in memory by default when saving a valid provider config', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(successfulOpenAiResponse);

    renderApp();

    await user.selectOptions(screen.getByLabelText('Provider'), 'openai');
    await user.type(screen.getByLabelText('API key'), 'sk-test-key');
    await user.click(screen.getByRole('button', { name: 'Test and Save' }));

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'AI tools for candidates and HR' }),
      ).toBeVisible(),
    );

    expect(localStorage.getItem(AI_CONFIG_STORAGE_KEY)).toBeNull();
    expect(sessionStorage.getItem(AI_CONFIG_STORAGE_KEY)).toBeNull();
  });

  it('persists API key to localStorage only when explicitly opted in', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(successfulOpenAiResponse);

    renderApp();

    await user.selectOptions(screen.getByLabelText('Provider'), 'openai');
    await user.type(screen.getByLabelText('API key'), 'sk-test-key');
    await user.selectOptions(screen.getByLabelText('API key storage'), 'local');
    await user.click(screen.getByRole('button', { name: 'Test and Save' }));

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'AI tools for candidates and HR' }),
      ).toBeVisible(),
    );

    expect(localStorage.getItem(AI_CONFIG_STORAGE_KEY)).toContain(
      'sk-test-key',
    );
  });

  it('allows entering Demo Mode and running offline sample Candidate review', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Try Demo Mode' }));

    expect(await screen.findByText('Demo mode active')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Process' }));

    expect(await screen.findByText('8.7')).toBeVisible();
  });

  it('allows cancelling provider edit and returning to workspace', async () => {
    seedSavedConfig();
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(
      screen.getByRole('heading', { name: 'AI tools for candidates and HR' }),
    ).toBeVisible();
  });

  it('clears all locally stored data from status bar', async () => {
    seedSavedConfig();
    const user = userEvent.setup();
    renderApp();

    await user.click(
      screen.getByRole('button', { name: 'Clear all local data' }),
    );

    expect(localStorage.getItem(AI_CONFIG_STORAGE_KEY)).toBeNull();
    expect(screen.getByRole('button', { name: 'Test and Save' })).toBeVisible();
  });

  it('fetches OpenAI models and updates the model input', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{ id: 'gpt-6-luna' }, { id: 'gpt-6.1-terra' }],
      }),
    } as Response);

    renderApp();

    await user.selectOptions(screen.getByLabelText('Provider'), 'openai');
    await user.type(screen.getByLabelText('API key'), 'sk-test-key');
    await user.click(screen.getByRole('button', { name: 'Fetch models' }));

    await waitFor(() => {
      expect(screen.getByDisplayValue('gpt-6-luna')).toBeVisible();
    });

    expect(await screen.findByText('2 models fetched.')).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.openai.com/v1/models',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('validates key before fetching models for key-required providers', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch');

    renderApp();

    await user.selectOptions(screen.getByLabelText('Provider'), 'openai');
    await user.click(screen.getByRole('button', { name: 'Fetch models' }));

    expect(
      await screen.findByText('Enter an API key and model before testing.'),
    ).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps setup locked when provider test fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Nope' } }),
    } as Response);

    renderApp();

    await user.type(screen.getByLabelText('API key'), 'bad-key');
    await user.click(screen.getByRole('button', { name: 'Test and Save' }));

    expect(
      await screen.findByText('The API key was rejected by the provider.'),
    ).toBeVisible();
    expect(localStorage.getItem(AI_CONFIG_STORAGE_KEY)).toBeNull();
  });

  it('validates and renders Candidate review results', async () => {
    seedSavedConfig();
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          output_text: JSON.stringify({
            score: 8.4,
            summary: 'Strong fit for the role.',
            strengths: ['React delivery'],
            gaps: ['Leadership examples'],
            recommendations: ['Quantify impact'],
            rewrittenBullets: [
              'Improved page performance by 30% in React app.',
            ],
          }),
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          output_text: JSON.stringify({
            rewrittenCv: 'Updated CV content',
            coverLetter: 'Tailored cover letter content',
            interviewQa: [
              {
                question: 'How did you improve delivery cadence?',
                suggestedAnswer:
                  'I introduced release checklists and automation that reduced delays.',
              },
            ],
          }),
        }),
      } as Response);

    renderApp();

    await user.click(screen.getByRole('button', { name: 'Process' }));
    expect(
      await screen.findByText(
        'Add job title, job description, and CV text before processing.',
      ),
    ).toBeVisible();

    await user.type(screen.getByLabelText('Job title'), 'Frontend Engineer');
    await user.type(
      screen.getByLabelText('Job description'),
      'Build React products.',
    );
    await user.type(
      screen.getByLabelText('CV text'),
      'Built and maintained React applications.',
    );
    await user.click(screen.getByRole('button', { name: 'Process' }));

    await waitFor(() => {
      expect(screen.getByText('8.4')).toBeVisible();
    });

    expect(screen.getByText('Strong fit for the role.')).toBeVisible();
    expect(screen.getByText('Scorecard')).toBeVisible();
    expect(screen.getByText('Skill analysis')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Recommendations' }),
    ).toBeVisible();
  });

  it('validates and renders HR ranking results', async () => {
    seedSavedConfig();
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        output_text: JSON.stringify({
          candidates: [
            {
              id: 'candidate-1',
              filename: 'alice.txt',
              detectedName: 'Alice',
              score: 9.2,
              justification: 'Strong leadership and delivery evidence.',
              strengths: ['Team leadership'],
              concerns: ['Limited domain depth'],
              interviewRecommendation: 'strong_yes',
              interviewQuestions: ['Tell us about your mentoring approach.'],
            },
          ],
        }),
      }),
    } as Response);
    renderApp();

    const hrTab = screen.getByRole('tab', { name: /^HR$/ });
    fireEvent.click(hrTab);

    const jobTitleInput = await screen.findByLabelText(/Job title/i);

    await user.type(jobTitleInput, 'Engineering Manager');
    await user.type(
      screen.getByLabelText(/Job description/i),
      'Lead engineering teams and execute roadmap.',
    );

    const fileInput = screen.getByLabelText(/CV files/i);
    const file = new File(['Alice CV experience text'], 'alice.txt', {
      type: 'text/plain',
    });
    await user.upload(fileInput, file);

    fireEvent.click(screen.getByRole('button', { name: /^Process$/ }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Alice' })).toBeVisible();
    });

    expect(screen.getByText('Candidates ranked')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Average vs top candidate' }),
    ).toBeVisible();
  });
});
