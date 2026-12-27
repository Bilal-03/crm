export const DEFAULT_CONSULTING_SLA_POLICIES = Object.freeze({
  new: {
    name: 'New Lead — Initial Qualification',
    first_response_hours: 4,
    max_stage_hours: 48,
    follow_up_cadence_hours: 24,
    escalate_to_role: 'admin',
    auto_create_reminder: true,
  },
  qualified: {
    name: 'Qualified — Discovery & Scoping',
    first_response_hours: null,
    max_stage_hours: 120,
    follow_up_cadence_hours: 48,
    escalate_to_role: 'admin',
    auto_create_reminder: true,
  },
  'follow-up': {
    name: 'Follow-up — Stakeholder Alignment',
    first_response_hours: null,
    max_stage_hours: 168,
    follow_up_cadence_hours: 72,
    escalate_to_role: 'admin',
    auto_create_reminder: true,
  },
  proposal: {
    name: 'Proposal — Commercial Review',
    first_response_hours: null,
    max_stage_hours: 240,
    follow_up_cadence_hours: 72,
    escalate_to_role: 'owner',
    auto_create_reminder: true,
  },
});

export const ACTIONABLE_ACTIVITY_TYPES = Object.freeze([
  'task', 'call', 'meeting', 'email', 'follow_up', 'reminder',
]);

export function isActionableActivity(activity) {
  if (!activity || activity.completed || activity.completed_at) return false;
  const type = String(activity.type || '').toLowerCase();
  if (ACTIONABLE_ACTIVITY_TYPES.includes(type)) return true;
  // Treat activities with an explicit due_at as actionable follow-ups unless they are pure logs.
  return Boolean(activity.due_at) && !type.endsWith('_created') && !type.endsWith('_updated') && !type.endsWith('_deleted');
}

export function computeSlaStatus(deal, policy, now = new Date()) {
  if (!deal || deal.status !== 'open') {
    return { state: 'none', hoursElapsed: 0, hoursRemaining: null, hoursOverdue: 0, percentElapsed: 0, targetHours: null, dueAt: null, reason: null };
  }
  const activePolicy = policy && policy.is_active !== false ? policy : null;
  const targetHours = activePolicy ? Number(activePolicy.max_stage_hours) : null;
  const enteredIso = deal.stage_entered_at || deal.updated_at || deal.created_at;
  const enteredMs = enteredIso ? new Date(enteredIso).getTime() : NaN;
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();

  let dueMs = deal.sla_due_at ? new Date(deal.sla_due_at).getTime() : NaN;
  if (!Number.isFinite(dueMs) && targetHours && Number.isFinite(enteredMs)) {
    dueMs = enteredMs + targetHours * 3_600_000;
  }

  if (!Number.isFinite(dueMs) || !targetHours) {
    return { state: 'none', hoursElapsed: Number.isFinite(enteredMs) ? round1(Math.max(0, (nowMs - enteredMs) / 3_600_000)) : 0, hoursRemaining: null, hoursOverdue: 0, percentElapsed: 0, targetHours: null, dueAt: null, reason: null };
  }

  const effectiveStartMs = Number.isFinite(enteredMs) ? enteredMs : dueMs - targetHours * 3_600_000;
  const elapsedHours = Math.max(0, (nowMs - effectiveStartMs) / 3_600_000);
  const remainingHours = (dueMs - nowMs) / 3_600_000;
  const percentElapsed = Math.min(999, Math.round((elapsedHours / targetHours) * 100));

  if (remainingHours < 0) {
    return {
      state: 'breached',
      hoursElapsed: round1(elapsedHours),
      hoursRemaining: 0,
      hoursOverdue: round1(Math.abs(remainingHours)),
      percentElapsed,
      targetHours,
      dueAt: new Date(dueMs).toISOString(),
      reason: `Exceeded ${formatDuration(targetHours)} stage SLA by ${formatDuration(Math.abs(remainingHours))}`,
    };
  }
  if (percentElapsed >= 75) {
    return {
      state: 'at_risk',
      hoursElapsed: round1(elapsedHours),
      hoursRemaining: round1(remainingHours),
      hoursOverdue: 0,
      percentElapsed,
      targetHours,
      dueAt: new Date(dueMs).toISOString(),
      reason: `${formatDuration(remainingHours)} left before ${formatDuration(targetHours)} stage SLA`,
    };
  }
  return {
    state: 'on_track',
    hoursElapsed: round1(elapsedHours),
    hoursRemaining: round1(remainingHours),
    hoursOverdue: 0,
    percentElapsed,
    targetHours,
    dueAt: new Date(dueMs).toISOString(),
    reason: `${formatDuration(remainingHours)} remaining of ${formatDuration(targetHours)} SLA`,
  };
}

