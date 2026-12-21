import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';

import { analyzeAtsReadiness } from '@/common/atsChecker';

export function AtsCheckPanel({ cvText }: { readonly cvText: string }) {
  const report = useMemo(() => analyzeAtsReadiness(cvText), [cvText]);

  if (!cvText.trim()) {
    return null;
  }

  const badgeTone =
    report.score >= 80
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : report.score >= 60
        ? 'border-amber-200 bg-amber-50 text-amber-900'
        : 'border-rose-200 bg-rose-50 text-rose-800';

  return (
    <section className='rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-xs'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <ShieldCheck className='h-4 w-4 text-cyan-700' />
          <span className='font-bold text-slate-900'>
            Instant ATS Readiness Check (Zero-AI)
          </span>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 font-black ${badgeTone}`}
        >
          {report.score}/100 · {report.wordCount} words
        </span>
      </div>
      <ul className='mt-2 grid gap-1.5 sm:grid-cols-2'>
        {report.checks.map(check => (
          <li
            key={check.id}
            className='flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white px-2.5 py-2'
          >
            {check.severity === 'pass' ? (
              <CheckCircle2 className='mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-600' />
            ) : check.severity === 'warning' ? (
              <AlertTriangle className='mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-600' />
            ) : (
              <Info className='mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-cyan-600' />
            )}
            <div>
              <p className='font-bold text-slate-900'>{check.label}</p>
              <p className='text-[11px] leading-4 text-slate-600'>
                {check.detail}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
