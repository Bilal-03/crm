import React, { useEffect, useId, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Trash2, X } from 'lucide-react';
import { formatDate, formatDateTime, formatMoney } from '../../lib/format.js';

const PIPELINE_STAGES = [
  { id: 'new', label: 'New Lead' },
  { id: 'qualified', label: 'Qualified' },
  { id: 'follow-up', label: 'Follow-up' },
  { id: 'proposal', label: 'Proposal' },
  { id: 'closed-won', label: 'Closed Won' },
  { id: 'closed-lost', label: 'Closed Lost' },
];

export function LeadModal({ lead, currency = 'INR', onClose, onSave, onAddNote, onAddReminder, onCompleteReminder }) {
  const idPrefix = useId();
  const [activeTab, setActiveTab] = useState('details');
  const [formData, setFormData] = useState({ name: '', company: '', email: '', phone: '', source: '', stage: 'new' });
  const [quoteItems, setQuoteItems] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [newReminder, setNewReminder] = useState({ date: '', note: '' });

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (lead) {
      setFormData({
        name: lead.name || '',
        company: lead.company || '',
        email: lead.email || '',
        phone: lead.phone || '',
        source: lead.source || '',
        stage: lead.stage || 'new',
      });
      setQuoteItems(Array.isArray(lead.quoteItems || lead.quote_items) ? (lead.quoteItems || lead.quote_items) : []);
    } else {
      setFormData({ name: '', company: '', email: '', phone: '', source: '', stage: 'new' });
      setQuoteItems([]);
    }
    setActiveTab('details');
  }, [lead]);

  const handleSubmit = event => {
    event.preventDefault();
    onSave({ ...formData, quoteItems });
  };

  const addQuoteItem = () => setQuoteItems(items => [...items, { description: '', quantity: 1, price: 0 }]);
  const updateQuoteItem = (index, field, value) => setQuoteItems(items => items.map((item, idx) => idx === index ? { ...item, [field]: field === 'description' ? value : Number(value) } : item));
  const removeQuoteItem = index => setQuoteItems(items => items.filter((_, idx) => idx !== index));
  const totalEstimate = quoteItems.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0), 0);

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
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D9E5EC] bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idPrefix}-title`}
        onMouseDown={event => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#D9E5EC] p-6">
          <h2 id={`${idPrefix}-title`} className="text-2xl font-bold text-[#0F2438]">
            {lead ? 'Edit Lead' : 'New Lead'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close lead dialog" className="rounded-lg p-2 text-[#627D98] hover:bg-slate-100">
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        {lead && (
          <div className="flex gap-4 overflow-x-auto border-b border-[#D9E5EC] px-6 pt-3">
            {['details', 'quote', 'notes', 'reminders'].map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`border-b-2 px-4 py-2 text-sm font-semibold capitalize transition ${
                  activeTab === tab ? 'border-[#0F766E] text-[#0F766E]' : 'border-transparent text-[#627D98] hover:text-[#0F2438]'
                }`}
              >
                {tab === 'quote' ? 'Quote Builder' : tab}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6">
          {(!lead || activeTab === 'details') && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor={`${idPrefix}-name`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Name *</label>
                  <input id={`${idPrefix}-name`} type="text" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="crm-field w-full" />
                </div>
                <div>
                  <label htmlFor={`${idPrefix}-company`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Company</label>
                  <input id={`${idPrefix}-company`} type="text" value={formData.company} onChange={e => setFormData({ ...formData, company: e.target.value })} className="crm-field w-full" />
                </div>
                <div>
                  <label htmlFor={`${idPrefix}-email`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Email *</label>
                  <input id={`${idPrefix}-email`} type="email" required value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="crm-field w-full" />
                </div>
                <div>
                  <label htmlFor={`${idPrefix}-phone`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Phone</label>
                  <input id={`${idPrefix}-phone`} type="tel" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="crm-field w-full" />
                </div>
                <div>
                  <label htmlFor={`${idPrefix}-source`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Source</label>
                  <input id={`${idPrefix}-source`} type="text" placeholder="e.g., LinkedIn, Referral, Website" value={formData.source} onChange={e => setFormData({ ...formData, source: e.target.value })} className="crm-field w-full" />
                </div>
                <div>
                  <label htmlFor={`${idPrefix}-stage`} className="mb-1.5 block text-sm font-semibold text-[#0F2438]">Stage</label>
                  <select id={`${idPrefix}-stage`} value={formData.stage} onChange={e => setFormData({ ...formData, stage: e.target.value })} className="crm-field w-full">
                    {PIPELINE_STAGES.map(stage => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={onClose} className="crm-btn crm-btn-secondary">Cancel</button>
                <button type="submit" className="crm-btn crm-btn-primary">{lead ? 'Update Lead' : 'Create Lead'}</button>
              </div>
            </form>
          )}

          {lead && activeTab === 'quote' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#0F2438]">Quote Items</h3>
                <button type="button" onClick={addQuoteItem} className="crm-btn crm-btn-secondary">+ Add Item</button>
              </div>
              {quoteItems.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#D9E5EC] bg-[#F4F8FB] py-8 text-center text-sm text-[#627D98]">
                  No items in quote. Add an item to start.
                </p>
              ) : (
                <div className="space-y-2">
                  {quoteItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input type="text" aria-label={`Line item ${idx + 1} description`} placeholder="Description" value={item.description} onChange={e => updateQuoteItem(idx, 'description', e.target.value)} className="crm-field flex-1" />
                      <input type="number" aria-label={`Line item ${idx + 1} quantity`} min="1" value={item.quantity} onChange={e => updateQuoteItem(idx, 'quantity', e.target.value)} className="crm-field w-20" />
                      <input type="number" aria-label={`Line item ${idx + 1} price`} min="0" value={item.price} onChange={e => updateQuoteItem(idx, 'price', e.target.value)} className="crm-field w-28" />
                      <button type="button" aria-label={`Remove line item ${idx + 1}`} onClick={() => removeQuoteItem(idx)} className="rounded-lg p-2 text-red-600 hover:bg-red-50">
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 border-t border-[#D9E5EC] pt-4">
                <span className="text-sm text-[#627D98]">Total Estimate:</span>
                <span className="text-xl font-bold text-[#0F2438]">{formatMoney(totalEstimate, currency, { maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={handleSubmit} className="crm-btn crm-btn-primary">Save Quote Details</button>
              </div>
            </div>
          )}

          {lead && activeTab === 'notes' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#D9E5EC] bg-[#F4F8FB] p-4">
                <label htmlFor={`${idPrefix}-note`} className="sr-only">New note</label>
                <textarea id={`${idPrefix}-note`} rows={3} value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Add a note..." className="crm-field w-full resize-none bg-white" />
                <button type="button" disabled={!newNote.trim()} onClick={() => { onAddNote(lead.id, newNote); setNewNote(''); }} className="crm-btn crm-btn-primary mt-3">
                  Add Note
                </button>
              </div>
              <div className="space-y-3">
                {lead.notes?.length ? lead.notes.map(note => (
                  <div key={note.id} className="rounded-xl border border-[#D9E5EC] bg-white p-4 shadow-sm">
                    <p className="text-sm text-[#0F2438]">{note.text}</p>
                    <p className="mt-2 text-xs text-[#627D98]">{formatDateTime(note.timestamp)}</p>
                  </div>
                )) : <p className="py-8 text-center text-sm text-[#627D98]">No notes yet.</p>}
              </div>
            </div>
          )}

          {lead && activeTab === 'reminders' && (
            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border border-[#D9E5EC] bg-[#F4F8FB] p-4">
                <div>
                  <label htmlFor={`${idPrefix}-rem-date`} className="mb-1 block text-sm font-semibold text-[#0F2438]">Follow-up Date</label>
                  <input id={`${idPrefix}-rem-date`} type="date" value={newReminder.date} onChange={e => setNewReminder({ ...newReminder, date: e.target.value })} className="crm-field w-full bg-white" />
                </div>
                <div>
                  <label htmlFor={`${idPrefix}-rem-note`} className="mb-1 block text-sm font-semibold text-[#0F2438]">Note</label>
                  <input id={`${idPrefix}-rem-note`} type="text" placeholder="What should you follow up on?" value={newReminder.note} onChange={e => setNewReminder({ ...newReminder, note: e.target.value })} className="crm-field w-full bg-white" />
                </div>
                <button type="button" disabled={!newReminder.date || !newReminder.note} onClick={() => { onAddReminder(lead.id, newReminder); setNewReminder({ date: '', note: '' }); }} className="crm-btn crm-btn-primary">
                  Set Reminder
                </button>
              </div>
              <div className="space-y-3">
                {lead.reminders?.filter(r => !r.completed).length ? lead.reminders.filter(r => !r.completed).map(reminder => {
                  const isOverdue = new Date(reminder.date) < new Date();
                  return (
                    <div key={reminder.id} className={`rounded-xl border p-4 ${isOverdue ? 'border-red-200 bg-red-50' : 'border-[#D9E5EC] bg-white shadow-sm'}`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <p className={`font-semibold ${isOverdue ? 'text-red-700' : 'text-[#0F2438]'}`}>{reminder.note}</p>
                          <p className={`text-xs ${isOverdue ? 'text-red-600' : 'text-[#627D98]'}`}>{formatDate(reminder.date)}{isOverdue ? ' (Overdue)' : ''}</p>
                        </div>
                        {isOverdue && <AlertCircle className="h-5 w-5 shrink-0 text-red-500" aria-hidden="true" />}
                      </div>
                      <button type="button" onClick={() => onCompleteReminder(lead.id, reminder.id)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Mark complete
                      </button>
                    </div>
                  );
                }) : <p className="py-8 text-center text-sm text-[#627D98]">No active reminders.</p>}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