export function calculateSlaSummary({ deals = [], policies = [], slaEvents = [], activities = [], members = [] } = {}, now = new Date()) {
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const policyByStage = new Map(policies.filter(item => item.is_active !== false).map(item => [item.stage_id, item]));
  const memberLabel = new Map(members.map(member => [member.user_id, member.email || member.display_name || 'Workspace Member']));

  const openDeals = deals.filter(deal => deal.status === 'open');
  const enriched = openDeals.map(deal => ({
    ...deal,
    owner_label: deal.owner_email || memberLabel.get(deal.owner_user_id) || 'Workspace Member',
    sla: deal.sla?.state && deal.sla.state !== 'undefined' ? deal.sla : computeSlaStatus(deal, policyByStage.get(deal.stage_id), now),
  }));

  const breachedDeals = enriched.filter(deal => deal.sla.state === 'breached').sort((a, b) => (b.sla.hoursOverdue || 0) - (a.sla.hoursOverdue || 0));
  const atRiskDeals = enriched.filter(deal => deal.sla.state === 'at_risk').sort((a, b) => (a.sla.hoursRemaining ?? 9999) - (b.sla.hoursRemaining ?? 9999));
  const onTrackDeals = enriched.filter(deal => deal.sla.state === 'on_track');

  // Historical adherence from ledger events (falls back to open snapshot if ledger is empty).
  const metEvents = slaEvents.filter(event => event.event_type === 'stage_sla_met');
  const breachedEvents = slaEvents.filter(event => event.event_type === 'stage_sla_breached');
  const evaluatedEvents = metEvents.length + breachedEvents.length;
  const adherenceRate = evaluatedEvents > 0
    ? round1((metEvents.length / evaluatedEvents) * 100)
    : (enriched.filter(d => d.sla.state !== 'none').length > 0
      ? round1(((onTrackDeals.length + atRiskDeals.length) / enriched.filter(d => d.sla.state !== 'none').length) * 100)
      : 100);

  // Follow-up slippage: overdue actionable activities / all actionable activities with due_at <= now or completed late.
  const scheduledFollowUps = activities.filter(activity => activity.due_at && (
    ACTIONABLE_ACTIVITY_TYPES.includes(String(activity.type || '').toLowerCase()) || activity.source_type === 'automation_action'
  ));
  const dueOrPastFollowUps = scheduledFollowUps.filter(activity => new Date(activity.due_at).getTime() <= nowMs);
  const slippedFollowUps = dueOrPastFollowUps.filter(activity => {
    const dueMs = new Date(activity.due_at).getTime();
    if (!activity.completed && !activity.completed_at) return true;
    return new Date(activity.completed_at).getTime() > dueMs;
  });
  const slippageRate = dueOrPastFollowUps.length > 0
    ? round1((slippedFollowUps.length / dueOrPastFollowUps.length) * 100)
    : 0;

  const avgHoursList = [...metEvents, ...breachedEvents]
    .map(event => Number(event.hours_elapsed))
    .filter(value => Number.isFinite(value) && value >= 0);
  const avgStageHours = avgHoursList.length
    ? round1(avgHoursList.reduce((sum, value) => sum + value, 0) / avgHoursList.length)
    : round1(enriched.reduce((sum, deal) => sum + Number(deal.sla.hoursElapsed || 0), 0) / Math.max(enriched.length, 1));

  // Per-stage breakdown
  const stageMap = new Map();
  for (const deal of enriched) {
    const key = deal.stage_id || deal.stage_key || 'unknown';
    const current = stageMap.get(key) || {
      stageId: deal.stage_id,
      stageName: deal.stage_name || deal.stage?.name || deal.stage_key || 'Stage',
      targetHours: policyByStage.get(deal.stage_id)?.max_stage_hours ?? null,
      openDeals: 0,
      onTrack: 0,
      atRisk: 0,
      breached: 0,
      totalHoursElapsed: 0,
    };
    current.openDeals += 1;
    current.totalHoursElapsed += Number(deal.sla.hoursElapsed || 0);
    if (deal.sla.state === 'breached') current.breached += 1;
    else if (deal.sla.state === 'at_risk') current.atRisk += 1;
    else if (deal.sla.state === 'on_track') current.onTrack += 1;
    stageMap.set(key, current);
  }
  const byStage = [...stageMap.values()].map(item => ({
    ...item,
    avgHoursElapsed: round1(item.totalHoursElapsed / Math.max(item.openDeals, 1)),
    adherenceRate: item.openDeals > 0 ? round1(((item.openDeals - item.breached) / item.openDeals) * 100) : 100,
  }));

  return {
    adherenceRate,
    slippageRate,
    evaluatedEvents,
    metCount: metEvents.length,
    breachedEventsCount: breachedEvents.length,
    openTrackedCount: enriched.filter(d => d.sla.state !== 'none').length,
    onTrackCount: onTrackDeals.length,
    atRiskCount: atRiskDeals.length,
    breachedCount: breachedDeals.length,
    slippedFollowUpsCount: slippedFollowUps.length,
    dueFollowUpsCount: dueOrPastFollowUps.length,
    avgStageHours,
    breachedDeals,
    atRiskDeals,
    byStage,
  };
}

