import { calculateSlaSummary, computeSlaStatus, DEFAULT_CONSULTING_SLA_POLICIES } from '../../server/sla.js';
import { REPORT_DEFINITIONS } from '../../server/reporting.js';
import { GOAL_METRICS, calculateGoalProgress } from '../../server/goals.js';
import { createDemoState, DEMO_PIPELINE_ID, DEMO_USER } from './demo-data.js';

function randomId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function hydrateDeal(state, deal) {
  const stage = state.stages.find(s => s.id === deal.stage_id) || state.stages[0];
  const policy = state.slaPolicies.find(p => p.stage_id === deal.stage_id && p.is_active);
  const account = state.accounts.find(a => a.id === deal.account_id);
  const contact = state.contacts.find(c => c.id === deal.primary_contact_id);
  const owner = state.members.find(m => m.user_id === deal.owner_user_id);
  return {
    ...deal,
    pipeline: { id: deal.pipeline_id, name: state.pipelines[0]?.name || 'Default Pipeline' },
    stage: stage ? { ...stage, probability: deal.probability ?? stage.probability } : null,
    stage_key: stage?.key,
    stage_name: stage?.name,
    stage_color: stage?.color,
    account: account ? { id: account.id, name: account.name } : null,
    account_name: account?.name || null,
    primary_contact: contact ? { id: contact.id, name: contact.name, email: contact.email } : null,
    primary_contact_name: contact?.name || null,
    owner_email: owner?.email || 'Workspace Member',
    sla: computeSlaStatus(deal, policy),
    stage_history: deal.stage_history || [
      { id: `hist-${deal.id}`, from_stage_name: null, to_stage_name: stage?.name || 'Stage', changed_by: owner?.email || 'Workspace Member', changed_at: deal.stage_entered_at || deal.created_at },
    ],
  };
}

function hydrateAccount(state, account) {
  const accountContacts = state.contacts.filter(c => c.account_id === account.id);
  const accountDeals = state.deals.filter(d => d.account_id === account.id);
  const openDealsInBase = accountDeals.filter(d => d.status === 'open' && d.currency === state.workspace.base_currency);
  return {
    ...account,
    contact_count: accountContacts.length,
    deal_count: accountDeals.length,
    open_pipeline_amount: openDealsInBase.reduce((sum, d) => sum + Number(d.amount || 0), 0),
  };
}

function hydrateContact(state, contact) {
  const account = state.accounts.find(a => a.id === contact.account_id);
  return { ...contact, account: account ? { id: account.id, name: account.name } : null };
}

function paginateResponse(rows, query, includeMeta) {
  const pageSize = Math.min(100, Math.max(1, Number(query.get('pageSize') || 50)));
  const page = Math.max(1, Number(query.get('page') || 1));
  const offset = (page - 1) * pageSize;
  const slice = rows.slice(offset, offset + pageSize);
  const pagination = {
    page, pageSize, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / pageSize)),
    offset, limit: pageSize, hasMore: offset + slice.length < rows.length, nextPage: offset + slice.length < rows.length ? page + 1 : null,
  };
  if (includeMeta) return { data: slice, pagination };
  Object.defineProperty(slice, 'pagination', { value: pagination, enumerable: false, configurable: true });
  return slice;
}

