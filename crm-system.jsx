import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { SignIn, useAuth, useClerk, useUser } from '@clerk/clerk-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

import { createApiClient, fetchAllPages } from './src/lib/api-client.js';
import { useDemoMode } from './src/demo/demo-context.jsx';
import { pageFromPathname, pathForPage } from './src/app/routes.js';
import { AppShell } from './src/components/layout/AppShell.jsx';
import { Sidebar } from './src/components/layout/Sidebar.jsx';
import { Header } from './src/components/layout/Header.jsx';
import { MobileBottomNav } from './src/components/layout/MobileBottomNav.jsx';
import { DemoBanner } from './src/components/layout/DemoBanner.jsx';
import { ConfirmDialog } from './src/components/ui/ConfirmDialog.jsx';
import { Toast } from './src/components/ui/Toast.jsx';
import { BrandLogo } from './src/components/brand/BrandLogo.jsx';
import { LeadModal } from './src/components/modals/LeadModal.jsx';
import { LeadDetailDrawer } from './src/components/modals/LeadDetailDrawer.jsx';
import { MeetingModal } from './src/components/modals/MeetingModal.jsx';
import SalesWorkspace from './src/features/sales/SalesWorkspace.jsx';
import ProductivityWorkspace from './src/features/productivity/ProductivityWorkspace.jsx';
import RevenueWorkspace from './src/features/revenue/RevenueWorkspace.jsx';
import ReportingWorkspace from './src/features/reporting/ReportingWorkspace.jsx';
import CommunicationsWorkspace from './src/features/communications/CommunicationsWorkspace.jsx';
import AutomationsWorkspace from './src/features/automations/AutomationsWorkspace.jsx';
import SlaWorkspace from './src/features/sla/SlaWorkspace.jsx';
import { MeetingsPage } from './src/features/meetings/MeetingsPage.jsx';
import { TeamSettingsPage } from './src/features/team/TeamSettingsPage.jsx';

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(() => (
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1023px)').matches : false
  ));
  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    const handleChange = () => setIsMobile(mediaQuery.matches);
    handleChange();
    mediaQuery.addEventListener?.('change', handleChange);
    return () => mediaQuery.removeEventListener?.('change', handleChange);
  }, []);
  return isMobile;
};

export default function CRMApp() {
  const { isDemo, demoUser, demoApi, resetDemo, resetVersion } = useDemoMode();
  if (isDemo) {
    return (
      <CRMWorkspace
        isDemo
        isLoaded
        activeUser={demoUser}
        api={demoApi}
        resetDemo={resetDemo}
        resetVersion={resetVersion}
        onClerkSignOut={null}
      />
    );
  }
  return <AuthenticatedCRMApp />;
}

function AuthenticatedCRMApp() {
  const clerkUser = useUser();
  const { getToken } = useAuth();
  const { signOut } = useClerk();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(null);
  const liveApi = useMemo(() => createApiClient(getToken, { workspaceId: activeWorkspaceId }), [getToken, activeWorkspaceId]);
  return (
    <CRMWorkspace
      isDemo={false}
      isLoaded={clerkUser.isLoaded}
      activeUser={clerkUser.user}
      api={liveApi}
      activeWorkspaceId={activeWorkspaceId}
      setActiveWorkspaceId={setActiveWorkspaceId}
      onClerkSignOut={() => void signOut()}
    />
  );
}