export async function ensureDefaultSlaPolicies(sql, workspaceId, pipelineId, userId) {
  const stages = await sql`
    SELECT id, key, name, is_closed_won, is_closed_lost
    FROM pipeline_stages
    WHERE workspace_id = ${workspaceId} AND pipeline_id = ${pipelineId}
      AND NOT is_closed_won AND NOT is_closed_lost
    ORDER BY position ASC
  `;
  const created = [];
  for (const stage of stages) {
    const preset = DEFAULT_CONSULTING_SLA_POLICIES[stage.key] || {
      name: `${stage.name} — Stage SLA`,
      first_response_hours: null,
      max_stage_hours: 120,
      follow_up_cadence_hours: 48,
      escalate_to_role: 'admin',
      auto_create_reminder: true,
    };
    const rows = await sql`
      INSERT INTO sla_policies (
        workspace_id, pipeline_id, stage_id, name, first_response_hours,
        max_stage_hours, follow_up_cadence_hours, escalate_to_role,
        auto_create_reminder, is_active, created_by, updated_by
      ) VALUES (
        ${workspaceId}, ${pipelineId}, ${stage.id}, ${preset.name},
        ${preset.first_response_hours}, ${preset.max_stage_hours},
        ${preset.follow_up_cadence_hours}, ${preset.escalate_to_role},
        ${preset.auto_create_reminder}, true, ${userId}, ${userId}
      )
      ON CONFLICT (workspace_id, stage_id) DO NOTHING
      RETURNING *
    `;
    if (rows[0]) created.push(rows[0]);
  }
  await recomputeOpenDealSlaDeadlines(sql, workspaceId);
  return created;
}

export async function recomputeOpenDealSlaDeadlines(sql, workspaceId, stageId = null) {
  await sql`
    UPDATE deals d
    SET sla_due_at = CASE
      WHEN p.id IS NOT NULL AND p.is_active THEN d.stage_entered_at + (p.max_stage_hours * INTERVAL '1 hour')
      ELSE NULL
    END
    FROM pipeline_stages s
    LEFT JOIN sla_policies p ON p.workspace_id = s.workspace_id AND p.stage_id = s.id
    WHERE d.workspace_id = ${workspaceId}
      AND d.status = 'open'
      AND s.id = d.stage_id
      AND s.workspace_id = d.workspace_id
      AND (${stageId}::uuid IS NULL OR d.stage_id = ${stageId})
  `;
}

