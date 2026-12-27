import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateSlaSummary, computeSlaStatus, isActionableActivity } from '../../server/sla.js';
import { formatDate, formatMemberLabel, formatMoney } from '../../src/lib/format.js';

const NOW = new Date('2026-12-27T12:00:00Z');
const POLICY_48H = { stage_id: 's-new', max_stage_hours: 48, is_active: true };

test('computeSlaStatus classifies on_track, at_risk (>=75%), breached, and closed deals', () => {
  const onTrack = computeSlaStatus({ status: 'open', stage_entered_at: '2026-12-27T00:00:00Z' }, POLICY_48H, NOW);
  assert.equal(onTrack.state, 'on_track');
  assert.equal(onTrack.percentElapsed, 25);

  const atRisk = computeSlaStatus({ status: 'open', stage_entered_at: '2026-12-25T20:00:00Z' }, POLICY_48H, NOW);
  assert.equal(atRisk.state, 'at_risk');
  assert.ok(atRisk.percentElapsed >= 75);

  const breached = computeSlaStatus({ status: 'open', stage_entered_at: '2026-12-25T00:00:00Z' }, POLICY_48H, NOW);
  assert.equal(breached.state, 'breached');
  assert.equal(breached.hoursOverdue, 12);

  const closed = computeSlaStatus({ status: 'won', stage_entered_at: '2026-12-20T00:00:00Z' }, POLICY_48H, NOW);
  assert.equal(closed.state, 'none');
});

test('calculateSlaSummary calculates exact historical adherence and follow-up slippage rates', () => {
  const summary = calculateSlaSummary({
    deals: [
      { id: 'd1', status: 'open', stage_id: 's-new', stage_entered_at: '2026-12-27T00:00:00Z', owner_user_id: 'u1' },
      { id: 'd2', status: 'open', stage_id: 's-new', stage_entered_at: '2026-12-24T00:00:00Z', owner_user_id: 'u2' },
    ],
    policies: [POLICY_48H],
    slaEvents: [
      { event_type: 'stage_sla_met', hours_elapsed: 24 },
      { event_type: 'stage_sla_met', hours_elapsed: 36 },
      { event_type: 'stage_sla_met', hours_elapsed: 40 },
      { event_type: 'stage_sla_breached', hours_elapsed: 60 },
    ],
    activities: [
      { type: 'follow_up', due_at: '2026-12-26T12:00:00Z', completed_at: null }, // slipped (overdue)
      { type: 'task', due_at: '2026-12-25T12:00:00Z', completed_at: '2026-12-25T10:00:00Z' }, // on time
      { type: 'call', due_at: '2026-12-26T00:00:00Z', completed_at: '2026-12-26T05:00:00Z' }, // slipped (late)
      { type: 'meeting_scheduled', due_at: '2026-12-20T00:00:00Z', completed_at: null }, // system log ignored
    ],
  }, NOW);

  assert.equal(summary.adherenceRate, 75);
  assert.equal(summary.breachedCount, 1);
  assert.equal(summary.onTrackCount, 1);
  assert.equal(summary.dueFollowUpsCount, 3);
  assert.equal(summary.slippedFollowUpsCount, 2);
  assert.equal(summary.slippageRate, 66.7);
});

test('isActionableActivity excludes system audit logs to avoid DealDetailDrawer contradictions', () => {
  assert.equal(isActionableActivity({ type: 'meeting_scheduled', completed: false }), false);
  assert.equal(isActionableActivity({ type: 'lead_created', completed: false }), false);
  assert.equal(isActionableActivity({ type: 'follow_up', completed: false }), true);
  assert.equal(isActionableActivity({ type: 'call', completed: true }), false);
});

test('format helpers prevent raw Clerk IDs and raw ISO timestamps', () => {
  assert.equal(formatMemberLabel('user_3GR8hgpXrdZJBGaFKyyJKwOppQM'), 'Workspace Member');
  assert.equal(formatMemberLabel('ananya@example.test'), 'ananya@example.test');
  assert.doesNotMatch(formatDate('2026-07-28T00:00:00.000Z'), /T00:00:00/);
  assert.match(formatMoney(1250000, 'INR'), /12,50,000/);
});
