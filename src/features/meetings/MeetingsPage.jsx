import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, Edit2, Plus, Trash2, Video } from 'lucide-react';
import { formatDateTime } from '../../lib/format.js';

export function MeetingsPage({
  meetings = [],
  leads = [],
  deals = [],
  accounts = [],
  contacts = [],
  onAddMeeting,
  onEditMeeting,
  onDeleteMeeting,
  onSyncMeeting,
  onRequestConfirm,
}) {
  const now = Date.now();
  const upcomingMeetings = meetings.filter(m => new Date(m.dateTime || m.date_time).getTime() >= now);
  const pastMeetings = meetings.filter(m => new Date(m.dateTime || m.date_time).getTime() < now);

  const labelForMeeting = meeting => {
    if (meeting.deal_name) return `Deal · ${meeting.deal_name}`;
    if (meeting.deal_id) {
      const deal = deals.find(d => d.id === meeting.deal_id);
      if (deal) return `Deal · ${deal.name}`;
    }
    if (meeting.account_name) return `Account · ${meeting.account_name}`;
    if (meeting.account_id) {
      const acc = accounts.find(a => a.id === meeting.account_id);
      if (acc) return `Account · ${acc.name}`;
    }
    if (meeting.contact_name) return `Contact · ${meeting.contact_name}`;
    if (meeting.contact_id) {
      const ct = contacts.find(c => c.id === meeting.contact_id);
      if (ct) return `Contact · ${ct.name}`;
    }
    const lead = leads.find(l => l.id === (meeting.leadId || meeting.lead_id));
    if (lead) return `Lead · ${lead.name}${lead.company ? ` (${lead.company})` : ''}`;
    return meeting.lead_name ? `Lead · ${meeting.lead_name}` : null;
  };

  const renderCard = (meeting, isPast = false) => {
    const contextLabel = labelForMeeting(meeting);
    return (
      <div
        key={meeting.id}
        className={`flex items-start gap-4 rounded-xl border border-[#D9E5EC] bg-[#F4F8FB] p-4 transition hover:border-[#0F766E]/40 ${isPast ? 'opacity-75' : ''}`}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DFF8F3] text-[#0F766E]">
          <Calendar className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-[#0F2438]">{meeting.title}</h3>
          {contextLabel && <p className="mt-0.5 text-sm text-[#627D98]">{contextLabel}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#627D98]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDateTime(meeting.dateTime || meeting.date_time)}
            </span>
            {meeting.sync_status && meeting.sync_status !== 'local' && (
              <span className="rounded-full bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">
                {meeting.sync_status === 'synced' ? 'Synced to Google' : `Calendar ${meeting.sync_status}`}
              </span>
            )}
          </div>
          {meeting.meeting_url && (
            <a href={meeting.meeting_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline">
              <Video className="h-3.5 w-3.5" aria-hidden="true" /> Join meeting link
            </a>
          )}
          {meeting.notes && <p className="mt-2 text-sm text-[#627D98]">{meeting.notes}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {!isPast && meeting.sync_status !== 'synced' && (
            <button type="button" onClick={() => onSyncMeeting(meeting.id)} className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100">
              Sync
            </button>
          )}
          <button type="button" onClick={() => onEditMeeting(meeting)} aria-label={`Edit ${meeting.title}`} title="Edit Meeting" className="rounded-lg p-2 text-[#0F766E] hover:bg-[#DFF8F3]">
            <Edit2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              void onRequestConfirm({
                title: 'Delete this meeting?',
                description: `Delete ${meeting.title}? This action cannot be undone.`,
                confirmLabel: 'Delete meeting',
              }).then(confirmed => { if (confirmed) onDeleteMeeting(meeting.id); });
            }}
            aria-label={`Delete ${meeting.title}`}
            title="Delete Meeting"
            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0F766E]">Scheduling</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0F2438]">Meetings</h1>
          <p className="mt-1 text-sm text-[#627D98]">Schedule discovery calls and reviews linked to deals, accounts, contacts, or leads.</p>
        </div>
        <button type="button" onClick={onAddMeeting} className="crm-btn crm-btn-primary">
          <Plus className="h-4 w-4" aria-hidden="true" /> Schedule Meeting
        </button>
      </div>

      <section className="rounded-2xl border border-[#D9E5EC] bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-[#0F2438]">Upcoming Meetings</h2>
        <div className="space-y-3">
          {upcomingMeetings.length ? upcomingMeetings.map(m => renderCard(m, false)) : (
            <p className="py-8 text-center text-sm text-[#627D98]">No upcoming meetings.</p>
          )}
        </div>
      </section>

      {pastMeetings.length > 0 && (
        <section className="rounded-2xl border border-[#D9E5EC] bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-[#0F2438]">Past Meetings</h2>
          <div className="space-y-3">{pastMeetings.map(m => renderCard(m, true))}</div>
        </section>
      )}
    </motion.div>
  );
}
