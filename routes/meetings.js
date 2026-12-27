import { getDb } from '../server/db.js';
import {
  getPagination,
  getQueryDate,
  getQueryString,
  getRequiredId,
  getSort,
  HttpError,
  json,
  noContent,
  paginated,
  stripTotalCount,
  withApiRoute,
} from '../server/http.js';
import { validateMeeting } from '../server/validation.js';
import { getActiveWorkspace } from '../server/workspaces.js';
import { canAccessAllRecords } from '../server/authorization.js';
import { assertCrmTargetAccess } from '../server/authorization.js';

export default withApiRoute({
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  async handler({ req, res, userId }) {
    const sql = getDb();
    const workspace = await getActiveWorkspace(sql, userId, req.headers['x-workspace-id']);
    const accessAll = canAccessAllRecords(workspace);

    if (req.method === 'GET') {
      const pagination = getPagination(req.query);
      const search = getQueryString(req.query, 'search');
      const from = getQueryDate(req.query, 'from');
      const to = getQueryDate(req.query, 'to');
      const orderBy = getSort(req.query, {
        date: 'date_time',
        created: 'created_at',
        title: 'title',
      }, 'date', 'asc');
      const rows = await sql`
        SELECT m.id, m.lead_id, m.deal_id, m.account_id, m.contact_id,
               m.title, m.date_time, m.end_time, m.notes, m.integration_id, m.provider,
               m.external_event_id, m.meeting_url, m.sync_status, m.sync_error, m.last_synced_at,
               m.created_at, m.updated_at,
               l.name AS lead_name, d.name AS deal_name,
               a.name AS account_name, c.name AS contact_name,
               COUNT(*) OVER() AS __total_count
        FROM meetings m
        LEFT JOIN leads l ON l.id = m.lead_id AND l.workspace_id = m.workspace_id
        LEFT JOIN deals d ON d.id = m.deal_id AND d.workspace_id = m.workspace_id
        LEFT JOIN accounts a ON a.id = m.account_id AND a.workspace_id = m.workspace_id
        LEFT JOIN contacts c ON c.id = m.contact_id AND c.workspace_id = m.workspace_id
        WHERE m.workspace_id = ${workspace.id}
          AND (${accessAll} OR m.user_id = ${userId})
          AND (${search}::text IS NULL OR m.title ILIKE ${search ? `%${search}%` : null} OR m.notes ILIKE ${search ? `%${search}%` : null})
          AND (${from}::date IS NULL OR m.date_time >= ${from}::date)
          AND (${to}::date IS NULL OR m.date_time < (${to}::date + INTERVAL '1 day'))
        ORDER BY ${sql.unsafe(orderBy)}
        LIMIT ${pagination.pageSize} OFFSET ${pagination.offset}
      `;
      const result = stripTotalCount(rows);
      return json(res, 200, paginated(result.data, pagination, result.total));
    }

    if (req.method === 'POST') {
      const meeting = validateMeeting(req.body);
      await assertCrmTargetAccess(sql, workspace, userId, meeting);
      await assertMeetingTargets(sql, workspace.id, meeting);
      const rows = await sql`
        INSERT INTO meetings (
          workspace_id, user_id, lead_id, deal_id, account_id, contact_id,
          title, date_time, end_time, notes
        )
        VALUES (
          ${workspace.id}, ${userId}, ${meeting.lead_id ?? null}, ${meeting.deal_id ?? null},
          ${meeting.account_id ?? null}, ${meeting.contact_id ?? null},
          ${meeting.title}, ${meeting.date_time}, ${meeting.end_time ?? null}, ${meeting.notes ?? null}
        )
        RETURNING id, lead_id, deal_id, account_id, contact_id, title, date_time, end_time, notes,
                  integration_id, provider, external_event_id, meeting_url, sync_status,
                  sync_error, last_synced_at, created_at, updated_at
      `;
      return json(res, 201, { data: rows[0] });
    }

    const id = getRequiredId(req.query);

    if (req.method === 'PUT') {
      const currentRows = await sql`
        SELECT id, date_time, end_time, external_event_id, sync_status
        FROM meetings WHERE id = ${id} AND workspace_id = ${workspace.id} AND (${accessAll} OR user_id = ${userId})
      `;
      if (!currentRows[0]) throw new HttpError(404, 'not_found', 'Meeting not found.');
      const meeting = validateMeeting(req.body, { partial: true, current: currentRows[0] });
      await assertCrmTargetAccess(sql, workspace, userId, meeting);
      await assertMeetingTargets(sql, workspace.id, meeting);
      const has = key => Object.prototype.hasOwnProperty.call(meeting, key);
      const rows = await sql`
        UPDATE meetings
        SET
          lead_id = CASE WHEN ${has('lead_id')} THEN ${meeting.lead_id ?? null} ELSE lead_id END,
          deal_id = CASE WHEN ${has('deal_id')} THEN ${meeting.deal_id ?? null} ELSE deal_id END,
          account_id = CASE WHEN ${has('account_id')} THEN ${meeting.account_id ?? null} ELSE account_id END,
          contact_id = CASE WHEN ${has('contact_id')} THEN ${meeting.contact_id ?? null} ELSE contact_id END,
          title = CASE WHEN ${has('title')} THEN ${meeting.title ?? null} ELSE title END,
          date_time = CASE WHEN ${has('date_time')} THEN ${meeting.date_time ?? null} ELSE date_time END,
          end_time = CASE WHEN ${has('end_time')} THEN ${meeting.end_time ?? null} ELSE end_time END,
          notes = CASE WHEN ${has('notes')} THEN ${meeting.notes ?? null} ELSE notes END,
          sync_status = CASE WHEN external_event_id IS NOT NULL THEN 'pending' ELSE sync_status END,
          sync_error = CASE WHEN external_event_id IS NOT NULL THEN NULL ELSE sync_error END,
          updated_at = NOW()
        WHERE id = ${id} AND workspace_id = ${workspace.id} AND (${accessAll} OR user_id = ${userId})
        RETURNING id, lead_id, deal_id, account_id, contact_id, title, date_time, end_time, notes,
                  integration_id, provider, external_event_id, meeting_url, sync_status,
                  sync_error, last_synced_at, created_at, updated_at
      `;
      if (!rows[0]) throw new HttpError(404, 'not_found', 'Meeting not found.');
      return json(res, 200, { data: rows[0] });
    }

    const syncedRows = await sql`
      SELECT external_event_id, sync_status FROM meetings WHERE id = ${id} AND workspace_id = ${workspace.id} AND (${accessAll} OR user_id = ${userId})
    `;
    if (syncedRows[0]?.external_event_id && syncedRows[0].sync_status !== 'deleted') {
      throw new HttpError(409, 'calendar_delete_required', 'Delete the linked Google Calendar event before deleting this meeting.');
    }
    const deleted = await sql`DELETE FROM meetings WHERE id = ${id} AND workspace_id = ${workspace.id} AND (${accessAll} OR user_id = ${userId}) RETURNING id`;
    if (!deleted[0]) throw new HttpError(404, 'not_found', 'Meeting not found.');
    return noContent(res);
  },
});

async function assertMeetingTargets(sql, workspaceId, meeting) {
  const checks = [
    ['lead_id', 'leads', 'Lead'],
    ['deal_id', 'deals', 'Deal'],
    ['account_id', 'accounts', 'Account'],
    ['contact_id', 'contacts', 'Contact'],
  ];
  for (const [field, table, label] of checks) {
    if (!meeting[field]) continue;
    const rows = await sql`SELECT id FROM ${sql.unsafe(table)} WHERE id = ${meeting[field]} AND workspace_id = ${workspaceId}`;
    if (!rows[0]) throw new HttpError(400, 'invalid_reference', `${label} does not exist in this workspace.`);
  }
}
