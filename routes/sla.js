import { getDb } from '../server/db.js';
import { HttpError, json, withApiRoute } from '../server/http.js';
import { getActiveWorkspace } from '../server/workspaces.js';
import { canAccessAllRecords } from '../server/authorization.js';
import { enrichMemberEmails } from '../server/members.js';
import {
  calculateSlaSummary,
  computeSlaStatus,
  DEFAULT_CONSULTING_SLA_POLICIES,
  ensureDefaultSlaPolicies,
  recomputeOpenDealSlaDeadlines,
} from '../server/sla.js';

export default withApiRoute({
  methods: ['GET', 'PUT'],
  async handler({ req, res, userId }) {
    const sql = getDb();
    const workspace = await getActiveWorkspace(sql, userId, req.headers['x-workspace-id']);
    const accessAll = canAccessAllRecords(workspace);
    const canManage = ['owner', 'admin'].includes(workspace.role);

    if (req.method === 'GET') {
      const [policies, stages, deals, events, activities, rawMembers] = await Promise.all([
        sql`
          SELECT p.*, s.key AS stage_key, s.name AS stage_name, s.position AS stage_position,
                 s.color AS stage_color, pl.name AS pipeline_name
          FROM sla_policies p
          JOIN pipeline_stages s ON s.id = p.stage_id AND s.workspace_id = p.workspace_id
          JOIN pipelines pl ON pl.id = p.pipeline_id AND pl.workspace_id = p.workspace_id
          WHERE p.workspace_id = ${workspace.id}
          ORDER BY pl.name ASC, s.position ASC
        `,
        sql`
          SELECT s.id, s.pipeline_id, s.key, s.name, s.position, s.color, pl.name AS pipeline_name
          FROM pipeline_stages s
          JOIN pipelines pl ON pl.id = s.pipeline_id AND pl.workspace_id = s.workspace_id
          WHERE s.workspace_id = ${workspace.id} AND NOT s.is_closed_won AND NOT s.is_closed_lost
          ORDER BY pl.is_default DESC, pl.name ASC, s.position ASC
        `,
        sql`
          SELECT d.id, d.name, d.amount, d.currency, d.status, d.owner_user_id, d.pipeline_id,
                 d.stage_id, d.stage_entered_at, d.sla_due_at, d.first_response_at,
                 d.last_follow_up_at, d.expected_close_date, d.updated_at, d.created_at,
                 s.key AS stage_key, s.name AS stage_name, s.color AS stage_color,
                 a.name AS account_name
          FROM deals d
          JOIN pipeline_stages s ON s.id = d.stage_id AND s.workspace_id = d.workspace_id
          LEFT JOIN accounts a ON a.id = d.account_id AND a.workspace_id = d.workspace_id
          WHERE d.workspace_id = ${workspace.id}
            AND (${accessAll} OR d.owner_user_id = ${userId})
          ORDER BY d.sla_due_at ASC NULLS LAST, d.updated_at ASC
        `,
        sql`
          SELECT e.*, d.name AS deal_name, s.name AS stage_name
          FROM sla_events e
          LEFT JOIN deals d ON d.id = e.deal_id AND d.workspace_id = e.workspace_id
          LEFT JOIN pipeline_stages s ON s.id = e.stage_id AND s.workspace_id = e.workspace_id
          WHERE e.workspace_id = ${workspace.id}
            AND (${accessAll} OR e.owner_user_id = ${userId})
          ORDER BY e.created_at DESC
          LIMIT 50
        `,
        sql`
          SELECT id, type, subject, due_at, completed_at, owner_user_id, deal_id, source_type
          FROM activities
          WHERE workspace_id = ${workspace.id}
            AND (${accessAll} OR owner_user_id = ${userId})
            AND due_at IS NOT NULL
        `,
        sql`
          SELECT user_id, email, role FROM workspace_members WHERE workspace_id = ${workspace.id}
        `,
      ]);

      const members = await enrichMemberEmails(sql, workspace.id, rawMembers);
      const memberEmail = new Map(members.map(member => [member.user_id, member.email || 'Workspace Member']));
      const policyByStage = new Map(policies.map(policy => [policy.stage_id, policy]));

      const dealsWithSla = deals.map(deal => ({
        ...deal,
        owner_email: memberEmail.get(deal.owner_user_id) || 'Workspace Member',
        sla: computeSlaStatus(deal, policyByStage.get(deal.stage_id)),
      }));

      const summary = calculateSlaSummary({
        deals: dealsWithSla,
        policies,
        slaEvents: events,
        activities,
        members,
      });

      const enrichedEvents = events.map(event => ({
        ...event,
        owner_email: memberEmail.get(event.owner_user_id) || 'Workspace Member',
      }));

      return json(res, 200, {
        data: {
          policies,
          stages,
          defaults: DEFAULT_CONSULTING_SLA_POLICIES,
          summary,
          recentEvents: enrichedEvents,
          canManage,
        },
      });
    }

    if (!canManage) {
      throw new HttpError(403, 'sla_permission_denied', 'Only workspace owners and admins can configure SLA policies.');
    }

    const body = req.body || {};
    if (body.action === 'seed_defaults') {
      const pipelines = await sql`
        SELECT id FROM pipelines WHERE workspace_id = ${workspace.id} ORDER BY is_default DESC, created_at ASC LIMIT 1
      `;
      if (!pipelines[0]) throw new HttpError(400, 'invalid_reference', 'No pipeline exists in this workspace.');
      const created = await ensureDefaultSlaPolicies(sql, workspace.id, pipelines[0].id, userId);
      return json(res, 200, { data: { createdCount: created.length, policies: created } });
    }

    const stageId = typeof body.stage_id === 'string' ? body.stage_id : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(stageId)) {
      throw new HttpError(400, 'validation_error', 'A valid stage_id is required.');
    }

    const stageRows = await sql`
      SELECT id, pipeline_id, name FROM pipeline_stages
      WHERE id = ${stageId} AND workspace_id = ${workspace.id}
    `;
    const stage = stageRows[0];
    if (!stage) throw new HttpError(404, 'not_found', 'Pipeline stage not found.');

    const maxStageHours = readPositiveInt(body.max_stage_hours, 'max_stage_hours', 1, 8760);
    const followUpCadenceHours = readPositiveInt(body.follow_up_cadence_hours, 'follow_up_cadence_hours', 1, 8760);
    const firstResponseHours = body.first_response_hours === null || body.first_response_hours === '' || body.first_response_hours === undefined
      ? null
      : readPositiveInt(body.first_response_hours, 'first_response_hours', 1, 720);
    const escalateToRole = body.escalate_to_role === 'owner' ? 'owner' : 'admin';
    const autoCreateReminder = body.auto_create_reminder !== false;
    const isActive = body.is_active !== false;
    const name = typeof body.name === 'string' && body.name.trim()
      ? body.name.trim().slice(0, 160)
      : `${stage.name} — Stage SLA`;

    const saved = await sql`
      INSERT INTO sla_policies (
        workspace_id, pipeline_id, stage_id, name, first_response_hours,
        max_stage_hours, follow_up_cadence_hours, escalate_to_role,
        auto_create_reminder, is_active, created_by, updated_by
      ) VALUES (
        ${workspace.id}, ${stage.pipeline_id}, ${stage.id}, ${name},
        ${firstResponseHours}, ${maxStageHours}, ${followUpCadenceHours},
        ${escalateToRole}, ${autoCreateReminder}, ${isActive}, ${userId}, ${userId}
      )
      ON CONFLICT (workspace_id, stage_id) DO UPDATE SET
        name = EXCLUDED.name,
        first_response_hours = EXCLUDED.first_response_hours,
        max_stage_hours = EXCLUDED.max_stage_hours,
        follow_up_cadence_hours = EXCLUDED.follow_up_cadence_hours,
        escalate_to_role = EXCLUDED.escalate_to_role,
        auto_create_reminder = EXCLUDED.auto_create_reminder,
        is_active = EXCLUDED.is_active,
        updated_by = EXCLUDED.updated_by,
        updated_at = NOW()
      RETURNING *
    `;

    await recomputeOpenDealSlaDeadlines(sql, workspace.id, stage.id);
    return json(res, 200, { data: saved[0] });
  },
});

function readPositiveInt(value, field, min, max) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new HttpError(400, 'validation_error', `${field} must be an integer between ${min} and ${max}.`);
  }
  return num;
}
