import {
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  LayoutGrid,
  Loader2,
  Printer,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ChangeEvent,
  DragEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { List } from '@/common/List';
import { MetricBar } from '@/common/MetricBar';
import { ResultPanel } from '@/common/ResultPanel';
import { RubricEditor } from '@/common/RubricEditor';
import { Score } from '@/common/Score';
import { TextArea } from '@/common/TextArea';
import { TextField } from '@/common/TextField';
import {
  AiConfig,
  HrCvInput,
  HrRankingResult,
  RankedCandidate,
} from '@/common/aiTypes';
import { estimatePromptCost, formatEstimatedUsd } from '@/common/costEstimator';
import { DEMO_HR_INPUT, DEMO_HR_RESULT } from '@/common/demoData';
import {
  downloadHrCsvFile,
  downloadInterviewerBrief,
  downloadJsonFile,
} from '@/common/exportResults';
import {
  SUPPORTED_FILE_TYPES,
  extractTextFromFile,
} from '@/common/extractText';
import {
  HrDecision,
  HrDecisionMap,
  HrDecisionStatus,
} from '@/common/hrDecisionsStorage';
import { buildHrMetricsSummary } from '@/common/hrMetricsSummary';
import { useI18n } from '@/common/i18n';
import {
  buildHrCandidateQualitySummary,
  buildHrRankDiffSummary,
} from '@/common/reviewQuality';
import {
  DEFAULT_SCORING_RUBRIC,
  ScoringRubricWeights,
} from '@/common/scoringRubric';
import { CandidateComparisonMatrix } from '@/hr/CandidateComparisonMatrix';
import { HrFunnelChart } from '@/hr/HrFunnelChart';
import { HrScoreHistogram } from '@/hr/HrScoreHistogram';
import { loadHrDecisions, persistHrDecisions } from '@/hr/hrDecisionsGateway';
import { runHrRankingUseCase } from '@/hr/runHrRankingUseCase';
import { isAbortError } from '@/provider/providerUtils';

type HrRankerProps = {
  readonly config: AiConfig | null;
  readonly isDemoMode?: boolean;
};

type FileStatus = HrCvInput & {
  status: 'ready' | 'error';
  error?: string;
};

export function HrRanker({ config, isDemoMode = false }: HrRankerProps) {
  const { locale, t } = useI18n();
  const [jobTitle, setJobTitle] = useState(() =>
    isDemoMode ? DEMO_HR_INPUT.jobTitle : '',
  );
  const [jobDescription, setJobDescription] = useState(() =>
    isDemoMode ? DEMO_HR_INPUT.jobDescription : '',
  );
  const [files, setFiles] = useState<FileStatus[]>(() =>
    isDemoMode
      ? DEMO_HR_INPUT.cvs.map(cv => ({ ...cv, status: 'ready' as const }))
      : [],
  );
  const [result, setResult] = useState<HrRankingResult | null>(null);
  const [previousResult, setPreviousResult] = useState<HrRankingResult | null>(
    null,
  );
  const [rawCvById, setRawCvById] = useState<Record<string, string>>({});
  const [decisions, setDecisions] = useState<HrDecisionMap>(() =>
    loadHrDecisions(),
  );
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFormCollapsed, setIsFormCollapsed] = useState(false);
  const [isMatrixOpen, setIsMatrixOpen] = useState(false);
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);
  const [rubric, setRubric] = useState<ScoringRubricWeights>({
    ...DEFAULT_SCORING_RUBRIC,
  });
  const [blindMode, setBlindMode] = useState(false);
  const [revealIdentities, setRevealIdentities] = useState(false);
  const [realFilenamesById, setRealFilenamesById] = useState<
    Record<string, string>
  >({});

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      abortControllerRef.current?.abort();
    },
    [],
  );

  let resultStatus: 'loading' | 'ready' | 'empty' = 'empty';
  if (isProcessing) {
    resultStatus = 'loading';
  } else if (result) {
    resultStatus = 'ready';
  }

  const updateDecision = (
    candidateId: string,
    patch: Partial<Omit<HrDecision, 'candidateId' | 'updatedAt'>>,
  ) => {
    setDecisions(current => {
      const existing = current[candidateId];
      const next: HrDecision = {
        candidateId,
        status: patch.status ?? existing?.status ?? 'hold',
        note: patch.note ?? existing?.note ?? '',
        tags: patch.tags ?? existing?.tags ?? [],
        updatedAt: new Date().toISOString(),
      };

      const merged = {
        ...current,
        [candidateId]: next,
      };

      persistHrDecisions(merged);
      return merged;
    });
  };

  const processSelectedFiles = async (selectedFiles: File[]) => {
    if (selectedFiles.length === 0) {
      return;
    }

    setIsExtracting(true);
    setError(null);

    const extracted = await Promise.all(
      selectedFiles.map(async file => {
        const id = crypto.randomUUID();

        try {
          return {
            id,
            filename: file.name,
            text: await extractTextFromFile(file),
            status: 'ready' as const,
          };
        } catch (extractError) {
          return {
            id,
            filename: file.name,
            text: '',
            status: 'error' as const,
            error:
              extractError instanceof Error
                ? extractError.message
                : t('hr.extractError'),
          };
        }
      }),
    );

    setFiles(prev => [...prev, ...extracted]);
    setIsExtracting(false);
  };

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    await processSelectedFiles(selectedFiles);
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
    const dropped = Array.from(event.dataTransfer.files ?? []);
    await processSelectedFiles(dropped);
  };

  const handleLoadSample = () => {
    setJobTitle(DEMO_HR_INPUT.jobTitle);
    setJobDescription(DEMO_HR_INPUT.jobDescription);
    setFiles(
      DEMO_HR_INPUT.cvs.map(cv => ({ ...cv, status: 'ready' as const })),
    );
    setError(null);
  };

  const handleCancelProcessing = () => {
    abortControllerRef.current?.abort();
    setIsProcessing(false);
    setProcessingLabel(null);
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const clearFiles = () => {
    setFiles([]);
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const validFiles = files.filter(
      file => file.status === 'ready' && file.text,
    );

    if (!jobTitle.trim() || !jobDescription.trim() || validFiles.length === 0) {
      setError(t('hr.validation'));
      return;
    }

    if (isDemoMode || !config) {
      setRawCvById(
        validFiles.reduce(
          (acc, file) => ({ ...acc, [file.id]: file.text }),
          {},
        ),
      );
      setRealFilenamesById(
        validFiles.reduce(
          (acc, file) => ({ ...acc, [file.id]: file.filename }),
          {},
        ),
      );
      setRevealIdentities(!blindMode);
      setPreviousResult(result);
      setResult(DEMO_HR_RESULT);
      setIsFormCollapsed(true);
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsProcessing(true);
    setProcessingLabel(t('hr.processing'));

    try {
      const { ranking } = await runHrRankingUseCase({
        config,
        jobTitle,
        jobDescription,
        cvs: validFiles.map(f => ({
          id: f.id,
          filename: f.filename,
          text: f.text,
        })),
        outputLocale: locale,
        rubric,
        blindMode,
        onProgress: (index, total) => {
          setProcessingLabel(t('hr.batchProcessing', { index, total }));
        },
        signal: controller.signal,
      });

      setRawCvById(
        validFiles.reduce(
          (acc, file) => ({ ...acc, [file.id]: file.text }),
          {},
        ),
      );
      setRealFilenamesById(
        validFiles.reduce(
          (acc, file) => ({ ...acc, [file.id]: file.filename }),
          {},
        ),
      );
      setRevealIdentities(!blindMode);

      setPreviousResult(result);
      setResult(ranking);
      setIsFormCollapsed(true);
    } catch (processError) {
      if (isAbortError(processError)) return;

      setError(
        processError instanceof Error
          ? processError.message
          : t('hr.processError'),
      );
    } finally {
      setIsProcessing(false);
      setProcessingLabel(null);
    }
  };

  const metrics = useMemo(() => {
    if (!result) return null;
    return buildHrMetricsSummary(result);
  }, [result]);

  const rankDiff = useMemo(() => {
    if (!previousResult || !result) return null;
    return buildHrRankDiffSummary(previousResult, result);
  }, [previousResult, result]);

  const batchCostLabel = useMemo(() => {
    const ready = files.filter(file => file.status === 'ready' && file.text);
    if (!config || ready.length === 0) return null;
    return formatEstimatedUsd(
      estimatePromptCost({
        provider: config.provider,
        model: config.model,
        prompts: ready.map(
          file => `${jobTitle}\n${jobDescription}\n${file.text}`,
        ),
      }),
    );
  }, [config, files, jobDescription, jobTitle]);

  const displayedCandidates = useMemo(() => {
    if (!result) return [];
    return result.candidates.map((candidate, index) => {
      if (blindMode && !revealIdentities) {
        return {
          ...candidate,
          detectedName: `Candidate #${index + 1}`,
          filename: `candidate-${index + 1}.txt`,
        };
      }
      return {
        ...candidate,
        filename: realFilenamesById[candidate.id] ?? candidate.filename,
      };
    });
  }, [blindMode, realFilenamesById, result, revealIdentities]);

  return (
    <div className='tool-stack'>
      <div className='tool-panel overflow-hidden'>
        <button
          type='button'
          onClick={() => setIsFormCollapsed(!isFormCollapsed)}
          className='flex w-full items-center justify-between'
        >
          <div className='text-left'>
            <p className='eyebrow'>{t('hr.eyebrow')}</p>
            <h2 className='panel-title'>{t('hr.title')}</h2>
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
                {t('hr.description')}
              </p>
              <button
                type='button'
                onClick={handleLoadSample}
                className='status-button touch-target text-xs'
              >
                {t('hr.loadSample')}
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
                <label className='field-label' htmlFor='hr-files'>
                  {t('hr.upload')}
                </label>
              </div>
              <input
                id='hr-files'
                multiple
                className='file-input'
                type='file'
                accept={SUPPORTED_FILE_TYPES}
                onChange={handleFiles}
                disabled={isExtracting}
              />
              <p className='text-xs leading-5 text-slate-500'>
                {t('hr.uploadHint')} {t('hr.dropzoneHint')}
              </p>
            </div>

            {files.length > 0 && (
              <div className='rounded-2xl border border-slate-200 bg-slate-50 p-2'>
                <div className='flex items-center justify-between px-1'>
                  <p className='text-[10px] font-bold uppercase tracking-wide text-slate-500'>
                    {isExtracting ? t('hr.extracting') : t('hr.ready')}
                  </p>
                  {!isExtracting && (
                    <button
                      type='button'
                      onClick={clearFiles}
                      className='text-[10px] font-bold text-rose-600 hover:text-rose-800 uppercase transition-colors'
                    >
                      {t('provider.status.clear')}
                    </button>
                  )}
                </div>
                <ul className='mt-2 max-h-40 overflow-y-auto space-y-1'>
                  {files.map(file => (
                    <li
                      key={file.id}
                      className='flex items-center justify-between text-sm group'
                    >
                      <div className='flex items-center gap-2 truncate'>
                        {file.status === 'ready' ? (
                          <span className='flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[8px] text-emerald-700'>
                            ✓
                          </span>
                        ) : (
                          <span
                            title={file.error}
                            className='flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full bg-rose-100 text-[8px] text-rose-700'
                          >
                            !
                          </span>
                        )}
                        <span className='truncate font-medium text-slate-700'>
                          {file.filename}
                        </span>
                      </div>
                      {!isExtracting && (
                        <button
                          type='button'
                          onClick={() => removeFile(file.id)}
                          className='p-1 text-slate-400 hover:text-rose-600 transition-colors opacity-0 group-hover:opacity-100 touch-target'
                          title='Remove file'
                        >
                          <Trash2 className='h-3.5 w-3.5' />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <RubricEditor value={rubric} onChange={setRubric} />

            <label className='flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700'>
              <input
                type='checkbox'
                checked={blindMode}
                onChange={event => setBlindMode(event.target.checked)}
                className='mt-0.5 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500'
              />
              <span>
                <span className='block font-bold text-slate-900'>
                  {t('hr.blindMode.label')}
                </span>
                {t('hr.blindMode.help')}
              </span>
            </label>

            {error && <p className='error-message'>{error}</p>}

            <div className='mt-2 flex flex-wrap gap-2'>
              <button
                className='submit-button touch-target group flex-1'
                type='submit'
                disabled={isProcessing || isExtracting || files.length === 0}
              >
                {isProcessing ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  <Sparkles className='h-4 w-4' />
                )}
                {isProcessing ? t('hr.processing') : t('hr.process')}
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
            </div>
            <p className='text-xs leading-5 text-slate-500'>
              {t('hr.processHint')}
              {batchCostLabel
                ? ` ${t('candidate.estimatedCost', { cost: batchCostLabel })}`
                : ''}
            </p>
          </form>
        )}
      </div>

      <ResultPanel
        title={t('hr.resultTitle')}
        empty={t('hr.resultEmpty')}
        status={resultStatus}
        statusMessage={processingLabel ?? t('result.ready')}
      >
        {result && metrics && (
          <div className='animate-fade-in space-y-2'>
            {/* Dashboard metrics */}
            <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
              <MetricCard
                label={t('hr.dashboard.count')}
                value={metrics.totalCandidates}
              />
              <MetricCard
                label={t('hr.dashboard.average')}
                value={metrics.averageScore.toFixed(1)}
              />
              <MetricCard
                label={t('hr.dashboard.max')}
                value={metrics.topScore.toFixed(1)}
              />
              <MetricCard
                label={t('hr.dashboard.yesRate')}
                value={`${metrics.yesOrBetterRate.toFixed(0)}%`}
              />
            </div>

            {rankDiff && (
              <div className='rounded-3xl border border-slate-200 bg-emerald-50 p-3 shadow-sm'>
                <p className='text-xs font-bold uppercase tracking-wide text-emerald-800'>
                  {t('quality.rankStability')}
                </p>
                <div className='mt-2 flex items-baseline gap-4'>
                  <div>
                    <p className='text-2xl font-black text-slate-950'>
                      {rankDiff.rankSwapCount}
                    </p>
                    <p className='text-[10px] font-bold text-emerald-700 uppercase'>
                      {t('quality.rankSwaps')}
                    </p>
                  </div>
                  <div className='h-8 w-px bg-emerald-200' />
                  <div>
                    <p className='text-2xl font-black text-slate-950'>
                      {rankDiff.averageDelta > 0 ? '+' : ''}
                      {rankDiff.averageDelta}
                    </p>
                    <p className='text-[10px] font-bold text-emerald-700 uppercase'>
                      {t('quality.avgDelta')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className='grid gap-2 lg:grid-cols-2'>
              <div className='space-y-2'>
                <HrFunnelChart result={result} />
                <HrScoreHistogram result={result} />
              </div>

              <div className='rounded-3xl border border-dashed border-slate-300 bg-white p-3 shadow-sm'>
                <h3 className='text-xs font-bold uppercase tracking-wide text-slate-700'>
                  {t('hr.dashboard.comparison')}
                </h3>
                <div className='mt-2 space-y-2'>
                  <MetricBar
                    label={t('hr.dashboard.average')}
                    value={metrics.averageScore}
                  />
                  <MetricBar
                    label={t('hr.dashboard.topCandidate')}
                    value={metrics.topScore}
                  />
                </div>
                <p className='mt-2 text-[10px] leading-4 text-slate-500'>
                  {t('hr.dashboard.comparisonHint')}
                </p>
              </div>
            </div>

            <div className='flex flex-wrap items-center justify-between gap-2'>
              <div className='flex items-center gap-2'>
                <h3 className='text-lg font-black text-slate-950'>
                  {t('hr.rankList')}
                </h3>
                {blindMode ? (
                  <span className='rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-bold text-cyan-800'>
                    {t('hr.blindMode.badge')}
                  </span>
                ) : null}
              </div>
              <div className='flex flex-wrap gap-2 no-print'>
                {blindMode ? (
                  <button
                    className='status-button touch-target text-xs'
                    type='button'
                    onClick={() => setRevealIdentities(prev => !prev)}
                  >
                    {revealIdentities ? (
                      <EyeOff className='h-3.5 w-3.5' />
                    ) : (
                      <Eye className='h-3.5 w-3.5' />
                    )}
                    {revealIdentities
                      ? t('hr.blindMode.hide')
                      : t('hr.blindMode.reveal')}
                  </button>
                ) : null}
                <button
                  className='status-button touch-target text-xs'
                  type='button'
                  onClick={() => setIsMatrixOpen(true)}
                >
                  <LayoutGrid className='h-3 w-3' />
                  {t('hr.matrix.action')}
                </button>

                {isMatrixOpen && (
                  <CandidateComparisonMatrix
                    candidates={displayedCandidates.map(c => ({
                      candidate: c,
                      cvText: rawCvById[c.id] || '',
                    }))}
                    onClose={() => setIsMatrixOpen(false)}
                  />
                )}
                <button
                  className='status-button touch-target text-xs'
                  type='button'
                  onClick={() => downloadJsonFile('hr-ranking', result)}
                >
                  <Download className='h-3 w-3' />
                  {t('export.json')}
                </button>
                <button
                  className='status-button touch-target text-xs'
                  type='button'
                  onClick={() => downloadHrCsvFile(result, metrics)}
                >
                  <Download className='h-3 w-3' />
                  {t('export.csv')}
                </button>
                <button
                  className='status-button touch-target text-xs'
                  type='button'
                  onClick={() => window.print()}
                >
                  <Printer className='h-3 w-3' />
                  {t('export.print')}
                </button>
              </div>
            </div>

            <div className='space-y-2'>
              {displayedCandidates.map(candidate => (
                <HrCandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  cvText={rawCvById[candidate.id]}
                  decision={decisions[candidate.id]}
                  onDecisionChange={patch =>
                    updateDecision(candidate.id, patch)
                  }
                />
              ))}
            </div>
          </div>
        )}
      </ResultPanel>
    </div>
  );
}

function MetricCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <article className='rounded-2xl border border-slate-200 bg-white p-3 shadow-sm'>
      <p className='text-[10px] font-bold uppercase tracking-wider text-slate-500'>
        {label}
      </p>
      <p className='mt-1 text-xl font-black text-slate-950'>{value}</p>
    </article>
  );
}

function HrCandidateCard({
  candidate,
  cvText = '',
  decision,
  onDecisionChange,
}: {
  candidate: RankedCandidate;
  cvText?: string;
  decision?: HrDecision;
  onDecisionChange: (patch: Partial<HrDecision>) => void;
}) {
  const { t } = useI18n();
  const [isExpanded, setIsExpanded] = useState(false);

  const quality = useMemo(
    () => buildHrCandidateQualitySummary(cvText || '', candidate.strengths),
    [cvText, candidate.strengths],
  );

  return (
    <article className='rounded-3xl border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='flex-1 min-w-[200px]'>
          <div className='flex items-center gap-2'>
            <h4 className='text-lg font-black text-slate-950'>
              {candidate.detectedName || candidate.filename}
            </h4>
            <span className='rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600'>
              {candidate.filename}
            </span>
          </div>
          <p className='mt-2 text-sm leading-6 text-slate-700'>
            {candidate.justification}
          </p>
        </div>
        <div className='flex items-center gap-3'>
          <Score value={candidate.score} />
          <div className='text-right'>
            <p className='text-[10px] font-bold uppercase tracking-wider text-slate-500'>
              {t('hr.recommendation')}
            </p>
            <p className='text-sm font-black text-slate-950 uppercase'>
              {t(`hr.recommendation.${candidate.interviewRecommendation}`)}
            </p>
          </div>
        </div>
      </div>

      <div className='mt-2 flex flex-wrap gap-2 no-print'>
        <button
          type='button'
          className='status-button touch-target'
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
        >
          {isExpanded ? (
            <ChevronUp className='h-4 w-4' />
          ) : (
            <ChevronDown className='h-4 w-4' />
          )}
          {isExpanded
            ? t('hr.candidate.hideDetails')
            : t('hr.candidate.showDetails')}
        </button>
        <div className='h-8 w-px bg-slate-200' />
        <DecisionToggles
          status={decision?.status || 'hold'}
          onChange={status => onDecisionChange({ status })}
        />
        <button
          className='status-button touch-target'
          onClick={() => downloadInterviewerBrief(candidate)}
        >
          <Download className='h-3 w-3' />
          {t('export.text')}
        </button>
      </div>

      {isExpanded && (
        <div className='mt-2 space-y-2 border-t border-slate-100 pt-2 animate-fade-in'>
          <div className='grid gap-2 lg:grid-cols-2'>
            <List
              title={t('candidate.list.strengths')}
              items={candidate.strengths}
            />
            <List
              title={t('candidate.list.concerns')}
              items={candidate.concerns}
            />
          </div>

          <div className='rounded-2xl border border-slate-200 bg-slate-50 p-3'>
            <p className='text-xs font-bold uppercase tracking-wide text-slate-500'>
              {t('candidate.metric.evidenceCoverage')}
            </p>
            <div className='mt-2 grid gap-2 sm:grid-cols-2'>
              <MetricBar
                label={t('candidate.metric.evidenceCoverage')}
                value={quality.confidenceScore / 10}
              />
              <div className='text-right'>
                <p className='text-xl font-black text-slate-950'>
                  {quality.confidenceScore}%
                </p>
                <p className='text-[10px] font-bold uppercase text-slate-500'>
                  Confidence
                </p>
              </div>
            </div>
          </div>

          <List
            title={t('hr.list.interviewQuestions')}
            items={candidate.interviewQuestions}
          />

          <TextArea
            label='Decision notes'
            value={decision?.note || ''}
            onChange={note => onDecisionChange({ note })}
            placeholder='Add reasoning, internal tags, or next steps...'
            rows={3}
          />
        </div>
      )}
    </article>
  );
}

function DecisionToggles({
  status,
  onChange,
}: {
  status: HrDecisionStatus;
  onChange: (status: HrDecisionStatus) => void;
}) {
  const options: Array<{ id: HrDecisionStatus; label: string; color: string }> =
    [
      { id: 'shortlist', label: 'Shortlist', color: 'bg-emerald-500' },
      { id: 'hold', label: 'Hold', color: 'bg-amber-500' },
      { id: 'reject', label: 'Reject', color: 'bg-rose-500' },
    ];

  return (
    <div className='flex gap-1 rounded-2xl bg-slate-100 p-1'>
      {options.map(opt => (
        <button
          key={opt.id}
          type='button'
          onClick={() => onChange(opt.id)}
          className={[
            'rounded-xl px-3 py-1 text-[10px] font-bold uppercase transition-all',
            status === opt.id
              ? `${opt.color} text-white shadow-sm`
              : 'text-slate-500 hover:text-slate-700',
          ].join(' ')}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
