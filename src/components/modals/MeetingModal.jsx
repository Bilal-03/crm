import React, { useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { toLocalDateTimeInput } from '../../lib/format.js';

export function MeetingModal({ meeting, leads = [], deals = [], accounts = [], contacts = [], onClose, onSave }) {
  const idPrefix = useId();
  const [formData, setFormData] = useState({
    title: '',
    target: '',
    dateTime: '',
    endTime: '',
    notes: '',
  });
  const [error, setError] = useState('');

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

  useEffect(() => {
    if (meeting) {
      const initialTarget = meeting.deal_id ? `deal:${meeting.deal_id}`
        : meeting.leadId || meeting.lead_id ? `lead:${meeting.leadId || meeting.lead_id}`
        : meeting.account_id ? `account:${meeting.account_id}`
        : meeting.contact_id ? `contact:${meeting.contact_id}`
        : '';
      setFormData({
        title: meeting.title || '',
        target: initialTarget,
        dateTime: toLocalDateTimeInput(meeting.dateTime || meeting.date_time),
        endTime: toLocalDateTimeInput(meeting.endTime || meeting.end_time),
        notes: meeting.notes || '',
      });
    } else {
      setFormData({ title: '', target: '', dateTime: '', endTime: '', notes: '' });
    }
    setError('');
  }, [meeting]);

  const handleSubmit = event => {
    event.preventDefault();
    if (!formData.target) {
      setError('Select a related deal, lead, account, or contact.');
      return;
    }
    const [resource, id] = formData.target.split(':');
    const parsedStart = new Date(formData.dateTime);
    if (Number.isNaN(parsedStart.getTime())) {
      setError('Enter a valid start date and time.');
      return;
    }
    if (formData.endTime && new Date(formData.endTime).getTime() <= parsedStart.getTime()) {
      setError('End time must be after start time.');
      return;
    }
    onSave({
      title: formData.title.trim(),
      leadId: resource === 'lead' ? id : null,
      dealId: resource === 'deal' ? id : null,
      accountId: resource === 'account' ? id : null,
      contactId: resource === 'contact' ? id : null,
      dateTime: parsedStart.toISOString(),
      endTime: formData.endTime ? new Date(formData.endTime).toISOString() : null,
      notes: formData.notes,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-2xl rounded-2xl border border-[#D9E5EC] bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idPrefix}-title`}
        onMouseDown={event => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#D9E5EC] p-6">
          <h2 id={`${idPrefix}-title`} className="text-2xl font-bold text-[#0F2438]">
            {meeting ? 'Edit Meeting' : 'Schedule Meeting'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close meeting dialog" className="rounded-lg p-2 text-[#627D98] hover:bg-slate-100">
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label htmlFor={`${idPrefix}-name`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Meeting Title *</label>
            <input id={`${idPrefix}-name`} type="text" required placeholder="e.g., Proposal Review, Discovery Workshop" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} className="crm-field w-full" />
          </div>

          <div>
            <label htmlFor={`${idPrefix}-target`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Related Record (Deal / Lead / Account / Contact) *</label>
            <select id={`${idPrefix}-target`} required value={formData.target} onChange={e => setFormData({ ...formData, target: e.target.value })} className="crm-field w-full">
              <option value="">Select a record…</option>
              {deals.length > 0 && (
                <optgroup label="Deals">
                  {deals.map(deal => <option key={`deal:${deal.id}`} value={`deal:${deal.id}`}>{deal.name}</option>)}
                </optgroup>
              )}
              {leads.length > 0 && (
                <optgroup label="Leads">
                  {leads.map(lead => <option key={`lead:${lead.id}`} value={`lead:${lead.id}`}>{lead.name}{lead.company ? ` (${lead.company})` : ''}</option>)}
                </optgroup>
              )}
              {accounts.length > 0 && (
                <optgroup label="Accounts">
                  {accounts.map(account => <option key={`account:${account.id}`} value={`account:${account.id}`}>{account.name}</option>)}
                </optgroup>
              )}
              {contacts.length > 0 && (
                <optgroup label="Contacts">
                  {contacts.map(contact => <option key={`contact:${contact.id}`} value={`contact:${contact.id}`}>{contact.name}</option>)}
                </optgroup>
              )}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${idPrefix}-start`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Date &amp; Time *</label>
              <input id={`${idPrefix}-start`} type="datetime-local" required value={formData.dateTime} onChange={e => setFormData({ ...formData, dateTime: e.target.value })} className="crm-field w-full" />
            </div>
            <div>
              <label htmlFor={`${idPrefix}-end`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">End Time</label>
              <input id={`${idPrefix}-end`} type="datetime-local" min={formData.dateTime || undefined} value={formData.endTime} onChange={e => setFormData({ ...formData, endTime: e.target.value })} className="crm-field w-full" />
            </div>
          </div>

          <div>
            <label htmlFor={`${idPrefix}-notes`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Agenda / Notes</label>
            <textarea id={`${idPrefix}-notes`} rows={3} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} placeholder="Add agenda items or preparation notes…" className="crm-field w-full resize-none" />
          </div>

          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="crm-btn crm-btn-secondary">Cancel</button>
            <button type="submit" className="crm-btn crm-btn-primary">{meeting ? 'Update Meeting' : 'Schedule Meeting'}</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
