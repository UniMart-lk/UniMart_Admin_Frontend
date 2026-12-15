import { useEffect, useId, useRef } from 'react';
import { Check, Loader2 } from 'lucide-react';

export function FilterPill({ selected, onClick, children }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={`inline-flex h-8.5 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors ${
        selected ? 'border-[#2563EB] bg-[#2563EB] text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      }`}>
      {selected && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
      {children}
    </button>
  );
}

export function ManagementTable({ headings, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead className="border-b border-slate-200/80 bg-[#F1F5F9] text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>{headings}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[13px]">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

export function ManagementDialog({ title, description, children, busy, onClose, onSubmit, confirm, warning, error }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl backdrop:bg-slate-900/45"
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <form onSubmit={event => { event.preventDefault(); if (!busy) onSubmit(); }}>
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 id={titleId} className="font-bold text-slate-900">{title}</h2>
          {description && <p className="mt-1 break-words text-sm text-slate-500">{description}</p>}
        </div>
        {children && <div className="space-y-4 p-5">{children}</div>}
        {error && <p role="alert" className="mx-5 my-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
          <button type="button" disabled={busy} onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-60">
            Cancel
          </button>
          <button type="submit" disabled={busy}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60 ${warning ? 'bg-amber-600' : 'bg-[#2563EB]'}`}>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {busy ? 'Saving...' : confirm}
          </button>
        </div>
      </form>
    </dialog>
  );
}
