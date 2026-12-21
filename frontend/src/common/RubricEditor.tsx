import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';

import {
  RUBRIC_PRESETS,
  RubricPresetId,
  ScoringRubricWeights,
  normalizeRubricWeights,
} from '@/common/scoringRubric';

type RubricEditorProps = {
  readonly value: ScoringRubricWeights;
  readonly onChange: (next: ScoringRubricWeights) => void;
};

const PRESET_LABELS: Array<{ id: RubricPresetId; label: string }> = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'technical', label: 'IC / Technical' },
  { id: 'leadership', label: 'Leadership' },
  { id: 'early_career', label: 'Early Career' },
];

const CRITERIA: Array<{
  key: keyof ScoringRubricWeights;
  label: string;
}> = [
  { key: 'skills', label: 'Technical & role skills' },
  { key: 'experience', label: 'Experience & impact' },
  { key: 'leadership', label: 'Leadership & ownership' },
  { key: 'education', label: 'Education & certifications' },
];

export function RubricEditor({ value, onChange }: RubricEditorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const normalized = normalizeRubricWeights(value);

  return (
    <div className='rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs'>
      <button
        type='button'
        onClick={() => setIsOpen(prev => !prev)}
        className='flex w-full items-center justify-between gap-2 text-left font-bold text-slate-800'
        aria-expanded={isOpen}
      >
        <span className='inline-flex items-center gap-2'>
          <SlidersHorizontal className='h-3.5 w-3.5 text-cyan-700' />
          <span>Custom scoring rubric</span>
        </span>
        <span className='font-semibold text-slate-500'>
          Skills {normalized.skills}% · Exp {normalized.experience}% · Lead{' '}
          {normalized.leadership}% · Edu {normalized.education}%
        </span>
      </button>

      {isOpen ? (
        <div className='mt-3 space-y-3 border-t border-slate-200 pt-3'>
          <div className='flex flex-wrap gap-1.5'>
            {PRESET_LABELS.map(preset => (
              <button
                key={preset.id}
                type='button'
                onClick={() => onChange({ ...RUBRIC_PRESETS[preset.id] })}
                className='rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 hover:border-cyan-500 hover:text-cyan-800'
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className='grid gap-2 sm:grid-cols-2'>
            {CRITERIA.map(criterion => (
              <label
                key={criterion.key}
                className='flex flex-col gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2'
              >
                <div className='flex items-center justify-between'>
                  <span className='font-bold text-slate-800'>
                    {criterion.label}
                  </span>
                  <span className='font-black text-cyan-700'>
                    {normalized[criterion.key]}%
                  </span>
                </div>
                <input
                  type='range'
                  min={0}
                  max={100}
                  step={5}
                  value={value[criterion.key]}
                  onChange={event =>
                    onChange({
                      ...value,
                      [criterion.key]: Number(event.target.value),
                    })
                  }
                  className='accent-cyan-600'
                />
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
