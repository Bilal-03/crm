import React, { useEffect } from 'react';
import { Building2, Calendar, Edit2, Mail, Phone, Target, X } from 'lucide-react';
import { formatDateTime } from '../../lib/format.js';

export function LeadDetailDrawer({ lead, activities = [], onClose, onEdit }) {
  useEffect(() => {
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!lead) return null;
  const related = activities.filter(item => item.lead_id === lead.id).slice(0, 8);

  return (
    <div
      className="fixed inset-0 z-[75] flex justify-end bg-slate-950/40"
      role="presentation"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose?.(); }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Lead detail: ${lead.name}`}
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[#D9E5EC] p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0F766E]">Lead detail</p>
            <h2 className="mt-1 text-2xl font-bold text-[#0F2438]">{lead.name}</h2>
            <p className="mt-1 text-sm text-[#627D98]">{lead.company || 'No company'} · <span className="capitalize">{lead.stage}</span></p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close lead detail" className="rounded-lg p-2 text-[#627D98] hover:bg-slate-100">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <DetailRow icon={Mail} label="Email" value={lead.email} />
            <DetailRow icon={Phone} label="Phone" value={lead.phone || '—'} />
            <DetailRow icon={Building2} label="Company" value={lead.company || '—'} />
            <DetailRow icon={Target} label="Source" value={lead.source || '—'} />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#627D98]">Notes</h3>
            <div className="mt-2 space-y-2">
              {lead.notes?.length ? lead.notes.map(note => (
                <div key={note.id} className="rounded-xl bg-[#F4F8FB] p-3">
                  <p className="text-sm text-[#0F2438]">{note.text}</p>
                  <p className="mt-1 text-xs text-[#627D98]">{formatDateTime(note.timestamp)}</p>
                </div>
              )) : <p className="text-sm text-[#627D98]">No notes recorded.</p>}
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-[#627D98]">Recent activity</h3>
            <div className="mt-2 space-y-2">
              {related.length ? related.map(item => (
                <div key={item.id} className="flex items-start gap-2 rounded-xl bg-[#F4F8FB] p-3">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-[#0F2438]">{item.subject || item.message}</p>
                    <p className="text-xs text-[#627D98]">{formatDateTime(item.due_at || item.created_at)}</p>
                  </div>
                </div>
              )) : <p className="text-sm text-[#627D98]">No activities linked yet.</p>}
            </div>
          </div>
        </div>
        <div className="border-t border-[#D9E5EC] p-5">
          <button type="button" onClick={onEdit} className="crm-btn crm-btn-primary w-full">
            <Edit2 className="h-4 w-4" aria-hidden="true" /> Edit lead
          </button>
        </div>
      </aside>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#627D98]" aria-hidden="true" />
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wide text-[#627D98]">{label}</p>
        <p className="text-sm font-medium text-[#0F2438]">{value}</p>
      </div>
    </div>
  );
}
