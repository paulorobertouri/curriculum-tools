import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useMemo } from 'react';

import { RankedCandidate } from '@/common/aiTypes';
import { useI18n } from '@/common/i18n';
import { buildHrCandidateQualitySummary } from '@/common/reviewQuality';

export type ComparedCandidate = {
  candidate: RankedCandidate;
  cvText: string;
};

export function CandidateComparisonMatrix({
  candidates,
  onClose,
}: {
  candidates: ComparedCandidate[];
  onClose: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const processed = useMemo(() => {
    return candidates.map(c => {
      const claims = [
        c.candidate.justification,
        ...c.candidate.strengths,
        ...c.candidate.concerns,
      ];
      const quality = buildHrCandidateQualitySummary(c.cvText, claims);

      const fit = c.candidate.score;
      const completeness = Math.min(
        10,
        (c.candidate.justification ? 2 : 0) +
          c.candidate.strengths.length * 1.5 +
          c.candidate.concerns.length * 1.5,
      );
      const safety = quality.confidenceScore / 10;
      const interview = Math.min(
        10,
        c.candidate.interviewQuestions.length * 2.5,
      );

      return {
        ...c,
        quality,
        dimensions: { fit, completeness, safety, interview },
      };
    });
  }, [candidates]);

  const colors = [
    {
      text: 'text-cyan-600',
      fill: 'rgba(8, 145, 178, 0.15)',
      stroke: '#0891b2',
      bg: 'bg-cyan-600',
    },
    {
      text: 'text-emerald-600',
      fill: 'rgba(5, 150, 105, 0.15)',
      stroke: '#059669',
      bg: 'bg-emerald-600',
    },
    {
      text: 'text-amber-600',
      fill: 'rgba(217, 119, 6, 0.15)',
      stroke: '#d97706',
      bg: 'bg-amber-600',
    },
  ];

  const cx = 140;
  const cy = 110;
  const radius = 66;

  const getCoordinates = (scores: {
    fit: number;
    completeness: number;
    safety: number;
    interview: number;
  }) => {
    const scale = (score: number) => (score / 10) * radius;
    return [
      { x: cx, y: cy - scale(scores.fit) },
      { x: cx + scale(scores.completeness), y: cy },
      { x: cx, y: cy + scale(scores.safety) },
      { x: cx - scale(scores.interview), y: cy },
    ];
  };

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs'
      role='dialog'
      aria-modal='true'
      aria-label={t('hr.matrix.title')}
    >
      <div className='relative max-h-[90vh] w-full max-w-5xl space-y-3 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl animate-fade-in'>
        <div className='flex items-center justify-between border-b border-slate-100 pb-2'>
          <div>
            <span className='eyebrow'>{t('hr.matrix.eyebrow')}</span>
            <h3 className='mt-1 flex items-center gap-2 text-xl font-bold text-slate-950'>
              {t('hr.matrix.title')}
            </h3>
          </div>
          <button
            type='button'
            aria-label='Close'
            onClick={onClose}
            className='rounded-xl p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 touch-target'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        <div className='grid gap-4 lg:grid-cols-3'>
          <div className='flex flex-col items-center justify-between space-y-3 rounded-2xl border border-slate-200 bg-slate-50/30 p-4'>
            <span className='block text-center text-xs font-bold uppercase tracking-wider text-slate-700'>
              {t('hr.matrix.overlaps')}
            </span>

            <svg
              viewBox='0 0 280 220'
              className='h-auto w-full max-w-[260px]'
              role='img'
              aria-label='Candidate comparison radar chart'
            >
              {[0.25, 0.5, 0.75, 1].map((r, i) => (
                <polygon
                  key={i}
                  points={`${cx},${cy - radius * r} ${cx + radius * r},${cy} ${cx},${cy + radius * r} ${cx - radius * r},${cy}`}
                  fill='none'
                  stroke='#cbd5e1'
                  strokeWidth='0.8'
                />
              ))}

              <line
                x1={cx}
                y1={cy - radius}
                x2={cx}
                y2={cy + radius}
                stroke='#cbd5e1'
                strokeWidth='0.8'
              />
              <line
                x1={cx - radius}
                y1={cy}
                x2={cx + radius}
                y2={cy}
                stroke='#cbd5e1'
                strokeWidth='0.8'
              />

              <text
                x={cx}
                y={cy - radius - 10}
                textAnchor='middle'
                fontSize='9'
                fontWeight='bold'
                fill='#475569'
              >
                {t('scorecard.fit').toUpperCase()}
              </text>
              <text
                x={cx + radius + 8}
                y={cy + 3}
                textAnchor='start'
                fontSize='9'
                fontWeight='bold'
                fill='#475569'
              >
                {t('scorecard.completeness').toUpperCase()}
              </text>
              <text
                x={cx}
                y={cy + radius + 16}
                textAnchor='middle'
                fontSize='9'
                fontWeight='bold'
                fill='#475569'
              >
                {t('scorecard.risk').toUpperCase()}
              </text>
              <text
                x={cx - radius - 8}
                y={cy + 3}
                textAnchor='end'
                fontSize='9'
                fontWeight='bold'
                fill='#475569'
              >
                {t('scorecard.interviewReadiness').toUpperCase()}
              </text>

              {processed.map((c, index) => {
                const color = colors[index % colors.length];
                const coords = getCoordinates(c.dimensions);
                const points = coords.map(p => `${p.x},${p.y}`).join(' ');

                return (
                  <polygon
                    key={c.candidate.id}
                    points={points}
                    fill={color.fill}
                    stroke={color.stroke}
                    strokeWidth='2'
                  />
                );
              })}
            </svg>

            <div className='flex flex-wrap justify-center gap-3 text-xs font-bold'>
              {processed.map((c, index) => {
                const color = colors[index % colors.length];
                const name = c.candidate.detectedName ?? c.candidate.filename;
                return (
                  <div
                    key={c.candidate.id}
                    className='flex items-center gap-1.5'
                  >
                    <span className={`h-2.5 w-2.5 rounded-full ${color.bg}`} />
                    <span className='max-w-[110px] truncate text-slate-800'>
                      {name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className='overflow-x-auto rounded-2xl border border-slate-200 bg-white lg:col-span-2'>
            <table className='w-full border-collapse text-left text-xs'>
              <thead className='border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-500'>
                <tr>
                  <th className='px-4 py-3'>{t('hr.matrix.metrics')}</th>
                  {processed.map((c, index) => {
                    const color = colors[index % colors.length];
                    const name =
                      c.candidate.detectedName ?? c.candidate.filename;
                    return (
                      <th
                        key={c.candidate.id}
                        className={`px-4 py-3 ${color.text}`}
                      >
                        {name}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-100 font-semibold text-slate-800'>
                <tr>
                  <td className='px-4 py-3 font-bold text-slate-900'>
                    {t('hr.matrix.fitScore')}
                  </td>
                  {processed.map(c => (
                    <td
                      key={c.candidate.id}
                      className='px-4 py-3 text-sm font-black'
                    >
                      {c.candidate.score.toFixed(1)}/10
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className='px-4 py-3 font-bold text-slate-900'>
                    {t('hr.recommendation')}
                  </td>
                  {processed.map(c => (
                    <td key={c.candidate.id} className='px-4 py-3 capitalize'>
                      {t(
                        `hr.recommendation.${c.candidate.interviewRecommendation}`,
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className='px-4 py-3 font-bold text-slate-900'>
                    {t('hr.matrix.confidence')}
                  </td>
                  {processed.map(c => (
                    <td key={c.candidate.id} className='px-4 py-3'>
                      {c.quality.confidenceScore}%
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className='px-4 py-3 font-bold text-slate-900'>
                    {t('hr.matrix.readiness')}
                  </td>
                  {processed.map(c => (
                    <td key={c.candidate.id} className='px-4 py-3'>
                      {t('hr.matrix.readinessValue', {
                        count: c.candidate.interviewQuestions.length,
                      })}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className='grid gap-3 border-t border-slate-100 pt-2 sm:grid-cols-2 lg:grid-cols-3'>
          {processed.map((c, index) => {
            const color = colors[index % colors.length];
            const name = c.candidate.detectedName ?? c.candidate.filename;
            return (
              <div
                key={c.candidate.id}
                className='space-y-2 rounded-2xl border border-slate-200 p-3'
              >
                <div className='flex items-center gap-2'>
                  <span className={`h-3 w-3 rounded-full ${color.bg}`} />
                  <span className='truncate text-sm font-bold text-slate-950'>
                    {name}
                  </span>
                </div>

                <div className='space-y-1.5'>
                  <span className='flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500'>
                    <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                    {t('candidate.list.strengths')}
                  </span>
                  <ul className='list-disc space-y-1 pl-4 text-xs font-medium text-slate-600'>
                    {c.candidate.strengths.slice(0, 3).map((item, i) => (
                      <li key={i} className='break-words leading-5'>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className='space-y-1.5'>
                  <span className='flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500'>
                    <AlertTriangle className='h-3.5 w-3.5 text-amber-600' />
                    {t('candidate.list.concerns')}
                  </span>
                  <ul className='list-disc space-y-1 pl-4 text-xs font-medium text-slate-600'>
                    {c.candidate.concerns.slice(0, 3).map((item, i) => (
                      <li key={i} className='break-words leading-5'>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {c.quality.unsupportedClaims.length > 0 && (
                  <div className='flex items-start gap-1.5 rounded-xl border border-rose-100 bg-rose-50/50 p-2.5 text-[10px] font-medium leading-normal text-rose-800'>
                    <AlertTriangle className='mt-0.5 h-4 w-4 flex-shrink-0 text-rose-600' />
                    <div>
                      <p className='font-bold text-rose-950'>
                        {t('hr.matrix.unsupportedTitle')}
                      </p>
                      <p className='mt-0.5'>
                        {t('hr.matrix.unsupportedDescription', {
                          count: c.quality.unsupportedClaims.length,
                        })}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
