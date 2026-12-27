import { createClerkClient } from '@clerk/backend';

const emailCache = new Map();

export function formatMemberLabel(member, fallback = 'Workspace Member') {
  if (!member) return fallback;
  if (member.email && member.email.includes('@')) return member.email;
  if (member.display_name) return member.display_name;
  const userId = String(member.user_id || member.owner_user_id || '');
  if (!userId || userId.startsWith('user_')) return fallback;
  return userId;
}

/**
 * Hydrates missing workspace_members.email entries from Clerk once and persists
 * them in PostgreSQL so raw Clerk user IDs never appear in UI dropdowns/reports.
 */
export async function enrichMemberEmails(sql, workspaceId, members = []) {
  const missing = members.filter(member => !member.email && member.user_id);
  if (missing.length === 0 || !process.env.CLERK_SECRET_KEY) return members;

  const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  const resolved = new Map();

  await Promise.all(missing.map(async member => {
    const cached = emailCache.get(member.user_id);
    if (cached) {
      resolved.set(member.user_id, cached);
      return;
    }
    try {
      const user = await clerk.users.getUser(member.user_id);
      const email = user.primaryEmailAddress?.emailAddress?.toLowerCase() || null;
      if (email) {
        emailCache.set(member.user_id, email);
        resolved.set(member.user_id, email);
        if (workspaceId) {
          await sql`
            UPDATE workspace_members
            SET email = ${email}
            WHERE workspace_id = ${workspaceId} AND user_id = ${member.user_id} AND email IS NULL
          `;
        }
      }
    } catch {
      // Gracefully fall back without breaking API reads.
    }
  }));

  return members.map(member => (
    !member.email && resolved.has(member.user_id)
      ? { ...member, email: resolved.get(member.user_id) }
      : member
  ));
}
