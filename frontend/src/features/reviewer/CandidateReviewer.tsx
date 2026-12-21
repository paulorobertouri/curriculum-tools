import {
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ChangeEvent,
  DragEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { AtsCheckPanel } from '@/common/AtsCheckPanel';
import { List } from '@/common/List';
import { LongTextBlock } from '@/common/LongTextBlock';
import { MetricBar } from '@/common/MetricBar';
import { PromptPreviewModal } from '@/common/PromptPreviewModal';
import { ResultPanel } from '@/common/ResultPanel';
import { RubricEditor } from '@/common/RubricEditor';
import { Score } from '@/common/Score';
import { TextArea } from '@/common/TextArea';
import { TextField } from '@/common/TextField';
import { AiConfig, CandidateReview } from '@/common/aiTypes';
import { estimatePromptCost, formatEstimatedUsd } from '@/common/costEstimator';
import { DEMO_CANDIDATE_INPUT, DEMO_CANDIDATE_REVIEW } from '@/common/demoData';
import {
  downloadCandidateMarkdownFile,
  downloadCandidateTextFile,
  downloadJsonFile,
} from '@/common/exportResults';
import {
  SUPPORTED_FILE_TYPES,
  extractTextFromFile,
} from '@/common/extractText';
import { useI18n } from '@/common/i18n';
import {
  CandidateReviewHistoryEntry,
  readReviewHistory,
  saveReviewHistoryEntry,
} from '@/common/reviewHistoryStorage';
import {
  CandidateQualitySummary,
  buildCandidateQualitySummary,
} from '@/common/reviewQuality';
import {
  DEFAULT_SCORING_RUBRIC,
  ScoringRubricWeights,
} from '@/common/scoringRubric';
import { analyzeSkillGap } from '@/common/skillGapAnalysis';
import { CandidateScorecard } from '@/features/reviewer/CandidateScorecard';
import { InterviewSimulator } from '@/features/reviewer/InterviewSimulator';
import { ResumeBulletPlayground } from '@/features/reviewer/ResumeBulletPlayground';
import { SkillGapPanel } from '@/features/reviewer/SkillGapPanel';
import {
  isCandidateCvDraftSaved,
  loadCandidateCvDraft,
  persistCandidateCvDraft,
  removeCandidateCvDraft,
  toggleCandidateCvDraftPersistence,
} from '@/features/reviewer/candidateDraftGateway';
import {
  runCandidateReviewUseCase,
  runCandidateToolkitUseCase,
} from '@/features/reviewer/runCandidateReviewUseCase';
import { buildCandidatePrompt } from '@/prompts/candidatePrompt';
import {
  isPromptRedactionEnabled,
  sanitizePromptForProvider,
} from '@/provider/providerUtils';
import { isAbortError } from '@/provider/providerUtils';

type CandidateReviewerProps = {
  readonly config: AiConfig | null;
  readonly isDemoMode?: boolean;
};

export function CandidateReviewer({
  config,
  isDemoMode = false,
}: CandidateReviewerProps) {
  const { locale, t } = useI18n();
  const [jobTitle, setJobTitle] = useState(() =>
    isDemoMode ? DEMO_CANDIDATE_INPUT.jobTitle : '',
  );
  const [jobDescription, setJobDescription] = useState(() =>
    isDemoMode ? DEMO_CANDIDATE_INPUT.jobDescription : '',
  );
  const [cvText, setCvText] = useState(() =>
    isDemoMode ? DEMO_CANDIDATE_INPUT.cvText : loadCandidateCvDraft(),
  );
  const [persistDraft, setPersistDraft] = useState(() =>
    isCandidateCvDraftSaved(),
  );
  const [fileStatus, setFileStatus] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<CandidateReview | null>(null);
  const [previousResult, setPreviousResult] = useState<CandidateReview | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFormCollapsed, setIsFormCollapsed] = useState(false);
  const [includeToolkit, setIncludeToolkit] = useState(true);
  const [rubric, setRubric] = useState<ScoringRubricWeights>({
    ...DEFAULT_SCORING_RUBRIC,
  });
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [isGeneratingToolkit, setIsGeneratingToolkit] = useState(false);
  const [history, setHistory] = useState<CandidateReviewHistoryEntry[]>(() =>
    readReviewHistory(),
  );
  const [activeTab, setActiveTab] = useState<'overview' | 'toolkit'>(
    'overview',
  );

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      abortControllerRef.current?.abort();
    },
    [],
  );

  const processSelectedFile = async (file: File) => {
    setError(null);
    setFileStatus(t('candidate.extracting', { filename: file.name }));

    try {
      const text = await extractTextFromFile(file);
      setCvText(text);
      persistCandidateCvDraft(text);
      setFileStatus(t('candidate.ready', { filename: file.name }));
    } catch (extractError) {
      setFileStatus(null);
      setError(
        extractError instanceof Error
          ? extractError.message
          : t('candidate.extractError'),
      );
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    await processSelectedFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await processSelectedFile(file);
    }
  };

  const handleTogglePersistDraft = (enabled: boolean) => {
    setPersistDraft(enabled);
    toggleCandidateCvDraftPersistence(enabled, cvText);
  };

  const handleClearDraft = () => {
    setCvText('');
    setFileStatus(null);
    removeCandidateCvDraft();
  };

  const handleLoadSample = () => {
    setJobTitle(DEMO_CANDIDATE_INPUT.jobTitle);
    setJobDescription(DEMO_CANDIDATE_INPUT.jobDescription);
    setCvText(DEMO_CANDIDATE_INPUT.cvText);
    setError(null);
    setFileStatus(null);
  };

  const handleCancelProcessing = () => {
    abortControllerRef.current?.abort();
    setIsProcessing(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!jobTitle.trim() || !jobDescription.trim() || !cvText.trim()) {
      setError(t('candidate.validation'));
      return;
    }

    if (isDemoMode || !config) {
      setPreviousResult(result);
      setResult(DEMO_CANDIDATE_REVIEW);
      setIsFormCollapsed(true);
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsProcessing(true);

    try {
      const { review } = await runCandidateReviewUseCase(
        config,
        {
          jobTitle,
          jobDescription,
          cvText,
          outputLocale: locale,
          includeToolkit,
          rubric,
        },
        controller.signal,
      );
      setPreviousResult(result);
      setResult(review);
      setIsFormCollapsed(true);
      setHistory(
        saveReviewHistoryEntry({
          id: crypto.randomUUID(),
          jobTitle,
          jobDescription,
          cvText,
          providerLabel: config.provider,
          model: config.model,
          savedAt: new Date().toISOString(),
          review,
        }),
      );
    } catch (processError) {
      if (isAbortError(processError)) return;

      setError(
        processError instanceof Error
          ? processError.message
          : t('candidate.processError'),
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const quality = useMemo(
    () => (result ? buildCandidateQualitySummary(cvText, result) : null),
    [result, cvText],
  );

  const skillGap = useMemo(
    () => analyzeSkillGap(jobDescription, cvText),
    [jobDescription, cvText],
  );

  const scoreDelta =
    result && previousResult ? result.score - previousResult.score : 0;

  const outboundPrompt = useMemo(() => {
    const raw = buildCandidatePrompt({
      jobTitle,
      jobDescription,
      cvText,
      outputLocale: locale,
      includeToolkit: false,
      rubric,
    });
    return sanitizePromptForProvider(
      raw,
      config ? isPromptRedactionEnabled(config) : true,
    );
  }, [jobTitle, jobDescription, cvText, locale, rubric, config]);

  const costLabel = useMemo(() => {
    if (!config || !cvText.trim()) return null;
    return formatEstimatedUsd(
      estimatePromptCost({
        provider: config.provider,
        model: config.model,
        prompts: includeToolkit
          ? [outboundPrompt, outboundPrompt]
          : [outboundPrompt],
      }),
    );
  }, [config, cvText, includeToolkit, outboundPrompt]);

  const toolkitMissing =
    !!result && !result.rewrittenCv && result.interviewQa.length === 0;

  const handleGenerateToolkit = async () => {
    if (!config || !result) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsGeneratingToolkit(true);
    setError(null);
    try {
      const toolkit = await runCandidateToolkitUseCase(
        config,
        { jobTitle, jobDescription, cvText, outputLocale: locale, rubric },
        controller.signal,
      );
      setResult(current => (current ? { ...current, ...toolkit } : current));
    } catch (toolkitError) {
      if (isAbortError(toolkitError)) return;
      setError(
        toolkitError instanceof Error
          ? toolkitError.message
          : t('candidate.processError'),
      );
    } finally {
      setIsGeneratingToolkit(false);
    }
  };

  const handleRestoreHistory = (entry: CandidateReviewHistoryEntry) => {
    setJobTitle(entry.jobTitle);
    setJobDescription(entry.jobDescription);
    setCvText(entry.cvText);
    setPreviousResult(result);
    setResult(entry.review);
    setIsFormCollapsed(true);
  };

  return (
    <div className='tool-stack'>
      <div className='tool-panel overflow-hidden'>
        <button
          type='button'
          onClick={() => setIsFormCollapsed(!isFormCollapsed)}
          className='flex w-full items-center justify-between'
        >
          <div className='text-left'>
            <p className='eyebrow'>{t('candidate.eyebrow')}</p>
            <h2 className='panel-title'>{t('candidate.title')}</h2>
          </div>
          <div className='flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200'>
            {isFormCollapsed ? (
              <ChevronDown className='h-5 w-5' />
            ) : (
              <ChevronUp className='h-5 w-5' />
            )}
          </div>
        </button>

        {!isFormCollapsed && (
          <form className='mt-2 grid gap-2' onSubmit={handleSubmit}>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <p className='text-sm leading-6 text-slate-600'>
                {t('candidate.description')}
              </p>
              <button
                type='button'
                onClick={handleLoadSample}
                className='status-button touch-target text-xs'
              >
                {t('candidate.loadSample')}
              </button>
            </div>
            <TextField
              label={t('candidate.jobTitle')}
              value={jobTitle}
              onChange={setJobTitle}
            />
            <TextArea
              label={t('candidate.jobDescription')}
              value={jobDescription}
              onChange={setJobDescription}
              rows={6}
            />
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={[
                'space-y-2 rounded-2xl border-2 border-dashed p-3 transition-colors',
                isDragging
                  ? 'border-cyan-500 bg-cyan-50/70'
                  : 'border-slate-200 bg-slate-50/50',
              ].join(' ')}
            >
              <div className='flex items-center gap-2'>
                <Upload className='h-4 w-4 text-slate-500' />
                <label className='field-label' htmlFor='candidate-file'>
                  {t('candidate.upload')}
                </label>
              </div>
              <input
                id='candidate-file'
                className='file-input'
                type='file'
                accept={SUPPORTED_FILE_TYPES}
                onChange={handleFile}
              />
              <p className='text-xs leading-5 text-slate-500'>
                {t('candidate.uploadHint')} {t('candidate.dropzoneHint')}
              </p>
            </div>
            {fileStatus ? (
              <p className='success-message'>{fileStatus}</p>
            ) : null}
            <TextArea
              label={t('candidate.cvText')}
              value={cvText}
              onChange={value => {
                setCvText(value);
                persistCandidateCvDraft(value);
              }}
              rows={8}
            />

            <div className='flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700'>
              <label className='flex items-center gap-2'>
                <input
                  type='checkbox'
                  checked={persistDraft}
                  onChange={event =>
                    handleTogglePersistDraft(event.target.checked)
                  }
                  className='h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500'
                />
                <span>{t('candidate.draft.persist')}</span>
              </label>
              {cvText ? (
                <button
                  type='button'
                  onClick={handleClearDraft}
                  className='inline-flex items-center gap-1 font-bold text-rose-700 hover:text-rose-900'
                >
                  <Trash2 className='h-3.5 w-3.5' />
                  {t('candidate.draft.clear')}
                </button>
              ) : null}
            </div>

            <AtsCheckPanel cvText={cvText} />
            <RubricEditor value={rubric} onChange={setRubric} />

            <label className='flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700'>
              <input
                type='checkbox'
                checked={includeToolkit}
                onChange={event => setIncludeToolkit(event.target.checked)}
                className='h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500'
              />
              <span>{t('candidate.includeToolkit')}</span>
            </label>

            {error ? <p className='error-message'>{error}</p> : null}

            <div className='mt-2 flex flex-wrap gap-2'>
              <button
                className='submit-button touch-target group flex-1'
                type='submit'
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  <Sparkles className='h-4 w-4' />
                )}
                {isProcessing
                  ? t('candidate.processing')
                  : t('candidate.process')}
              </button>
              {isProcessing ? (
                <button
                  type='button'
                  onClick={handleCancelProcessing}
                  className='status-button touch-target text-rose-700'
                >
                  <X className='h-4 w-4' />
                  {t('common.cancel')}
                </button>
              ) : null}
              <button
                type='button'
                onClick={() => setShowPromptPreview(true)}
                disabled={!cvText.trim()}
                className='status-button touch-target text-xs'
              >
                {t('candidate.previewPrompt')}
              </button>
            </div>
            <p className='text-xs leading-5 text-slate-500'>
              {t('candidate.processHint')}
              {costLabel
                ? ` ${t('candidate.estimatedCost', { cost: costLabel })}`
                : ''}
            </p>
          </form>
        )}
      </div>

      <ResultPanel
        title={t('candidate.resultTitle')}
        empty={t('candidate.resultEmpty')}
        status={isProcessing ? 'loading' : result ? 'ready' : 'empty'}
        statusMessage={
          isProcessing ? t('candidate.processing') : t('result.ready')
        }
      >
        <div className='mb-2 flex gap-2'>
          {[
            { id: 'overview', label: t('candidate.tab.overview') },
            { id: 'toolkit', label: t('candidate.tab.toolkit') },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'overview' | 'toolkit')}
              className={[
                'rounded-xl px-4 py-1.5 text-xs font-bold transition-all touch-target',
                activeTab === tab.id
                  ? 'bg-slate-950 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className='mb-2 flex flex-wrap gap-2'>
          <button
            className='status-button touch-target text-xs'
            type='button'
            onClick={() => downloadJsonFile('candidate-review', result)}
          >
            <Download className='h-3 w-3' />
            {t('export.json')}
          </button>
          <button
            className='status-button touch-target text-xs'
            type='button'
            onClick={() => downloadCandidateTextFile(result!)}
          >
            <Download className='h-3 w-3' />
            {t('export.text')}
          </button>
          <button
            className='status-button touch-target text-xs'
            type='button'
            onClick={() => downloadCandidateMarkdownFile(result!)}
          >
            <Download className='h-3 w-3' />
            {t('export.markdown')}
          </button>
          <button
            className='status-button touch-target text-xs'
            type='button'
            onClick={() => window.print()}
          >
            <Download className='h-3 w-3' />
            {t('export.print')}
          </button>
        </div>

        {activeTab === 'overview' && result && quality && (
          <div className='space-y-2 animate-fade-in'>
            <Score value={result.score} />
            {previousResult ? (
              <div className='rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700'>
                <p className='font-bold text-slate-900'>
                  {t('candidate.rerunDiff')}
                </p>
                <p className='mt-1'>
                  {t('candidate.scoreDelta')}: {scoreDelta >= 0 ? '+' : ''}
                  {scoreDelta.toFixed(1)}
                </p>
                <p>
                  {t('candidate.strengthItems')}:{' '}
                  {previousResult.strengths.length} {'->'}{' '}
                  {result.strengths.length}
                </p>
                <p>
                  {t('candidate.gapItems')}: {previousResult.gaps.length} {'->'}{' '}
                  {result.gaps.length}
                </p>
              </div>
            ) : null}
            <CandidateScorecard
              review={result}
              quality={quality}
              skillGap={skillGap}
            />
            <SkillGapPanel jobDescription={jobDescription} cvText={cvText} />
            <CandidateMetricsChart result={result} quality={quality} />
            <CandidateQualityPanel quality={quality} />
            <p className='text-sm leading-6 text-slate-700'>{result.summary}</p>
            <List
              title={t('candidate.list.strengths')}
              items={result.strengths}
            />
            <List title={t('candidate.list.gaps')} items={result.gaps} />
            <List
              title={t('candidate.list.recommendations')}
              items={result.recommendations}
            />
          </div>
        )}

        {activeTab === 'toolkit' && result && toolkitMissing && (
          <div className='rounded-2xl border border-dashed border-cyan-300 bg-cyan-50/70 p-4 text-sm text-cyan-950'>
            <p className='font-bold'>{t('candidate.toolkit.onDemandTitle')}</p>
            <p className='mt-1'>{t('candidate.toolkit.onDemandHint')}</p>
            <button
              type='button'
              onClick={handleGenerateToolkit}
              disabled={isGeneratingToolkit}
              className='submit-button touch-target mt-3'
            >
              {isGeneratingToolkit ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <Sparkles className='h-4 w-4' />
              )}
              {t('candidate.toolkit.generate')}
            </button>
          </div>
        )}

        {activeTab === 'toolkit' && result && !toolkitMissing && (
          <div className='space-y-2 animate-fade-in'>
            <ResumeBulletPlayground
              originalBullets={result.strengths}
              suggestedBullets={result.rewrittenBullets}
            />
            <InterviewSimulator questions={result.interviewQa} />
            <LongTextBlock
              title={t('candidate.list.rewrittenCv')}
              text={result.rewrittenCv}
            />
            <LongTextBlock
              title={t('candidate.list.coverLetter')}
              text={result.coverLetter}
            />
          </div>
        )}
      </ResultPanel>

      {history.length > 0 ? (
        <section className='tool-panel no-print'>
          <h3 className='text-sm font-black text-slate-950'>
            {t('candidate.history.title')}
          </h3>
          <ul className='mt-2 grid gap-2 sm:grid-cols-2'>
            {history.map(entry => (
              <li
                key={entry.id}
                className='flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs'
              >
                <div className='min-w-0'>
                  <p className='truncate font-bold text-slate-900'>
                    {entry.jobTitle}
                  </p>
                  <p className='text-slate-500'>
                    {entry.review.score.toFixed(1)}/10 · {entry.model} ·{' '}
                    {new Date(entry.savedAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type='button'
                  className='status-button touch-target text-xs'
                  onClick={() => handleRestoreHistory(entry)}
                >
                  {t('candidate.history.restore')}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {showPromptPreview ? (
        <PromptPreviewModal
          prompt={outboundPrompt}
          redactionEnabled={config ? isPromptRedactionEnabled(config) : true}
          onClose={() => setShowPromptPreview(false)}
        />
      ) : null}
    </div>
  );
}

function CandidateMetricsChart({
  result,
  quality,
}: {
  result: CandidateReview;
  quality: CandidateQualitySummary;
}) {
  const { t } = useI18n();

  const strengthsScore = Math.min(10, result.strengths.length * 1.5);
  const gapsScore = Math.max(0, 10 - result.gaps.length * 1.5);
  const recommendationScore = Math.min(10, result.recommendations.length * 2);
  const evidenceCoverage = quality.evidenceCoverageRate / 10;
  const interviewReadiness = Math.min(10, result.interviewQa.length * 1.5);

  return (
    <div className='rounded-3xl border border-slate-200 bg-slate-50 p-3 shadow-sm'>
      <p className='text-sm font-bold text-slate-900'>
        {t('candidate.summaryChart')}
      </p>
      <div className='mt-2 space-y-2'>
        <MetricBar label={t('candidate.metric.overall')} value={result.score} />
        <MetricBar
          label={t('candidate.metric.strengths')}
          value={strengthsScore}
        />
        <MetricBar label={t('candidate.metric.gaps')} value={gapsScore} />
        <MetricBar
          label={t('candidate.metric.recommendations')}
          value={recommendationScore}
        />
        <MetricBar
          label={t('candidate.metric.evidenceCoverage')}
          value={evidenceCoverage}
        />
        <MetricBar
          label={t('candidate.metric.interviewReadiness')}
          value={interviewReadiness}
        />
      </div>
    </div>
  );
}

function CandidateQualityPanel({
  quality,
}: {
  quality: CandidateQualitySummary;
}) {
  const { t } = useI18n();

  return (
    <div className='rounded-3xl border border-slate-200 bg-white p-3 shadow-sm'>
      <p className='text-sm font-bold text-slate-900'>
        {t('candidate.quality.reliabilityChecks')}
      </p>
      <div className='mt-2 space-y-2'>
        <div className='flex items-start gap-2 rounded-2xl bg-slate-50 p-3'>
          <div className='mt-1.5 h-2 w-2 rounded-full bg-cyan-600' />
          <div>
            <p className='text-xs font-bold'>
              {t('candidate.quality.unsupportedGuard')}
            </p>
            <p className='mt-0.5 text-[10px] text-slate-500'>
              {quality.unsupportedClaims.length === 0
                ? t('candidate.quality.allVerified')
                : t('candidate.quality.unsupportedClaims', {
                    count: quality.unsupportedClaims.length,
                  })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
