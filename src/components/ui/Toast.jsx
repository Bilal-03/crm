import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const tone = toast.type === 'error'
    ? 'border-red-200 bg-red-50 text-red-800'
    : 'border-emerald-200 bg-emerald-50 text-emerald-800';
  const Icon = toast.type === 'error' ? AlertCircle : CheckCircle2;

  return (
    <div className="fixed right-4 top-4 z-[95] w-[min(22rem,calc(100vw-2rem))]" role="status" aria-live="polite">
      <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg ${tone}`}>
        <Icon className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
        <p className="flex-1 text-sm font-medium">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-md p-1 hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-current"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
