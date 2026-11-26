import { useEffect } from 'react';

const STATUS = {
  IDLE: 'bg-slate-100 text-slate-600',
  PENDING: 'bg-amber-100 text-amber-700',
  CONNECTING: 'bg-sky-100 text-sky-700',
  RUNNING: 'bg-emerald-100 text-emerald-700',
  COMPLETED: 'bg-indigo-100 text-indigo-700',
  FAILED: 'bg-rose-100 text-rose-700',
  ACCESS_REQUIRED: 'bg-orange-100 text-orange-700',
  active: 'bg-emerald-100 text-emerald-700',
  blocked: 'bg-rose-100 text-rose-700',
};
const LABEL = { ACCESS_REQUIRED: 'Access Required' };

export const Badge = ({ value }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[value] || 'bg-slate-100 text-slate-600'}`}>
    {LABEL[value] || value[0] + value.slice(1).toLowerCase()}
  </span>
);

export const Spinner = ({ className = '' }) => (
  <div className={`h-6 w-6 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600 ${className}`} />
);
export const PageLoader = () => <div className="flex h-64 items-center justify-center"><Spinner /></div>;

export const Empty = ({ title, hint }) => (
  <div className="px-6 py-14 text-center">
    <p className="font-semibold text-slate-700">{title}</p>
    {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
  </div>
);

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onMouseDown={onClose}>
      <div className={`card max-h-[90vh] w-full overflow-y-auto p-6 ${wide ? 'max-w-2xl' : 'max-w-md'}`} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="mb-4 flex items-start justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600" aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const ConfirmDialog = ({ open, title, message, confirmLabel = 'Confirm', danger, busy, onConfirm, onClose }) => (
  <Modal open={open} onClose={onClose} title={title}>
    <p className="text-sm text-slate-600">{message}</p>
    <div className="mt-6 flex justify-end gap-2">
      <button className="btn-ghost" onClick={onClose}>Cancel</button>
      <button className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy} onClick={onConfirm}>{confirmLabel}</button>
    </div>
  </Modal>
);

// Full class names (not template strings) so Tailwind can detect them
const TONES = { indigo: 'text-indigo-600', emerald: 'text-emerald-600', rose: 'text-rose-600', sky: 'text-sky-600', violet: 'text-violet-600' };
export const StatCard = ({ label, value, tone = 'indigo' }) => (
  <div className="card p-5">
    <p className="text-sm text-slate-500">{label}</p>
    <p className={`mt-2 text-3xl font-bold ${TONES[tone]}`}>{value ?? '—'}</p>
  </div>
);