export async function syncDealSlaOnStageChange(sql, {
  workspaceId,
  dealId,
  fromStageId = null,
  toStageId,
  ownerUserId,
  actorUserId,
  isOpen = true,
  changedAt = new Date().toISOString(),
  previousStageEnteredAt = null,
  previousSlaDueAt = null,
  dealName = 'Deal',
}) {
  const changedDate = new Date(changedAt);

  // Close out previous stage SLA if applicable.
  if (fromStageId && fromStageId !== toStageId) {
    const prevPolicies = await sql`
      SELECT id, max_stage_hours FROM sla_policies
      WHERE workspace_id = ${workspaceId} AND stage_id = ${fromStageId} AND is_active
      LIMIT 1
    `;
    const prevPolicy = prevPolicies[0];
    if (prevPolicy) {
      const startMs = previousStageEnteredAt ? new Date(previousStageEnteredAt).getTime() : changedDate.getTime();
      const dueMs = previousSlaDueAt ? new Date(previousSlaDueAt).getTime() : startMs + Number(prevPolicy.max_stage_hours) * 3_600_000;
      const elapsedHours = round1(Math.max(0, (changedDate.getTime() - startMs) / 3_600_000));
      const eventType = changedDate.getTime() <= dueMs ? 'stage_sla_met' : 'stage_sla_breached';
      await sql`
        INSERT INTO sla_events (
          workspace_id, deal_id, stage_id, policy_id, event_type,
          due_at, resolved_at, hours_elapsed, target_hours, owner_user_id
        ) VALUES (
          ${workspaceId}, ${dealId}, ${fromStageId}, ${prevPolicy.id}, ${eventType},
          ${new Date(dueMs).toISOString()}, ${changedDate.toISOString()},
          ${elapsedHours}, ${Number(prevPolicy.max_stage_hours)}, ${ownerUserId}
        )
        ON CONFLICT DO NOTHING
      `;
    }
  }

  if (!isOpen) {
    await sql`UPDATE deals SET sla_due_at = NULL WHERE id = ${dealId} AND workspace_id = ${workspaceId}`;
    return { slaDueAt: null, reminderCreated: false };
  }

  const nextPolicies = await sql`
    SELECT id, name, max_stage_hours, follow_up_cadence_hours, auto_create_reminder
    FROM sla_policies
    WHERE workspace_id = ${workspaceId} AND stage_id = ${toStageId} AND is_active
    LIMIT 1
  `;
  const nextPolicy = nextPolicies[0];
  const slaDueAt = nextPolicy
    ? new Date(changedDate.getTime() + Number(nextPolicy.max_stage_hours) * 3_600_000).toISOString()
    : null;

  await sql`
    UPDATE deals
    SET stage_entered_at = ${changedDate.toISOString()}, sla_due_at = ${slaDueAt}
    WHERE id = ${dealId} AND workspace_id = ${workspaceId}
  `;

  if (!nextPolicy) return { slaDueAt: null, reminderCreated: false };

  await sql`
    INSERT INTO sla_events (
      workspace_id, deal_id, stage_id, policy_id, event_type,
      due_at, hours_elapsed, target_hours, owner_user_id
    ) VALUES (
      ${workspaceId}, ${dealId}, ${toStageId}, ${nextPolicy.id}, 'stage_sla_started',
      ${slaDueAt}, 0, ${Number(nextPolicy.max_stage_hours)}, ${ownerUserId}
    )
    ON CONFLICT DO NOTHING
  `;

  let reminderCreated = false;
  if (nextPolicy.auto_create_reminder) {
    const dueFollowUp = new Date(changedDate.getTime() + Number(nextPolicy.follow_up_cadence_hours) * 3_600_000).toISOString();
    const subject = `SLA follow-up: ${dealName} (${nextPolicy.name})`.slice(0, 200);
    await sql`
      INSERT INTO activities (
        workspace_id, user_id, deal_id, type, subject, description, message,
        due_at, priority, owner_user_id, created_by, timestamp, source_type, source_id
      ) VALUES (
        ${workspaceId}, ${actorUserId || ownerUserId}, ${dealId}, 'follow_up',
        ${subject}, ${`Auto-created stage-transition reminder (${nextPolicy.follow_up_cadence_hours}h cadence).`},
        ${subject}, ${dueFollowUp}, 'high', ${ownerUserId}, ${actorUserId || ownerUserId},
        NOW(), 'sla_reminder', md5(${`${dealId}:${toStageId}:${changedDate.toISOString().slice(0, 13)}`})::uuid
      )
      ON CONFLICT (workspace_id, source_type, source_id)
        WHERE source_type IS NOT NULL AND source_id IS NOT NULL
      DO NOTHING
    `;
    reminderCreated = true;
  }

  return { slaDueAt, reminderCreated };
}

export function formatDuration(hours) {
  const value = Number(hours || 0);
  if (value >= 48) return `${round1(value / 24)}d`;
  if (value >= 1) return `${round1(value)}h`;
  return `${Math.max(1, Math.round(value * 60))}m`;
}

function round1(value) {
  return Math.round(Number(value || 0) * 10) / 10;
}