function buildReports(state, query) {
  const currency = (query.get('currency') || state.workspace.base_currency).toUpperCase();
  const ownerFilter = query.get('owner') || '';
  const sourceFilter = query.get('source') || '';
  const now = new Date();
  const rangeDays = Number(query.get('rangeDays') || 30);
  const startDate = query.get('startDate') || new Date(now.getTime() - (rangeDays - 1) * 86_400_000).toISOString().slice(0, 10);
  const endDate = query.get('endDate') || now.toISOString().slice(0, 10);

  const hydratedDeals = state.deals.map(d => hydrateDeal(state, d));
  const scopedDeals = hydratedDeals.filter(d => (
    d.currency === currency
    && (!ownerFilter || (ownerFilter === 'me' ? d.owner_user_id === DEMO_USER.id : d.owner_user_id === ownerFilter))
    && (!sourceFilter || (d.lead_source || 'Unknown') === sourceFilter)
  ));
  const open = scopedDeals.filter(d => d.status === 'open');
  const won = scopedDeals.filter(d => d.status === 'won');
  const lost = scopedDeals.filter(d => d.status === 'lost');
  const closedCount = won.length + lost.length;
  const wonAmount = won.reduce((s, d) => s + Number(d.amount || 0), 0);
  const avgDealSize = won.length ? wonAmount / won.length : 0;
  const winRate = closedCount ? (won.length / closedCount) * 100 : 0;
  const avgCycleDays = closedCount ? 18.4 : 0;
  const openPipeline = open.reduce((s, d) => s + Number(d.amount || 0), 0);
  const weightedPipeline = open.reduce((s, d) => s + Number(d.amount || 0) * Number(d.probability || 0) / 100, 0);
  const bestCase = open.filter(d => ['best_case', 'commit'].includes(d.forecast_category)).reduce((s, d) => s + Number(d.amount || 0), 0);
  const commit = open.filter(d => d.forecast_category === 'commit').reduce((s, d) => s + Number(d.amount || 0), 0);

  const payments = state.payments.filter(p => p.currency === currency && p.status === 'settled');
  const revenueCollected = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const outstanding = state.invoices
    .filter(i => i.currency === currency && !['paid', 'cancelled', 'void'].includes(i.status))
    .reduce((s, i) => s + Number(i.balance_due || 0), 0);

  const slaSummary = calculateSlaSummary({
    deals: scopedDeals,
    policies: state.slaPolicies,
    slaEvents: state.slaEvents,
    activities: state.activities,
    members: state.members,
  });

  const sourceMap = new Map();
  for (const d of scopedDeals) {
    const src = d.lead_source || 'Unknown';
    const cur = sourceMap.get(src) || { source: src, deals: 0, wonDeals: 0, wonAmount: 0, revenueCollected: 0 };
    cur.deals += 1;
    if (d.status === 'won') {
      cur.wonDeals += 1;
      cur.wonAmount += Number(d.amount || 0);
    }
    sourceMap.set(src, cur);
  }

  const stagePerformance = state.stages.map(stage => {
    const inStage = open.filter(d => d.stage_id === stage.id);
    const avgAgeDays = inStage.length
      ? inStage.reduce((sum, d) => sum + Math.max(0, (Date.now() - new Date(d.stage_entered_at || d.created_at).getTime()) / 86_400_000), 0) / inStage.length
      : 0;
    const entered = Math.max(inStage.length, stage.is_closed_won ? won.length : inStage.length + 1);
    const converted = stage.is_closed_won || stage.is_closed_lost ? 0 : Math.min(entered, Math.max(1, Math.round(entered * 0.55)));
    return {
      id: stage.id, pipelineId: stage.pipeline_id, name: stage.name, position: stage.position,
      currentCount: inStage.length,
      currentAmount: inStage.reduce((s, d) => s + Number(d.amount || 0), 0),
      averageAgeDays: avgAgeDays,
      enteredCount: entered,
      convertedCount: converted,
      conversionRate: entered ? (converted / entered) * 100 : 0,
    };
  });

  const ownerPerformance = state.members.map(member => {
    const ownerDeals = scopedDeals.filter(d => d.owner_user_id === member.user_id);
    const ownerActs = state.activities.filter(a => a.owner_user_id === member.user_id);
    return {
      ownerUserId: member.user_id,
      ownerEmail: member.email,
      openDeals: ownerDeals.filter(d => d.status === 'open').length,
      openPipeline: ownerDeals.filter(d => d.status === 'open').reduce((s, d) => s + Number(d.amount || 0), 0),
      wonDeals: ownerDeals.filter(d => d.status === 'won').length,
      lostDeals: ownerDeals.filter(d => d.status === 'lost').length,
      wonAmount: ownerDeals.filter(d => d.status === 'won').reduce((s, d) => s + Number(d.amount || 0), 0),
      activitiesCreated: ownerActs.length,
      activitiesCompleted: ownerActs.filter(a => a.completed || a.completed_at).length,
    };
  });

  const currencies = [...new Set([state.workspace.base_currency, ...state.deals.map(d => d.currency)])];
  const currencyBreakdown = currencies.map(code => {
    const rows = hydratedDeals.filter(d => d.currency === code);
    return {
      currency: code,
      openDeals: rows.filter(d => d.status === 'open').length,
      openPipeline: rows.filter(d => d.status === 'open').reduce((s, d) => s + Number(d.amount || 0), 0),
      weightedPipeline: rows.filter(d => d.status === 'open').reduce((s, d) => s + Number(d.amount || 0) * Number(d.probability || 0) / 100, 0),
      wonAmount: rows.filter(d => d.status === 'won').reduce((s, d) => s + Number(d.amount || 0), 0),
      lostAmount: rows.filter(d => d.status === 'lost').reduce((s, d) => s + Number(d.amount || 0), 0),
    };
  });

  const revenueTrend = payments
    .map(p => ({ date: p.payment_date, revenue: Number(p.amount) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    period: { rangeDays, startDate, endDateExclusive: endDate },
    filters: { currency, owner: ownerFilter || null, pipelineId: null, source: sourceFilter || null },
    availableCurrencies: currencies,
    metrics: {
      openDeals: open.length, openPipeline, weightedPipeline, bestCase, commit,
      dealsWon: won.length, dealsLost: lost.length, wonAmount,
      lostAmount: lost.reduce((s, d) => s + Number(d.amount || 0), 0),
      winRate, averageDealSize: avgDealSize, averageCycleDays: avgCycleDays,
      salesVelocity: avgCycleDays > 0 ? open.length * (winRate / 100) * avgDealSize / avgCycleDays : 0,
      revenueCollected, invoicesIssued: state.invoices.filter(i => i.currency === currency).length, outstanding,
      activitiesCreated: state.activities.length,
      activitiesCompleted: state.activities.filter(a => a.completed || a.completed_at).length,
      activitiesOverdue: state.activities.filter(a => !a.completed && !a.completed_at && a.due_at && new Date(a.due_at) < now).length,
    },
    slaPerformance: {
      adherenceRate: slaSummary.adherenceRate,
      slippageRate: slaSummary.slippageRate,
      onTrackCount: slaSummary.onTrackCount,
      atRiskCount: slaSummary.atRiskCount,
      breachedCount: slaSummary.breachedCount,
      avgStageHours: slaSummary.avgStageHours,
      byStage: slaSummary.byStage,
    },
    currencyBreakdown,
    stagePerformance,
    sourcePerformance: [...sourceMap.values()].sort((a, b) => b.wonAmount - a.wonAmount),
    ownerPerformance,
    revenueTrend,
    definitions: REPORT_DEFINITIONS,
    dateSemantics: {
      period: 'Interactive Demo snapshot anchored relative to today.',
      closedDeals: 'Attributed to actual close date.',
      revenue: 'Attributed to settled payment date (never invoice creation date).',
      pipeline: 'Open pipeline reflects live session state.',
    },
  };
}

export function createDemoApiClient(initialState = createDemoState()) {
  let state = initialState;

  const reset = () => {
    state = createDemoState();
    return state;
  };

  const request = async (endpoint, options = {}) => {
    const { method = 'GET', includeMeta = false } = options;
    const rawBody = options.body;
    const body = typeof rawBody === 'string' ? JSON.parse(rawBody) : (rawBody || {});
    const [path, rawQuery = ''] = endpoint.split('?');
    const query = new URLSearchParams(rawQuery);
    const id = query.get('id');

    if (path === '/dashboard') {
      const hydratedDeals = state.deals.map(d => hydrateDeal(state, d));
      const baseDeals = hydratedDeals.filter(d => d.currency === state.workspace.base_currency);
      const slaSummary = calculateSlaSummary({ deals: hydratedDeals, policies: state.slaPolicies, slaEvents: state.slaEvents, activities: state.activities, members: state.members });
      const trendDays = Math.min(30, Number(query.get('trendDays') || 7));
      const revenueTrend = Array.from({ length: trendDays }, (_, i) => {
        const d = new Date(Date.now() - (trendDays - 1 - i) * 86_400_000).toISOString().slice(0, 10);
        const rev = state.payments.filter(p => p.currency === state.workspace.base_currency && p.payment_date === d).reduce((s, p) => s + Number(p.amount), 0);
        return { date: d, leads: i % 3 === 0 ? 1 : 0, revenue: rev };
      });
      return {
        asOf: new Date().toISOString(),
        leads: { total: state.leads.length, newThisMonth: state.leads.length, qualified: state.leads.filter(l => l.stage === 'qualified').length, proposals: state.leads.filter(l => l.stage === 'proposal').length, closedWon: state.leads.filter(l => l.stage === 'closed-won').length },
        meetings: { upcoming: state.meetings.filter(m => new Date(m.date_time) >= new Date()).length },
        reminders: { overdue: state.activities.filter(a => !a.completed && !a.completed_at && a.due_at && new Date(a.due_at) < new Date()).length },
        invoices: {
          currency: state.workspace.base_currency,
          total: state.invoices.length,
          paid: state.invoices.filter(i => i.status === 'paid').length,
          draft: state.invoices.filter(i => i.status === 'draft').length,
          overdue: state.invoices.filter(i => i.status === 'overdue').length,
          totalRevenue: state.payments.filter(p => p.currency === state.workspace.base_currency).reduce((s, p) => s + Number(p.amount), 0),
          outstanding: state.invoices.filter(i => i.currency === state.workspace.base_currency && !['paid', 'cancelled', 'void'].includes(i.status)).reduce((s, i) => s + Number(i.balance_due), 0),
        },
        deals: {
          currency: state.workspace.base_currency,
          openPipelineAmount: baseDeals.filter(d => d.status === 'open').reduce((s, d) => s + Number(d.amount), 0),
          weightedPipelineAmount: baseDeals.filter(d => d.status === 'open').reduce((s, d) => s + Number(d.amount) * Number(d.probability) / 100, 0),
          closedWonAmount: baseDeals.filter(d => d.status === 'won').reduce((s, d) => s + Number(d.amount), 0),
          closedLostAmount: baseDeals.filter(d => d.status === 'lost').reduce((s, d) => s + Number(d.amount), 0),
        },
        sla: { adherenceRate: slaSummary.adherenceRate, slippageRate: slaSummary.slippageRate, atRiskCount: slaSummary.atRiskCount, breachedCount: slaSummary.breachedCount, onTrackCount: slaSummary.onTrackCount },
        revenueTrend,
      };
    }

    if (path === '/team') {
      if (query.get('view') === 'invitations') return { invitations: [] };
      if (method === 'POST' && body.action === 'rename' && body.name) {
        state.workspace = { ...state.workspace, name: body.name };
        return state.workspace;
      }
      return { workspace: state.workspace, members: state.members, invitations: [], workspaces: [state.workspace] };
    }

    if (path === '/pipelines') return paginateResponse(state.pipelines, query, includeMeta);

    if (path === '/leads') {
      if (method === 'GET') return paginateResponse(state.leads, query, includeMeta);
      if (method === 'POST') {
        const created = { id: randomId(), ...body, notes: body.notes || [], reminders: body.reminders || [], quote_items: body.quote_items || [], created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        state.leads = [created, ...state.leads];
        return created;
      }
      if (method === 'PUT' && id) {
        state.leads = state.leads.map(l => l.id === id ? { ...l, ...body, updated_at: new Date().toISOString() } : l);
        return state.leads.find(l => l.id === id);
      }
      if (method === 'DELETE' && id) {
        state.leads = state.leads.filter(l => l.id !== id);
        return null;
      }
    }

    if (path === '/leads/convert' && method === 'POST') {
      const lead = state.leads.find(l => l.id === body.lead_id);
      if (!lead) throw new Error('Lead not found.');
      const deal = {
        id: randomId(), name: `${lead.company || lead.name} Advisory Opportunity`,
        account_id: state.accounts[0]?.id || null, primary_contact_id: state.contacts[0]?.id || null,
        owner_user_id: DEMO_USER.id, pipeline_id: DEMO_PIPELINE_ID, stage_id: state.stages[0].id,
        source_lead_id: lead.id, amount: 450000, currency: state.workspace.base_currency, probability: 10,
        status: 'open', forecast_category: 'pipeline', lead_source: lead.source || 'Inbound',
        stage_entered_at: new Date().toISOString(), sla_due_at: new Date(Date.now() + 48 * 3_600_000).toISOString(),
        created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
      };
      state.deals = [deal, ...state.deals];
      return hydrateDeal(state, deal);
    }

    if (path === '/accounts') {
      if (method === 'GET') return paginateResponse(state.accounts.map(a => hydrateAccount(state, a)), query, includeMeta);
      if (method === 'POST') {
        const created = { id: randomId(), ...body, owner_user_id: DEMO_USER.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        state.accounts = [created, ...state.accounts];
        return hydrateAccount(state, created);
      }
      if (method === 'PUT' && id) {
        state.accounts = state.accounts.map(a => a.id === id ? { ...a, ...body, updated_at: new Date().toISOString() } : a);
        return hydrateAccount(state, state.accounts.find(a => a.id === id));
      }
    }

    if (path === '/contacts') {
      if (method === 'GET') return paginateResponse(state.contacts.map(c => hydrateContact(state, c)), query, includeMeta);
      if (method === 'POST') {
        const created = { id: randomId(), ...body, owner_user_id: DEMO_USER.id, updated_at: new Date().toISOString() };
        state.contacts = [created, ...state.contacts];
        return hydrateContact(state, created);
      }
      if (method === 'PUT' && id) {
        state.contacts = state.contacts.map(c => c.id === id ? { ...c, ...body, updated_at: new Date().toISOString() } : c);
        return hydrateContact(state, state.contacts.find(c => c.id === id));
      }
    }

    if (path === '/deals') {
      if (method === 'GET') {
        if (id) return hydrateDeal(state, state.deals.find(d => d.id === id) || state.deals[0]);
        return paginateResponse(state.deals.map(d => hydrateDeal(state, d)), query, includeMeta);
      }
      if (method === 'POST') {
        const stage = state.stages.find(s => s.id === body.stage_id) || state.stages[0];
        const policy = state.slaPolicies.find(p => p.stage_id === stage.id && p.is_active);
        const now = new Date();
        const created = {
          id: randomId(), ...body, owner_user_id: body.owner_user_id || DEMO_USER.id,
          pipeline_id: body.pipeline_id || DEMO_PIPELINE_ID, stage_id: stage.id,
          currency: body.currency || state.workspace.base_currency,
          probability: body.probability ?? stage.probability,
          status: stage.is_closed_won ? 'won' : stage.is_closed_lost ? 'lost' : 'open',
          stage_entered_at: now.toISOString(),
          sla_due_at: policy && !stage.is_closed_won && !stage.is_closed_lost ? new Date(now.getTime() + policy.max_stage_hours * 3_600_000).toISOString() : null,
          created_at: now.toISOString(), updated_at: now.toISOString(),
        };
        state.deals = [created, ...state.deals];
        return hydrateDeal(state, created);
      }
      if (method === 'PUT' && id) {
        const existing = state.deals.find(d => d.id === id);
        if (!existing) throw new Error('Deal not found.');
        const nextStage = body.stage_id ? state.stages.find(s => s.id === body.stage_id) : state.stages.find(s => s.id === existing.stage_id);
        const stageChanged = nextStage && nextStage.id !== existing.stage_id;
        const nextStatus = body.status || (nextStage?.is_closed_won ? 'won' : nextStage?.is_closed_lost ? 'lost' : 'open');
        const nextPolicy = nextStage ? state.slaPolicies.find(p => p.stage_id === nextStage.id && p.is_active) : null;
        const now = new Date();
        const updated = {
          ...existing, ...body,
          stage_id: nextStage?.id || existing.stage_id,
          status: nextStatus,
          probability: body.probability ?? (stageChanged ? nextStage?.probability : existing.probability),
          stage_entered_at: stageChanged ? now.toISOString() : existing.stage_entered_at,
          sla_due_at: nextStatus !== 'open' ? null : stageChanged
            ? (nextPolicy ? new Date(now.getTime() + nextPolicy.max_stage_hours * 3_600_000).toISOString() : null)
            : existing.sla_due_at,
          updated_at: now.toISOString(),
        };
        if (stageChanged && nextPolicy?.auto_create_reminder && nextStatus === 'open') {
          state.activities = [{
            id: randomId(), type: 'follow_up',
            subject: `SLA follow-up: ${updated.name} (${nextStage.name})`,
            message: `Auto-created stage-transition reminder (${nextPolicy.follow_up_cadence_hours}h cadence).`,
            due_at: new Date(now.getTime() + nextPolicy.follow_up_cadence_hours * 3_600_000).toISOString(),
            completed: false, completed_at: null, priority: 'high', owner_user_id: updated.owner_user_id,
            deal_id: updated.id, source_type: 'sla_reminder', created_at: now.toISOString(),
          }, ...state.activities];
        }
        state.deals = state.deals.map(d => d.id === id ? updated : d);
        return hydrateDeal(state, updated);
      }
    }

    if (path === '/sla') {
      if (method === 'GET') {
        const hydratedDeals = state.deals.map(d => hydrateDeal(state, d));
        const summary = calculateSlaSummary({ deals: hydratedDeals, policies: state.slaPolicies, slaEvents: state.slaEvents, activities: state.activities, members: state.members });
        const enrichedEvents = state.slaEvents.map(event => ({
          ...event,
          owner_email: state.members.find(m => m.user_id === event.owner_user_id)?.email || 'Workspace Member',
        }));
        return {
          policies: state.slaPolicies,
          stages: state.stages.filter(s => !s.is_closed_won && !s.is_closed_lost),
          defaults: DEFAULT_CONSULTING_SLA_POLICIES,
          summary,
          recentEvents: enrichedEvents,
          canManage: true,
        };
      }
      if (method === 'PUT') {
        if (body.action === 'seed_defaults') return { createdCount: 0, policies: state.slaPolicies };
        state.slaPolicies = state.slaPolicies.map(policy => policy.stage_id === body.stage_id
          ? { ...policy, ...body, updated_at: new Date().toISOString() }
          : policy);
        // Recompute open deal deadlines for the edited stage.
        const updatedPolicy = state.slaPolicies.find(p => p.stage_id === body.stage_id);
        if (updatedPolicy) {
          state.deals = state.deals.map(deal => deal.stage_id === body.stage_id && deal.status === 'open'
            ? {
              ...deal,
              sla_due_at: updatedPolicy.is_active !== false
                ? new Date(new Date(deal.stage_entered_at || deal.created_at).getTime() + Number(updatedPolicy.max_stage_hours) * 3_600_000).toISOString()
                : null,
            }
            : deal);
        }
        return updatedPolicy;
      }
    }

    if (path === '/activities') {
      if (method === 'GET') {
        const bucket = query.get('bucket') || 'all';
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const endOfDay = startOfDay + 86_400_000;
        let rows = [...state.activities];
        if (bucket === 'overdue') rows = rows.filter(a => !a.completed && !a.completed_at && a.due_at && new Date(a.due_at).getTime() < now.getTime());
        if (bucket === 'today') rows = rows.filter(a => !a.completed && !a.completed_at && (!a.due_at || (new Date(a.due_at).getTime() >= startOfDay && new Date(a.due_at).getTime() < endOfDay)));
        if (bucket === 'upcoming') rows = rows.filter(a => !a.completed && !a.completed_at && a.due_at && new Date(a.due_at).getTime() >= endOfDay);
        if (bucket === 'completed') rows = rows.filter(a => a.completed || a.completed_at);
        return paginateResponse(rows, query, includeMeta);
      }
      if (method === 'POST') {
        const created = { id: randomId(), ...body, completed: false, completed_at: null, owner_user_id: body.owner_user_id || DEMO_USER.id, created_at: new Date().toISOString() };
        state.activities = [created, ...state.activities];
        return created;
      }
      if (method === 'PUT' && id) {
        const completedAt = body.completed ? new Date().toISOString() : null;
        state.activities = state.activities.map(a => a.id === id ? { ...a, ...body, completed_at: completedAt } : a);
        return state.activities.find(a => a.id === id);
      }
    }

    if (path === '/notes' && method === 'POST') {
      return { id: randomId(), ...body, created_at: new Date().toISOString() };
    }

    if (path === '/saved-views') {
      if (method === 'GET') return paginateResponse(state.savedViews, query, includeMeta);
      if (method === 'POST') {
        const created = { id: randomId(), ...body };
        state.savedViews = [created, ...state.savedViews];
        return created;
      }
    }

    if (path === '/customers') return paginateResponse(state.customers, query, includeMeta);

    if (path === '/meetings') {
      if (method === 'GET') return paginateResponse(state.meetings, query, includeMeta);
      if (method === 'POST') {
        const created = { id: randomId(), ...body, sync_status: 'local', created_at: new Date().toISOString() };
        state.meetings = [created, ...state.meetings];
        return created;
      }
      if (method === 'PUT' && id) {
        state.meetings = state.meetings.map(m => m.id === id ? { ...m, ...body } : m);
        return state.meetings.find(m => m.id === id);
      }
      if (method === 'DELETE' && id) {
        state.meetings = state.meetings.filter(m => m.id !== id);
        return null;
      }
    }

    if (path === '/quotes') {
      if (method === 'GET') {
        if (id) return state.quotes.find(q => q.id === id) || null;
        return paginateResponse(state.quotes, query, includeMeta);
      }
      if (method === 'POST') {
        const items = body.items || [];
        const subtotal = items.reduce((s, item) => s + Number(item.quantity || 1) * Number(item.unit_price || 0), 0);
        const taxRate = (body.tax_components || []).reduce((s, t) => s + Number(t.rate || 0), 0);
        const taxAmount = Math.round(subtotal * taxRate) / 100;
        const created = {
          id: randomId(), quote_number: `QUO-2026-000${state.quotes.length + 16}`, version: 1,
          deal_id: body.deal_id, deal_name: state.deals.find(d => d.id === body.deal_id)?.name || 'Deal',
          status: 'draft', currency: body.currency || state.workspace.base_currency,
          issue_date: body.issue_date, expiry_date: body.expiry_date, items,
          subtotal, tax_components: body.tax_components || [], tax_amount: taxAmount,
          total_amount: subtotal + taxAmount, terms: body.terms, created_at: new Date().toISOString(),
        };
        state.quotes = [created, ...state.quotes];
        return created;
      }
    }

    if (path === '/quotes/actions' && method === 'POST') {
      const nextStatus = ({ send: 'sent', accept: 'accepted', reject: 'rejected', cancel: 'cancelled', view: 'viewed' })[body.action];
      state.quotes = state.quotes.map(q => q.id === body.quote_id ? { ...q, status: nextStatus || q.status, rejection_reason: body.reason || q.rejection_reason } : q);
      return state.quotes.find(q => q.id === body.quote_id);
    }

    if (path === '/invoices') {
      if (method === 'GET') {
        if (id) {
          const found = state.invoices.find(i => i.id === id);
          if (!found) throw new Error('Invoice not found.');
          return { ...found, payments: state.payments.filter(p => p.invoice_id === id), deliveries: [] };
        }
        return paginateResponse(state.invoices, query, includeMeta);
      }
      if (method === 'POST') {
        const items = (body.items || []).map(item => ({ ...item, amount: Number(item.quantity || 1) * Number(item.rate ?? item.unit_price ?? 0) }));
        const subtotal = items.reduce((s, item) => s + item.amount, 0);
        const taxRate = (body.tax_components || []).reduce((s, t) => s + Number(t.rate || 0), 0);
        const taxAmount = Math.round(subtotal * taxRate) / 100;
        const total = subtotal + taxAmount;
        const customer = state.customers.find(c => c.id === body.customer_id) || state.leads.find(l => l.id === body.customer_id);
        const created = {
          id: randomId(), invoice_number: `INV-2026-00${state.invoices.length + 105}`,
          customer_id: body.customer_id, customer_name: customer?.name || 'Client',
          deal_id: body.deal_id || null, deal_name: state.deals.find(d => d.id === body.deal_id)?.name || null,
          invoice_date: body.invoice_date, due_date: body.due_date, status: 'draft',
          currency: body.currency || state.workspace.base_currency, items,
          subtotal, tax_rate: taxRate, tax_components: body.tax_components || [], tax_amount: taxAmount,
          discount_amount: 0, total_amount: total, amount_paid: 0, credited_amount: 0, balance_due: total,
          created_at: new Date().toISOString(), payments: [], deliveries: [],
        };
        state.invoices = [created, ...state.invoices];
        return created;
      }
    }

    if (path === '/invoices/actions' && method === 'POST') {
      state.invoices = state.invoices.map(inv => {
        if (inv.id !== body.invoice_id) return inv;
        if (body.action === 'void' || body.action === 'cancel') return { ...inv, status: body.action === 'void' ? 'void' : 'cancelled', balance_due: 0 };
        if (body.action === 'credit_note') {
          const credit = Number(body.amount || 0);
          const credited = Number(inv.credited_amount || 0) + credit;
          const balance = Math.max(0, Number(inv.total_amount) - Number(inv.amount_paid) - credited);
          return { ...inv, credited_amount: credited, balance_due: balance, status: balance === 0 ? 'paid' : inv.status };
        }
        return inv;
      });
      const updated = state.invoices.find(i => i.id === body.invoice_id);
      return { invoice: { ...updated, payments: state.payments.filter(p => p.invoice_id === updated.id), deliveries: [] } };
    }

    if (path === '/payments') {
      if (method === 'GET') return paginateResponse(state.payments, query, includeMeta);
      if (method === 'POST') {
        const inv = state.invoices.find(i => i.id === body.invoice_id);
        if (!inv) throw new Error('Invoice not found.');
        const payment = { id: randomId(), ...body, invoice_number: inv.invoice_number, status: 'settled', created_at: new Date().toISOString() };
        state.payments = [payment, ...state.payments];
        const nextPaid = Number(inv.amount_paid || 0) + Number(body.amount || 0);
        const nextBal = Math.max(0, Number(inv.total_amount) - nextPaid - Number(inv.credited_amount || 0));
        state.invoices = state.invoices.map(i => i.id === inv.id ? { ...i, amount_paid: nextPaid, balance_due: nextBal, status: nextBal === 0 ? 'paid' : 'partial' } : i);
        return payment;
      }
    }

    if (path === '/financial-settings') {
      if (method === 'PUT') {
        state.workspace = { ...state.workspace, ...body };
      }
      return { ...state.workspace, role: 'owner' };
    }

    if (path === '/reports') return buildReports(state, query);
    if (path === '/reports/export') {
      const currency = (query.get('currency') || state.workspace.base_currency).toUpperCase();
      const rows = state.deals.filter(d => d.currency === currency).map(d => {
        const hd = hydrateDeal(state, d);
        return { Deal: hd.name, Account: hd.account?.name || '', Stage: hd.stage_name || '', Status: hd.status, Amount: hd.amount, Currency: hd.currency, SLA: hd.sla?.state || 'none', Owner: hd.owner_email };
      });
      return { columns: ['Deal', 'Account', 'Stage', 'Status', 'Amount', 'Currency', 'SLA', 'Owner'], rows, truncated: false };
    }

    if (path === '/goals') {
      if (method === 'GET') {
        const todayStr = new Date().toISOString().slice(0, 10);
        const mapped = state.goals.map(goal => {
          let actual = 0;
          let forecast = 0;
          if (goal.metric === 'won_revenue') {
            actual = state.deals.filter(d => d.status === 'won' && d.currency === goal.currency).reduce((s, d) => s + Number(d.amount), 0);
            forecast = actual + state.deals.filter(d => d.status === 'open' && d.currency === goal.currency).reduce((s, d) => s + Number(d.amount) * Number(d.probability) / 100, 0);
          } else if (goal.metric === 'collected_revenue') {
            actual = state.payments.filter(p => p.status === 'settled' && p.currency === goal.currency).reduce((s, p) => s + Number(p.amount), 0);
            forecast = actual + state.invoices.filter(i => i.currency === goal.currency && !['paid', 'cancelled', 'void'].includes(i.status)).reduce((s, i) => s + Number(i.balance_due), 0);
          } else if (goal.metric === 'deals_won') {
            actual = state.deals.filter(d => d.status === 'won' && (goal.scope === 'team' || d.owner_user_id === goal.owner_user_id)).length;
            forecast = actual + state.deals.filter(d => d.status === 'open' && (goal.scope === 'team' || d.owner_user_id === goal.owner_user_id)).reduce((s, d) => s + Number(d.probability) / 100, 0);
          }
          return {
            ...goal,
            progress: calculateGoalProgress(goal, { actual, forecast }, todayStr),
            metricDefinition: GOAL_METRICS[goal.metric],
          };
        });
        return { data: mapped, definitions: GOAL_METRICS, permissions: { canManage: true }, pagination: { page: 1, pageSize: 100, total: mapped.length, totalPages: 1, hasMore: false } };
      }
      if (method === 'POST') {
        const created = { id: randomId(), ...body, status: 'active', owner_email: state.members.find(m => m.user_id === body.owner_user_id)?.email || 'Team' };
        state.goals = [created, ...state.goals];
        return created;
      }
      if (method === 'DELETE' && id) {
        state.goals = state.goals.filter(g => g.id !== id);
        return null;
      }
    }

    if (path === '/messages') {
      if (method === 'GET') return paginateResponse(state.messages, query, includeMeta);
      if (method === 'POST') {
        const created = { id: randomId(), ...body, status: 'delivered', provider: 'demo', provider_message_id: `sim_${Date.now()}`, target: { resource: 'deal', id: body.deal_id || body.lead_id || body.contact_id || body.account_id, name: 'Simulated CRM record' }, created_at: new Date().toISOString() };
        state.messages = [created, ...state.messages];
        return created;
      }
    }

    if (path === '/email-templates') {
      if (method === 'GET') return paginateResponse(state.emailTemplates.filter(t => t.is_active), query, includeMeta);
      if (method === 'POST') {
        const created = { id: randomId(), ...body, is_active: true };
        state.emailTemplates = [created, ...state.emailTemplates];
        return created;
      }
      if (method === 'DELETE' && id) {
        state.emailTemplates = state.emailTemplates.map(t => t.id === id ? { ...t, is_active: false } : t);
        return null;
      }
    }

    if (path === '/communication-status') {
      return {
        email: { provider: 'demo', configured: true, sandboxMode: true, fromAddress: 'Simulated Demo Mode (no real emails sent)', configurationError: null },
        calendar: { providerConfigured: false, connected: false, configured: false, message: 'Google Calendar OAuth is disabled in Interactive Demo Mode.' },
      };
    }

    if (path === '/notifications') {
      if (method === 'GET') {
        return { items: state.notifications, unreadCount: state.notifications.filter(n => n.status === 'unread').length };
      }
      if (method === 'PUT') {
        if (body.action === 'read_all') state.notifications = state.notifications.map(n => ({ ...n, status: 'read' }));
        if (body.action === 'read' && body.id) state.notifications = state.notifications.map(n => n.id === body.id ? { ...n, status: 'read' } : n);
        return { ok: true };
      }
    }

    if (path === '/automations') {
      if (method === 'GET') {
        return {
          rules: state.automationRules,
          jobs: state.automationJobs,
          audit: [
            { id: 'aud-1', action: 'automation.template_installed', actor_user_id: DEMO_USER.id, actor_email: DEMO_USER.primaryEmailAddress.emailAddress, created_at: new Date(Date.now() - 86_400_000).toISOString() },
          ],
          capabilities: { triggers: ['lead_created', 'deal_stage_changed', 'activity_overdue', 'invoice_overdue', 'deal_won', 'sla_at_risk', 'sla_breached'], actions: ['assign_owner', 'create_activity', 'create_notification', 'send_template_email', 'update_stage'] },
          canManage: true,
        };
      }
      if (method === 'POST') {
        const created = { id: randomId(), ...body, run_count: 0, succeeded_count: 0, failed_count: 0, updated_at: new Date().toISOString() };
        state.automationRules = [created, ...state.automationRules];
        return created;
      }
      if (method === 'PUT') {
        if (body.action === 'run_now') return { processed: 0, results: [] };
        if (body.action === 'install_templates') return { installedCount: 0, installed: [] };
        if (body.action === 'retry_job') {
          state.automationJobs = state.automationJobs.map(j => j.id === body.job_id ? { ...j, status: 'succeeded', last_error: null, completed_at: new Date().toISOString() } : j);
          return { id: body.job_id, status: 'succeeded' };
        }
        if (id) {
          state.automationRules = state.automationRules.map(r => r.id === id ? { ...r, ...body, updated_at: new Date().toISOString() } : r);
          return state.automationRules.find(r => r.id === id);
        }
      }
      if (method === 'DELETE' && id) {
        state.automationRules = state.automationRules.map(r => r.id === id ? { ...r, status: 'archived' } : r);
        return null;
      }
    }

    if (path === '/search') {
      const q = (query.get('q') || '').toLowerCase();
      if (q.length < 2) return [];
      const hits = [
        ...state.deals.filter(d => d.name.toLowerCase().includes(q)).map(d => ({ type: 'deal', id: d.id, title: d.name, subtitle: `${d.currency} ${d.amount}`, route: '/sales/deals' })),
        ...state.accounts.filter(a => a.name.toLowerCase().includes(q)).map(a => ({ type: 'account', id: a.id, title: a.name, subtitle: a.industry, route: '/sales/accounts' })),
        ...state.contacts.filter(c => c.name.toLowerCase().includes(q)).map(c => ({ type: 'contact', id: c.id, title: c.name, subtitle: c.email, route: '/sales/contacts' })),
        ...state.leads.filter(l => l.name.toLowerCase().includes(q) || l.company?.toLowerCase().includes(q)).map(l => ({ type: 'lead', id: l.id, title: l.name, subtitle: l.company, route: '/sales/leads' })),
        ...state.invoices.filter(i => i.invoice_number.toLowerCase().includes(q) || i.customer_name?.toLowerCase().includes(q)).map(i => ({ type: 'invoice', id: i.id, title: i.invoice_number, subtitle: i.customer_name, route: '/invoices' })),
      ];
      return hits.slice(0, 10);
    }

    if (path === '/duplicates') return [];
    if (path === '/imports') return { summary: { total: 0, valid: 0, errors: 0 }, rows: [], imported: 0 };
    if (path === '/send-invoice-email') return { messageId: `sim_inv_${Date.now()}`, deliveryId: randomId(), status: 'sent' };

    return [];
  };

  const requestPage = async (endpoint, options = {}) => request(endpoint, { ...options, includeMeta: true });

  return { request, requestPage, reset, getState: () => state };
}