function CRMWorkspace({
  isDemo = false,
  isLoaded,
  activeUser,
  api,
  activeWorkspaceId: externalWorkspaceId = null,
  setActiveWorkspaceId: setExternalWorkspaceId,
  resetDemo,
  resetVersion = 0,
  onClerkSignOut,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [localWorkspaceId, setLocalWorkspaceId] = useState(null);
  const activeWorkspaceId = externalWorkspaceId ?? localWorkspaceId;
  const setActiveWorkspaceId = setExternalWorkspaceId ?? setLocalWorkspaceId;

  const [loading, setLoading] = useState(true);
  const fetchApi = api.request;

  const currentPage = pageFromPathname(location.pathname);
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(() => (
    typeof window === 'undefined' || !window.matchMedia('(max-width: 1023px)').matches
  ));

  useEffect(() => {
    if (isMobile) setSidebarOpen(false);
  }, [isMobile]);

  const [leads, setLeads] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [activities, setActivities] = useState([]);
  const [customerRecords, setCustomerRecords] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [deals, setDeals] = useState([]);
  const [pipelines, setPipelines] = useState([]);

  const [selectedLead, setSelectedLead] = useState(null);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [showLeadModal, setShowLeadModal] = useState(false);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [globalSearchResults, setGlobalSearchResults] = useState([]);
  const [globalSearchLoading, setGlobalSearchLoading] = useState(false);
  const [dataLoadErrors, setDataLoadErrors] = useState([]);
  const [toast, setToast] = useState(null);
  const [teamData, setTeamData] = useState(null);
  const [receivedInvitations, setReceivedInvitations] = useState([]);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const confirmResolverRef = useRef(null);

  const notify = useCallback((message, type = 'success') => setToast({ message, type }), []);

  const invalidateDashboard = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['dashboard', isDemo ? 'demo' : (activeWorkspaceId || 'default')] });
  }, [activeWorkspaceId, isDemo, queryClient]);

  const runGlobalSearch = useCallback(async query => {
    if (!query || query.trim().length < 2) {
      setGlobalSearchResults([]);
      return;
    }
    setGlobalSearchLoading(true);
    try {
      const results = await fetchApi(`/search?q=${encodeURIComponent(query.trim())}&limit=10`);
      setGlobalSearchResults(Array.isArray(results) ? results : []);
    } catch {
      setGlobalSearchResults([]);
    } finally {
      setGlobalSearchLoading(false);
    }
  }, [fetchApi]);

  const requestConfirm = useCallback(options => new Promise(resolve => {
    confirmResolverRef.current?.(false);
    confirmResolverRef.current = resolve;
    setConfirmDialog(options);
  }), []);

  const resolveConfirm = useCallback(accepted => {
    const resolve = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmDialog(null);
    resolve?.(accepted);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const resources = ['leads', 'meetings', 'activities', 'customers', 'accounts', 'contacts', 'deals', 'pipelines'];
      const results = await Promise.allSettled(resources.map(resource => fetchAllPages(api, `/${resource}`)));
      const failures = results
        .map((result, index) => result.status === 'rejected'
          ? { resource: resources[index], message: result.reason?.message || 'Request failed' }
          : null)
        .filter(Boolean);
      setDataLoadErrors(failures);

      const [leadsRes, meetingsRes, activitiesRes, customersRes, accountsRes, contactsRes, dealsRes, pipelinesRes] = results.map(
        result => result.status === 'fulfilled' ? result.value : null,
      );
      if (leadsRes) setLeads(leadsRes.map(l => ({ ...l, createdAt: l.created_at, quoteItems: l.quote_items || [] })));
      if (meetingsRes) setMeetings(meetingsRes.map(m => ({ ...m, dateTime: m.date_time, endTime: m.end_time, leadId: m.lead_id, createdAt: m.created_at })));
      if (activitiesRes) setActivities(activitiesRes);
      if (customersRes) setCustomerRecords(customersRes);
      if (accountsRes) setAccounts(accountsRes);
      if (contactsRes) setContacts(contactsRes);
      if (dealsRes) setDeals(dealsRes);
      if (pipelinesRes) setPipelines(pipelinesRes);
    } catch {
      notify('We could not load your CRM data. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, notify]);

  const refreshTeam = useCallback(async () => {
    try {
      const [team, invitations] = await Promise.all([
        fetchApi('/team'),
        fetchApi('/team?view=invitations'),
      ]);
      setTeamData(team);
      setReceivedInvitations(invitations?.invitations || []);
    } catch (error) {
      console.error('Error loading team settings:', error);
    }
  }, [fetchApi]);

  useEffect(() => {
    if (isLoaded && !activeUser) setLoading(false);
  }, [isLoaded, activeUser]);

  useEffect(() => {
    if (activeUser) {
      void fetchData();
      void refreshTeam();
    }
  }, [activeUser, activeWorkspaceId, resetVersion, fetchData, refreshTeam]);

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', isDemo ? 'demo' : (activeWorkspaceId || 'default'), resetVersion],
    queryFn: () => fetchApi('/dashboard?trendDays=7'),
    enabled: Boolean(activeUser && currentPage === 'dashboard'),
    staleTime: 30_000,
  });

  const dashboardData = dashboardQuery.data ?? null;
  const workspaceCurrency = teamData?.workspace?.base_currency || dashboardData?.deals?.currency || 'INR';

  const customers = useMemo(() => {
    const persisted = customerRecords.map(customer => ({ ...customer, isCustomer: true }));
    const customerEmails = new Set(persisted.map(customer => customer.email?.toLowerCase()));
    const leadCustomers = leads
      .filter(lead => lead.email && !customerEmails.has(lead.email.toLowerCase()))
      .map(lead => ({ id: lead.id, name: lead.name, email: lead.email, phone: lead.phone, company: lead.company, isCustomer: false }));
    return [...persisted, ...leadCustomers];
  }, [customerRecords, leads]);

  const ensureCustomerExists = useCallback(async selectedId => {
    const item = customers.find(c => c.id === selectedId);
    if (!item) throw new Error('Selected customer not found.');
    if (item.isCustomer) return selectedId;
    const created = await fetchApi('/customers', {
      method: 'POST',
      body: { name: item.name, email: item.email, phone: item.phone, company: item.company },
    });
    setCustomerRecords(prev => [created, ...prev]);
    return created.id;
  }, [customers, fetchApi]);

  const manageTeam = async body => {
    try {
      const result = await fetchApi('/team', { method: 'POST', body });
      await refreshTeam();
      notify('Team settings updated.');
      return result;
    } catch (error) {
      notify(error.message || 'Unable to update the team.', 'error');
      throw error;
    }
  };

  const addLead = async leadData => {
    const { quoteItems, ...rest } = leadData;
    try {
      const data = await fetchApi('/leads', {
        method: 'POST',
        body: { ...rest, stage: leadData.stage || 'new', quote_items: quoteItems || [], notes: [], reminders: [] },
      });
      setLeads(prev => [{ ...data, createdAt: data.created_at, quoteItems: data.quote_items || [] }, ...prev]);
      invalidateDashboard();
      notify('Lead created successfully.');
    } catch (error) {
      notify(error.message || 'Failed to add lead.', 'error');
    }
  };

  const updateLead = async (leadId, updates) => {
    const dbUpdates = { ...updates };
    if (updates.quoteItems) {
      dbUpdates.quote_items = updates.quoteItems;
      delete dbUpdates.quoteItems;
    }
    try {
      const data = await fetchApi(`/leads?id=${leadId}`, { method: 'PUT', body: dbUpdates });
      setLeads(prev => prev.map(lead => lead.id === leadId ? { ...lead, ...data, quoteItems: data.quote_items || [] } : lead));
      invalidateDashboard();
      notify('Lead updated successfully.');
    } catch (error) {
      notify(error.message || 'Failed to update lead.', 'error');
    }
  };

  const convertLeadToDeal = async lead => {
    try {
      const deal = await fetchApi('/leads/convert', { method: 'POST', body: { lead_id: lead.id } });
      setDeals(prev => prev.some(d => d.id === deal.id) ? prev : [deal, ...prev]);
      invalidateDashboard();
      notify('Lead converted into a deal.');
      return deal;
    } catch (error) {
      notify(error.message || 'Could not convert lead.', 'error');
      throw error;
    }
  };

  const addNote = async (leadId, noteText) => {
    try {
      const saved = await fetchApi('/notes', { method: 'POST', body: { lead_id: leadId, body: noteText } });
      const entry = { id: saved.id, text: saved.body || noteText, timestamp: saved.created_at };
      setLeads(prev => prev.map(l => l.id === leadId ? { ...l, notes: [entry, ...(l.notes || [])] } : l));
      setSelectedLead(prev => prev?.id === leadId ? { ...prev, notes: [entry, ...(prev.notes || [])] } : prev);
      notify('Note added.');
    } catch (error) {
      notify(error.message || 'The note could not be saved.', 'error');
    }
  };

  const addReminder = async (leadId, reminderData) => {
    try {
      const saved = await fetchApi('/activities', {
        method: 'POST',
        body: { type: 'task', subject: reminderData.note, description: reminderData.note, lead_id: leadId, due_at: new Date(`${reminderData.date}T09:00:00`).toISOString() },
      });
      const entry = { id: saved.id, date: reminderData.date, note: saved.subject, createdAt: saved.created_at, completed: false };
      setLeads(prev => prev.map(l => l.id === leadId ? { ...l, reminders: [...(l.reminders || []), entry] } : l));
      setActivities(prev => [saved, ...prev]);
      setSelectedLead(prev => prev?.id === leadId ? { ...prev, reminders: [...(prev.reminders || []), entry] } : prev);
      invalidateDashboard();
      notify('Reminder scheduled.');
    } catch (error) {
      notify(error.message || 'The reminder could not be saved.', 'error');
    }
  };

  const completeReminder = async (leadId, reminderId) => {
    try {
      await fetchApi(`/activities?id=${reminderId}`, { method: 'PUT', body: { completed: true } });
      const completedAt = new Date().toISOString();
      setActivities(prev => prev.map(item => item.id === reminderId ? { ...item, completed: true, completed_at: completedAt } : item));
      setLeads(prev => prev.map(l => l.id === leadId ? { ...l, reminders: (l.reminders || []).map(r => r.id === reminderId ? { ...r, completed: true } : r) } : l));
      setSelectedLead(prev => prev?.id === leadId ? { ...prev, reminders: (prev.reminders || []).map(r => r.id === reminderId ? { ...r, completed: true } : r) } : prev);
      invalidateDashboard();
      notify('Follow-up marked complete.');
    } catch (error) {
      notify(error.message || 'Failed to complete follow-up.', 'error');
    }
  };

  const createAccount = async input => {
    const data = await fetchApi('/accounts', { method: 'POST', body: input });
    setAccounts(prev => [data, ...prev]);
    notify('Account created.');
    return data;
  };
  const updateAccount = async (id, input) => {
    const data = await fetchApi(`/accounts?id=${id}`, { method: 'PUT', body: input });
    setAccounts(prev => prev.map(a => a.id === id ? data : a));
    notify('Account updated.');
    return data;
  };
  const createContact = async input => {
    const data = await fetchApi('/contacts', { method: 'POST', body: input });
    setContacts(prev => [data, ...prev]);
    notify('Contact created.');
    return data;
  };
  const updateContact = async (id, input) => {
    const data = await fetchApi(`/contacts?id=${id}`, { method: 'PUT', body: input });
    setContacts(prev => prev.map(c => c.id === id ? data : c));
    notify('Contact updated.');
    return data;
  };
  const createDeal = async input => {
    const data = await fetchApi('/deals', { method: 'POST', body: input });
    setDeals(prev => [data, ...prev]);
    invalidateDashboard();
    notify('Deal created.');
    return data;
  };
  const updateDeal = async (id, input) => {
    const data = await fetchApi(`/deals?id=${id}`, { method: 'PUT', body: input });
    setDeals(prev => prev.map(d => d.id === id ? data : d));
    invalidateDashboard();
    return data;
  };

  const addMeeting = async meetingData => {
    try {
      const data = await fetchApi('/meetings', {
        method: 'POST',
        body: {
          lead_id: meetingData.leadId || null,
          deal_id: meetingData.dealId || null,
          account_id: meetingData.accountId || null,
          contact_id: meetingData.contactId || null,
          title: meetingData.title,
          date_time: meetingData.dateTime,
          end_time: meetingData.endTime || null,
          notes: meetingData.notes || null,
        },
      });
      setMeetings(prev => [{ ...data, dateTime: data.date_time, endTime: data.end_time, leadId: data.lead_id, createdAt: data.created_at }, ...prev]);
      invalidateDashboard();
      notify('Meeting scheduled successfully.');
    } catch (error) {
      notify(error.message || 'Failed to schedule meeting.', 'error');
    }
  };

  const updateMeeting = async (meetingId, updates) => {
    try {
      const data = await fetchApi(`/meetings?id=${meetingId}`, {
        method: 'PUT',
        body: {
          lead_id: updates.leadId ?? null,
          deal_id: updates.dealId ?? null,
          account_id: updates.accountId ?? null,
          contact_id: updates.contactId ?? null,
          title: updates.title,
          date_time: updates.dateTime,
          end_time: updates.endTime || null,
          notes: updates.notes || null,
        },
      });
      setMeetings(prev => prev.map(m => m.id === meetingId ? { ...data, dateTime: data.date_time, endTime: data.end_time, leadId: data.lead_id, createdAt: data.created_at } : m));
      invalidateDashboard();
      notify('Meeting updated.');
    } catch (error) {
      notify(error.message || 'Failed to update meeting.', 'error');
    }
  };

  const deleteMeeting = async meetingId => {
    try {
      await fetchApi(`/meetings?id=${meetingId}`, { method: 'DELETE' });
      setMeetings(prev => prev.filter(m => m.id !== meetingId));
      invalidateDashboard();
      notify('Meeting deleted.');
    } catch (error) {
      notify(error.message || 'Failed to delete meeting.', 'error');
    }
  };

  const syncMeeting = async meetingId => {
    try {
      const data = await fetchApi('/calendar-events', { method: 'POST', body: { action: 'sync', meeting_id: meetingId, create_meeting_url: true } });
      setMeetings(prev => prev.map(m => m.id === meetingId ? { ...data, dateTime: data.date_time, endTime: data.end_time, leadId: data.lead_id, createdAt: data.created_at } : m));
      notify('Meeting synced to Google Calendar.');
    } catch (error) {
      notify(error.message || 'Google Calendar sync failed.', 'error');
    }
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#F4F8FB] p-6 md:p-8" aria-busy="true">
        <div className="mx-auto max-w-7xl animate-pulse space-y-6">
          <div className="h-10 w-56 rounded-lg bg-slate-200" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map(item => <div key={item} className="h-32 rounded-2xl bg-white shadow-sm" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!activeUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-br from-[#F4F8FB] via-white to-[#DFF8F3]/40 p-4">
        <BrandLogo variant="lockup" size="lg" />
        <a
          href="/demo/dashboard"
          className="inline-flex items-center gap-2 rounded-2xl border border-[#0F766E]/30 bg-white px-5 py-3 text-sm font-bold text-[#0F766E] shadow-sm transition hover:bg-[#DFF8F3]/40"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Explore Interactive Demo (No Sign-in Required)
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <SignIn routing="hash" />
      </div>
    );
  }

  const navigateTo = page => {
    navigate(pathForPage(page, { demo: isDemo }));
    if (isMobile) setSidebarOpen(false);
  };

  const handleExit = () => {
    if (isDemo) window.location.assign('/dashboard');
    else onClerkSignOut?.();
  };

  const overdueCount = dashboardData?.reminders?.overdue
    ?? activities.filter(a => !a.completed && !a.completed_at && a.due_at && new Date(a.due_at) < new Date()).length;

  return (
    <AppShell
      sidebar={(
        <Sidebar
          open={sidebarOpen}
          mobile={isMobile}
          currentPage={currentPage}
          onNavigate={navigateTo}
          isDemo={isDemo}
          workspaces={teamData?.workspaces || []}
          activeWorkspaceId={activeWorkspaceId || teamData?.workspace?.id}
          onSelectWorkspace={workspaceId => {
            setActiveWorkspaceId(workspaceId);
            if (isMobile) setSidebarOpen(false);
          }}
          onSignOut={handleExit}
        />
      )}
      sidebarOverlay={isMobile && sidebarOpen ? (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
        />
      ) : null}
      header={(
        <>
          {isDemo && (
            <DemoBanner
              onReset={() => { resetDemo(); notify('Demo sandbox reset to initial consulting dataset.'); }}
              onExit={() => window.location.assign('/dashboard')}
            />
          )}
          <Header
            user={activeUser}
            request={fetchApi}
            onToggleSidebar={() => setSidebarOpen(value => !value)}
            overdueCount={overdueCount}
            workspaces={teamData?.workspaces || []}
            activeWorkspaceId={activeWorkspaceId || teamData?.workspace?.id}
            onSelectWorkspace={setActiveWorkspaceId}
            onGlobalSearch={runGlobalSearch}
            globalSearchResults={globalSearchResults}
            globalSearchLoading={globalSearchLoading}
            onGlobalResultClick={result => {
              setGlobalSearchResults([]);
              const target = result.route || '/dashboard';
              navigate(isDemo && !target.startsWith('/demo') ? `/demo${target}` : target);
            }}
          />
        </>
      )}
      mobileNav={<MobileBottomNav currentPage={currentPage} onNavigate={navigateTo} />}
    >
      {dataLoadErrors.length > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Some CRM data could not be loaded.</p>
            <p className="mt-1 text-sm">Failed sections: {dataLoadErrors.map(item => item.resource).join(', ')}.</p>
            <button type="button" onClick={() => void fetchData()} className="mt-3 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm font-semibold text-amber-900 hover:bg-amber-100">
              Retry loading
            </button>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {['dashboard', 'leads', 'contacts', 'accounts', 'deals', 'pipeline'].includes(currentPage) && (
          <SalesWorkspace
            page={currentPage}
            loading={loading}
            error={dataLoadErrors.filter(item => ['leads', 'accounts', 'contacts', 'deals', 'pipelines'].includes(item.resource)).map(item => `${item.resource}: ${item.message}`).join(' ') || null}
            summary={dashboardData}
            leads={leads}
            accounts={accounts}
            contacts={contacts}
            deals={deals}
            pipelines={pipelines}
            activities={activities}
            meetings={meetings}
            workspaceCurrency={workspaceCurrency}
            onNavigate={navigateTo}
            onAddLead={() => { setSelectedLead(null); setShowLeadModal(true); }}
            onEditLead={lead => { setSelectedLead(lead); setShowLeadModal(true); }}
            onViewLead={lead => setSelectedLead(lead)}
            onConvertLead={convertLeadToDeal}
            onCreateDeal={createDeal}
            onUpdateDeal={updateDeal}
            onCreateAccount={createAccount}
            onUpdateAccount={updateAccount}
            onCreateContact={createContact}
            onUpdateContact={updateContact}
            onNotify={notify}
          />
        )}

        {currentPage === 'sla' && <SlaWorkspace key={`sla-${resetVersion}`} request={fetchApi} onNavigate={navigateTo} onNotify={notify} />}

        {currentPage === 'activities' && (
          <ProductivityWorkspace
            request={fetchApi}
            leads={leads}
            accounts={accounts}
            contacts={contacts}
            deals={deals}
            onNotify={notify}
          />
        )}

        {currentPage === 'communications' && (
          <CommunicationsWorkspace
            request={fetchApi}
            leads={leads}
            accounts={accounts}
            contacts={contacts}
            deals={deals}
            onNotify={notify}
            onSent={() => fetchData()}
          />
        )}

        {currentPage === 'automations' && (
          <AutomationsWorkspace
            key={`automations-${resetVersion}`}
            request={fetchApi}
            members={teamData?.members || []}
            pipelines={pipelines}
            onNotify={notify}
          />
        )}

        {currentPage === 'meetings' && (
          <MeetingsPage
            meetings={meetings}
            leads={leads}
            deals={deals}
            accounts={accounts}
            contacts={contacts}
            onAddMeeting={() => { setSelectedMeeting(null); setShowMeetingModal(true); }}
            onEditMeeting={meeting => { setSelectedMeeting(meeting); setShowMeetingModal(true); }}
            onDeleteMeeting={deleteMeeting}
            onSyncMeeting={syncMeeting}
            onRequestConfirm={requestConfirm}
          />
        )}

        {['quotes', 'invoices', 'payments', 'financial-settings'].includes(currentPage) && (
          <RevenueWorkspace
            key={`revenue-${resetVersion}`}
            page={currentPage}
            request={fetchApi}
            deals={deals}
            customers={customers}
            accounts={accounts}
            contacts={contacts}
            ensureCustomerExists={isDemo ? undefined : ensureCustomerExists}
            onNavigate={navigateTo}
            onNotify={notify}
          />
        )}

        {currentPage === 'reports' && (
          <ReportingWorkspace
            key={`reports-${resetVersion}`}
            request={fetchApi}
            pipelines={pipelines}
            members={teamData?.members || []}
            onNotify={notify}
          />
        )}

        {currentPage === 'team' && (
          <TeamSettingsPage
            user={activeUser}
            teamData={teamData}
            receivedInvitations={receivedInvitations}
            activeWorkspaceId={activeWorkspaceId || teamData?.workspace?.id}
            onSelectWorkspace={setActiveWorkspaceId}
            onInvite={(email, role) => manageTeam({ action: 'invite', email, role })}
            onRename={name => manageTeam({ action: 'rename', name })}
            onChangeRole={(userId, role) => manageTeam({ action: 'role', userId, role })}
            onRemove={userId => manageTeam({ action: 'remove', userId })}
            onRevoke={invitationId => manageTeam({ action: 'revoke', invitationId })}
            onAccept={async invitationId => {
              const result = await manageTeam({ action: 'accept', invitationId });
              if (result?.workspaceId) setActiveWorkspaceId(result.workspaceId);
            }}
          />
        )}
      </AnimatePresence>

      {showLeadModal && (
        <LeadModal
          lead={selectedLead}
          currency={workspaceCurrency}
          onClose={() => { setShowLeadModal(false); setSelectedLead(null); }}
          onSave={data => {
            if (selectedLead) void updateLead(selectedLead.id, data);
            else void addLead(data);
            setShowLeadModal(false);
            setSelectedLead(null);
          }}
          onAddNote={addNote}
          onAddReminder={addReminder}
          onCompleteReminder={completeReminder}
        />
      )}

      {selectedLead && !showLeadModal && (
        <LeadDetailDrawer
          lead={selectedLead}
          activities={activities}
          onClose={() => setSelectedLead(null)}
          onEdit={() => setShowLeadModal(true)}
        />
      )}

      {showMeetingModal && (
        <MeetingModal
          meeting={selectedMeeting}
          leads={leads}
          deals={deals}
          accounts={accounts}
          contacts={contacts}
          onClose={() => { setShowMeetingModal(false); setSelectedMeeting(null); }}
          onSave={data => {
            if (selectedMeeting) void updateMeeting(selectedMeeting.id, data);
            else void addMeeting(data);
            setShowMeetingModal(false);
            setSelectedMeeting(null);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirmDialog)}
        title={confirmDialog?.title}
        description={confirmDialog?.description}
        confirmLabel={confirmDialog?.confirmLabel}
        cancelLabel={confirmDialog?.cancelLabel}
        onConfirm={() => resolveConfirm(true)}
        onCancel={() => resolveConfirm(false)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}
