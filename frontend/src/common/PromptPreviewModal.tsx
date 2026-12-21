import { Eye, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';

type PromptPreviewModalProps = {
  readonly prompt: string;
  readonly redactionEnabled: boolean;
  readonly onClose: () => void;
};

export function PromptPreviewModal({
  prompt,
  redactionEnabled,
  onClose,
}: PromptPreviewModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const redactionCount = (prompt.match(/\[REDACTED_[A-Z_]+\]/g) ?? []).length;

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs'
      role='dialog'
      aria-modal='true'
      aria-label='Outbound prompt preview'
    >
      <div className='max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl flex flex-col'>
        <div className='flex items-center justify-between border-b border-slate-200 px-5 py-3'>
          <div className='flex items-center gap-2'>
            <Eye className='h-4 w-4 text-cyan-700' />
            <h3 className='text-sm font-black text-slate-950'>
              Outbound Prompt Preview
            </h3>
            <span className='inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800'>
              <ShieldCheck className='h-3.5 w-3.5' />
              {redactionEnabled
                ? `${redactionCount} redaction(s) applied`
                : 'Redaction disabled'}
            </span>
          </div>
          <button
            type='button'
            aria-label='Close prompt preview'
            onClick={onClose}
            className='rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-950 touch-target'
          >
            <X className='h-4 w-4' />
          </button>
        </div>
        <pre className='overflow-auto whitespace-pre-wrap break-words bg-slate-50 p-5 font-mono text-xs leading-5 text-slate-800'>
          {prompt}
        </pre>
      </div>
    </div>
  );
}
