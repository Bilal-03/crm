import React, { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';

export function ReasonDialog({
  open,
  title,
  description,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Provide a short reason for the audit log.',
  showAmount = false,
  amountLabel = 'Amount',
  defaultAmount = '',
  confirmLabel = 'Confirm',
  tone = 'danger',
  onCancel,
  onConfirm,
}) {
  const titleId = useId();
  const reasonId = useId();
  const amountId = useId();
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState(String(defaultAmount ?? ''));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setReason('');
    setAmount(String(defaultAmount ?? ''));
    setError('');
  }, [open, defaultAmount]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const submit = event => {
    event.preventDefault();
    if (!reason.trim()) {
      setError('A reason is required.');
      return;
    }
    if (showAmount) {
      const numeric = Number(amount);
      if (!Number.isFinite(numeric) || numeric <= 0) {
        setError('Enter a valid amount greater than 0.');
        return;
      }
      onConfirm?.({ reason: reason.trim(), amount: numeric });
      return;
    }
    onConfirm?.({ reason: reason.trim() });
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={event => { if (event.target === event.currentTarget) onCancel?.(); }}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-2xl border border-[#D9E5EC] bg-white p-6 shadow-2xl"
        onMouseDown={event => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-[#0F2438]">{title}</h2>
            {description && <p className="mt-1 text-sm text-[#627D98]">{description}</p>}
          </div>
          <button type="button" onClick={onCancel} aria-label="Close dialog" className="rounded-lg p-1.5 text-[#627D98] hover:bg-slate-100">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {showAmount && (
            <div>
              <label htmlFor={amountId} className="block text-sm font-semibold text-[#0F2438]">{amountLabel}</label>
              <input
                id={amountId}
                type="number"
                min="0.01"
                step="0.01"
                required
                value={amount}
                onChange={event => setAmount(event.target.value)}
                className="crm-field mt-1 w-full"
              />
            </div>
          )}
          <div>
            <label htmlFor={reasonId} className="block text-sm font-semibold text-[#0F2438]">{reasonLabel}</label>
            <textarea
              id={reasonId}
              rows={3}
              required
              autoFocus
              value={reason}
              onChange={event => setReason(event.target.value)}
              placeholder={reasonPlaceholder}
              className="crm-field mt-1 w-full resize-none"
            />
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="crm-btn crm-btn-secondary">Cancel</button>
          <button
            type="submit"
            className={tone === 'danger'
              ? 'crm-btn bg-red-600 text-white hover:bg-red-700'
              : 'crm-btn crm-btn-primary'}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
