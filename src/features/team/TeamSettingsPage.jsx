import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, UserMinus, UserPlus } from 'lucide-react';
import { formatDate, formatMemberLabel } from '../../lib/format.js';

export function TeamSettingsPage({
  user,
  teamData,
  receivedInvitations = [],
  activeWorkspaceId,
  onSelectWorkspace,
  onInvite,
  onRename,
  onChangeRole,
  onRemove,
  onRevoke,
  onAccept,
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [workspaceName, setWorkspaceName] = useState(teamData?.workspace?.name || '');
  const [saving, setSaving] = useState(false);
  const workspace = teamData?.workspace;
  const canManage = ['owner', 'admin'].includes(workspace?.role);
  const isOwner = workspace?.role === 'owner';

  useEffect(() => { setWorkspaceName(teamData?.workspace?.name || ''); }, [teamData?.workspace?.name]);

  if (!teamData) {
    return <div className="rounded-2xl border border-[#D9E5EC] bg-white p-8 text-center text-sm text-[#627D98]">Loading team settings…</div>;
  }

  const invite = async event => {
    event.preventDefault();
    setSaving(true);
    try {
      await onInvite(email, role);
      setEmail('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0F766E]">Access control</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0F2438]">Team Settings</h1>
        <p className="mt-1 text-sm text-[#627D98]">Manage workspace roles and access for {workspace.name}.</p>
      </div>

      {teamData.workspaces?.length > 1 && (
        <label className="block md:hidden">
          <span className="mb-2 block text-sm font-semibold text-[#0F2438]">Active workspace</span>
          <select value={activeWorkspaceId || ''} onChange={e => onSelectWorkspace(e.target.value)} className="crm-field w-full">
            {teamData.workspaces.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
      )}

      {receivedInvitations.length > 0 && (
        <section className="rounded-2xl border border-[#0F766E]/30 bg-[#DFF8F3]/40 p-5">
          <h2 className="text-lg font-bold text-[#0F2438]">Workspace invitations</h2>
          <div className="mt-3 space-y-3">
            {receivedInvitations.map(item => (
              <div key={item.id} className="flex flex-col gap-3 rounded-xl bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-[#0F2438]">Join {item.workspace_name}</p>
                  <p className="text-xs capitalize text-[#627D98]">Role: {item.role}</p>
                </div>
                <button type="button" onClick={() => onAccept(item.id)} className="crm-btn crm-btn-primary">Accept invitation</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-[#D9E5EC] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#DFF8F3] p-3 text-[#0F766E]">
            <Shield className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-bold text-[#0F2438]">{workspace.name}</h2>
            <p className="text-sm text-[#627D98]">Your role: <span className="font-semibold capitalize text-[#0F2438]">{workspace.role}</span> · Base currency: {workspace.base_currency || 'INR'}</p>
          </div>
        </div>
        {isOwner && (
          <form onSubmit={async e => { e.preventDefault(); await onRename(workspaceName); }} className="mt-5 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row">
            <label className="sr-only" htmlFor="workspace-name">Workspace name</label>
            <input id="workspace-name" value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} className="crm-field flex-1" />
            <button type="submit" className="crm-btn crm-btn-secondary">Save name</button>
          </form>
        )}
      </section>

      {canManage && (
        <section className="rounded-2xl border border-[#D9E5EC] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[#0F2438]">Invite a teammate</h2>
          <p className="mt-1 text-sm text-[#627D98]">Teammates accept after signing in with the matching email address.</p>
          <form onSubmit={invite} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <label className="sr-only" htmlFor="invite-email">Teammate email</label>
            <input id="invite-email" required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="teammate@company.com" className="crm-field flex-1" />
            <label className="sr-only" htmlFor="invite-role">Role</label>
            <select id="invite-role" value={role} onChange={e => setRole(e.target.value)} className="crm-field">
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" disabled={saving} className="crm-btn crm-btn-primary">
              <UserPlus className="h-4 w-4" aria-hidden="true" /> Invite
            </button>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#D9E5EC] bg-white shadow-sm">
        <div className="border-b border-[#D9E5EC] p-5"><h2 className="text-lg font-bold text-[#0F2438]">Members</h2></div>
        <div className="divide-y divide-slate-100">
          {teamData.members.map(member => {
            const displayName = member.display_name || (member.user_id === user?.id ? user?.fullName : null);
            const fallbackLabel = formatMemberLabel(
              member,
              member.user_id === user?.id ? user?.primaryEmailAddress?.emailAddress : 'Workspace Member',
            );
            const primaryLabel = displayName || fallbackLabel;
            const memberEmail = member.email && member.email.includes('@')
              ? member.email
              : (member.user_id === user?.id ? user?.primaryEmailAddress?.emailAddress : null);
            const showSecondaryEmail = Boolean(displayName && memberEmail && memberEmail !== primaryLabel);

            return (
              <div key={member.user_id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-[#0F2438]">{primaryLabel}</p>
                  <p className="text-xs text-[#627D98]">
                    {showSecondaryEmail ? `${memberEmail} · ` : ''}
                    <span className="capitalize">{member.role}</span>
                  </p>
                </div>
                {member.role !== 'owner' && canManage && (
                  <div className="flex gap-2">
                    {isOwner && (
                      <select aria-label={`Role for ${primaryLabel}`} value={member.role} onChange={e => onChangeRole(member.user_id, e.target.value)} className="crm-field py-2">
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                      </select>
                    )}
                    <button type="button" onClick={() => onRemove(member.user_id)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">
                      <UserMinus className="h-4 w-4" aria-hidden="true" /> Remove
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {canManage && teamData.invitations?.length > 0 && (
        <section className="rounded-2xl border border-[#D9E5EC] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-[#0F2438]">Pending invitations</h2>
          <div className="mt-3 space-y-3">
            {teamData.invitations.map(item => (
              <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#F4F8FB] p-3">
                <div>
                  <p className="font-medium text-[#0F2438]">{item.email}</p>
                  <p className="text-xs capitalize text-[#627D98]">{item.role} · expires {formatDate(item.expires_at)}</p>
                </div>
                <button type="button" onClick={() => onRevoke(item.id)} className="text-sm font-semibold text-red-600 hover:underline">Revoke</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
