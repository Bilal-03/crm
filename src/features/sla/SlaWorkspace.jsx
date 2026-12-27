import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../../components/ui/ResourceState.jsx';
import { formatDateTime, formatMemberLabel, formatMoney } from '../../lib/format.js';

export default function SlaWorkspace({ request, onNavigate, onNotify }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingStageId, setEditingStageId] = useState(null);
  const [draft, setDraft] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await request('/sla');
      setData(response);
    } catch (loadError) {
      setError(loadError.message || 'SLA metrics and policies could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => { void load(); }, [load]);

  const seedDefaults = async () => {
    setBusy(true);
    try {
      const result = await request('/sla', { method: 'PUT', body: { action: 'seed_defaults' } });
      onNotify?.(result.createdCount > 0
        ? `Installed ${result.createdCount} consulting SLA policy defaults.`
        : 'All open stages already have SLA policies configured.');
      await load();
    } catch (saveError) {
      onNotify?.(saveError.message || 'Could not apply default SLA policies.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const installReminderRules = async () => {
    setBusy(true);
    try {
      const result = await request('/automations', { method: 'PUT', body: { action: 'install_templates' } });
      onNotify?.(result.installedCount > 0
        ? `Installed ${result.installedCount} stage-transition & SLA reminder rule(s).`
        : 'Consulting reminder templates are already installed.');
    } catch (saveError) {
      onNotify?.(saveError.message || 'Could not install automation templates.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (stage, policy) => {
    setEditingStageId(stage.id);
    setDraft({
      stage_id: stage.id,
      name: policy?.name || `${stage.name} — Stage SLA`,
      first_response_hours: policy?.first_response_hours ?? '',
      max_stage_hours: policy?.max_stage_hours ?? 120,
      follow_up_cadence_hours: policy?.follow_up_cadence_hours ?? 48,
      escalate_to_role: policy?.escalate_to_role || 'admin',
      auto_create_reminder: policy?.auto_create_reminder !== false,
      is_active: policy?.is_active !== false,
    });
  };

  const savePolicy = async event => {
    event.preventDefault();
    if (!draft) return;
    setBusy(true);
    try {
      await request('/sla', {
        method: 'PUT',
        body: {
          ...draft,
          first_response_hours: draft.first_response_hours === '' ? null : Number(draft.first_response_hours),
          max_stage_hours: Number(draft.max_stage_hours),
          follow_up_cadence_hours: Number(draft.follow_up_cadence_hours),
        },
      });
      setEditingStageId(null);
      setDraft(null);
      onNotify?.('Stage SLA policy updated and open deal deadlines recalculated.');
      await load();
    } catch (saveError) {
      onNotify?.(saveError.message || 'Could not save SLA policy.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) return <LoadingState label="Evaluating stage SLAs and follow-up slippage…" />;
  if (error && !data) return <ErrorState title="SLA monitor unavailable" message={error} onRetry={load} />;

  const summary = data?.summary || {};
  const policies = data?.policies || [];
  const stages = data?.stages || [];
  const policyByStage = new Map(policies.map(item => [item.stage_id, item]));
  const breachedDeals = summary.breachedDeals || [];
  const atRiskDeals = summary.atRiskDeals || [];
  const events = data?.recentEvents || [];
  const canManage = Boolean(data?.canManage);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0F766E]">Service-level governance</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0F2438]">SLA &amp; Follow-up Slippage</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#627D98]">
            Track stage-aging compliance, catch follow-up slippage before deals go cold, and enforce automated stage-transition reminders across your consulting pipeline.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={load} className="crm-btn crm-btn-secondary">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
          {canManage && (
            <>
              <button type="button" disabled={busy} onClick={installReminderRules} className="crm-btn crm-btn-secondary">
                <Workflow className="h-4 w-4" aria-hidden="true" />
                Install Reminder Rules
              </button>
              <button type="button" disabled={busy} onClick={seedDefaults} className="crm-btn crm-btn-primary">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Apply Consulting Defaults
              </button>
            </>
          )}
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="SLA summary metrics">
        <KpiCard
          label="SLA adherence"
          value={`${Number(summary.adherenceRate ?? 100).toFixed(1)}%`}
          detail={summary.evaluatedEvents > 0
            ? `${summary.metCount} met · ${summary.breachedEventsCount} breached`
            : `${summary.onTrackCount || 0} on track of ${summary.openTrackedCount || 0} tracked`}
          icon={ShieldCheck}
          tone={Number(summary.adherenceRate ?? 100) >= 80 ? 'emerald' : 'amber'}
        />
        <KpiCard
          label="Follow-up slippage"
          value={`${Number(summary.slippageRate ?? 0).toFixed(1)}%`}
          detail={`${summary.slippedFollowUpsCount || 0} slipped of ${summary.dueFollowUpsCount || 0} due`}
          icon={Clock}
          tone={Number(summary.slippageRate ?? 0) <= 15 ? 'teal' : 'red'}
        />
        <KpiCard
          label="Open breaches"
          value={summary.breachedCount || 0}
          detail="Past configured max stage SLA"
          icon={ShieldAlert}
          tone={(summary.breachedCount || 0) > 0 ? 'red' : 'emerald'}
        />
        <KpiCard
          label="At risk (≥75%)"
          value={summary.atRiskCount || 0}
          detail={`Avg stage time: ${Number(summary.avgStageHours || 0).toFixed(1)}h`}
          icon={AlertTriangle}
          tone={(summary.atRiskCount || 0) > 0 ? 'amber' : 'teal'}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#D9E5EC] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0F2438]">Escalation queue — Breached</h2>
              <p className="mt-1 text-sm text-[#627D98]">Open deals exceeding their stage target duration.</p>
            </div>
            <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">{breachedDeals.length}</span>
          </div>
          <div className="mt-4 space-y-3">
            {breachedDeals.length ? breachedDeals.map(deal => (
              <DealQueueCard key={deal.id} deal={deal} tone="red" onOpen={() => onNavigate('pipeline')} />
            )) : (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                Zero open deals are currently breaching SLA.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D9E5EC] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0F2438]">Watchlist — At risk (≥75% elapsed)</h2>
              <p className="mt-1 text-sm text-[#627D98]">Intervene before these slip into breach.</p>
            </div>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">{atRiskDeals.length}</span>
          </div>
          <div className="mt-4 space-y-3">
            {atRiskDeals.length ? atRiskDeals.map(deal => (
              <DealQueueCard key={deal.id} deal={deal} tone="amber" onOpen={() => onNavigate('pipeline')} />
            )) : (
              <div className="rounded-xl bg-[#F4F8FB] p-4 text-sm text-[#627D98]">
                No deals are currently in the 75% warning window.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#D9E5EC] bg-white shadow-sm">
        <div className="border-b border-[#D9E5EC] p-5">
          <h2 className="text-lg font-bold text-[#0F2438]">Per-stage SLA policy configuration</h2>
          <p className="mt-1 text-sm text-[#627D98]">
            When a deal enters a stage, the server stamps its deadline and optionally auto-creates a high-priority follow-up task.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-[#F4F8FB] text-left text-xs font-bold uppercase tracking-wide text-[#627D98]">
              <tr>
                <th className="px-5 py-3">Stage</th>
                <th className="px-5 py-3">First response</th>
                <th className="px-5 py-3">Max stage time</th>
                <th className="px-5 py-3">Follow-up cadence</th>
                <th className="px-5 py-3">Escalates to</th>
                <th className="px-5 py-3">Auto reminder</th>
                <th className="px-5 py-3">Status</th>
                {canManage && <th className="px-5 py-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stages.map(stage => {
                const policy = policyByStage.get(stage.id);
                const isEditing = editingStageId === stage.id;
                return (
                  <tr key={stage.id} className="hover:bg-[#F4F8FB]/60">
                    <td className="px-5 py-4 font-semibold text-[#0F2438]">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: stage.color }} />
                        {stage.name}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-[#0F2438]">{policy?.first_response_hours ? `${policy.first_response_hours}h` : '—'}</td>
                    <td className="px-5 py-4 text-[#0F2438]">{policy ? `${policy.max_stage_hours}h (${(policy.max_stage_hours / 24).toFixed(1)}d)` : 'Not set'}</td>
                    <td className="px-5 py-4 text-[#0F2438]">{policy ? `${policy.follow_up_cadence_hours}h` : '—'}</td>
                    <td className="px-5 py-4 capitalize text-[#627D98]">{policy?.escalate_to_role || '—'}</td>
                    <td className="px-5 py-4">{policy?.auto_create_reminder ? 'Enabled' : 'Off'}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${policy?.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {policy ? (policy.is_active ? 'Active' : 'Paused') : 'Unconfigured'}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => isEditing ? setEditingStageId(null) : startEdit(stage, policy)}
                          className="text-sm font-semibold text-[#0F766E] hover:text-[#0B5F59]"
                        >
                          {isEditing ? 'Cancel' : policy ? 'Edit' : 'Configure'}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {canManage && editingStageId && draft && (
          <form onSubmit={savePolicy} className="grid gap-4 border-t border-[#D9E5EC] bg-[#F4F8FB] p-5 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs font-bold uppercase tracking-wide text-[#627D98]">
              First response (h)
              <input
                type="number"
                min="1"
                max="720"
                value={draft.first_response_hours}
                onChange={e => setDraft(prev => ({ ...prev, first_response_hours: e.target.value }))}
                placeholder="Optional"
                className="crm-field mt-1 w-full bg-white normal-case tracking-normal"
              />
            </label>
            <label className="text-xs font-bold uppercase tracking-wide text-[#627D98]">
              Max stage time (h)
              <input
                required
                type="number"
                min="1"
                max="8760"
                value={draft.max_stage_hours}
                onChange={e => setDraft(prev => ({ ...prev, max_stage_hours: e.target.value }))}
                className="crm-field mt-1 w-full bg-white normal-case tracking-normal"
              />
            </label>
            <label className="text-xs font-bold uppercase tracking-wide text-[#627D98]">
              Follow-up cadence (h)
              <input
                required
                type="number"
                min="1"
                max="8760"
                value={draft.follow_up_cadence_hours}
                onChange={e => setDraft(prev => ({ ...prev, follow_up_cadence_hours: e.target.value }))}
                className="crm-field mt-1 w-full bg-white normal-case tracking-normal"
              />
            </label>
            <label className="text-xs font-bold uppercase tracking-wide text-[#627D98]">
              Escalate to
              <select
                value={draft.escalate_to_role}
                onChange={e => setDraft(prev => ({ ...prev, escalate_to_role: e.target.value }))}
                className="crm-field mt-1 w-full bg-white normal-case tracking-normal"
              >
                <option value="admin">Admin</option>
                <option value="owner">Owner</option>
              </select>
            </label>
            <div className="flex flex-col justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F2438]">
                <input
                  type="checkbox"
                  checked={draft.auto_create_reminder}
                  onChange={e => setDraft(prev => ({ ...prev, auto_create_reminder: e.target.checked }))}
                />
                Auto-create stage reminder
              </label>
              <button type="submit" disabled={busy} className="crm-btn crm-btn-primary w-full">
                {busy ? 'Saving…' : 'Save policy'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#D9E5EC] bg-white shadow-sm">
        <div className="border-b border-[#D9E5EC] p-5">
          <h2 className="text-lg font-bold text-[#0F2438]">Recent SLA ledger events</h2>
          <p className="mt-1 text-sm text-[#627D98]">Immutable transitions recorded to keep SLA adherence auditable.</p>
        </div>
        <div className="divide-y divide-slate-100">
          {events.length ? events.slice(0, 12).map(event => (
            <div key={event.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <EventBadge type={event.event_type} />
                  <p className="truncate text-sm font-semibold text-[#0F2438]">{event.deal_name || 'Deal'}</p>
                  <span className="text-xs text-[#627D98]">· {event.stage_name || 'Stage'}</span>
                </div>
                <p className="mt-1 text-xs text-[#627D98]">
                  {formatMemberLabel(event.owner_email)} · {event.hours_elapsed ?? 0}h elapsed / {event.target_hours ?? '—'}h target
                </p>
              </div>
              <span className="text-xs text-[#627D98]">{formatDateTime(event.created_at)}</span>
            </div>
          )) : (
            <p className="p-8 text-center text-sm text-[#627D98]">No SLA events recorded yet. Move a deal or click Apply Consulting Defaults.</p>
          )}
        </div>
      </section>
    </div>
  );
}

function KpiCard({ label, value, detail, icon: Icon, tone }) {
  const toneStyles = {
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    teal: 'bg-[#DFF8F3] text-[#0F766E]',
  }[tone] || 'bg-[#DFF8F3] text-[#0F766E]';
  return (
    <article className="rounded-2xl border border-[#D9E5EC] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#627D98]">{label}</p>
          <p className="mt-2 text-2xl font-bold text-[#0F2438]">{value}</p>
          {detail && <p className="mt-1 text-xs text-[#627D98]">{detail}</p>}
        </div>
        <span className={`rounded-xl p-2.5 ${toneStyles}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function DealQueueCard({ deal, tone, onOpen }) {
  const badge = tone === 'red'
    ? 'bg-red-50 text-red-700 border-red-200'
    : 'bg-amber-50 text-amber-800 border-amber-200';
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-start justify-between gap-3 rounded-xl border border-[#D9E5EC] p-4 text-left transition hover:border-[#0F766E] hover:bg-[#F4F8FB]"
    >
      <div className="min-w-0">
        <p className="truncate font-semibold text-[#0F2438]">{deal.name}</p>
        <p className="mt-1 truncate text-xs text-[#627D98]">
          {deal.account_name || 'No account'} · {deal.stage_name || 'Stage'} · {formatMoney(deal.amount, deal.currency)}
        </p>
        <p className={`mt-2 inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge}`}>
          {deal.sla?.reason || (tone === 'red' ? 'SLA breached' : 'At risk')}
        </p>
      </div>
      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#627D98]" aria-hidden="true" />
    </button>
  );
}

function EventBadge({ type }) {
  const meta = {
    stage_sla_met: { label: 'SLA Met', cls: 'bg-emerald-50 text-emerald-700' },
    stage_sla_breached: { label: 'SLA Breached', cls: 'bg-red-50 text-red-700' },
    stage_sla_started: { label: 'SLA Started', cls: 'bg-[#DFF8F3] text-[#0F766E]' },
    follow_up_slipped: { label: 'Follow-up Slipped', cls: 'bg-amber-50 text-amber-800' },
    follow_up_completed: { label: 'Follow-up Met', cls: 'bg-emerald-50 text-emerald-700' },
  }[type] || { label: type, cls: 'bg-slate-100 text-slate-700' };
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${meta.cls}`}>{meta.label}</span>;
}
