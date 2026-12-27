import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Building2,
  Calendar,
  FileText,
  Home,
  ListTodo,
  LogOut,
  Mail,
  Settings,
  ShieldAlert,
  Target,
  User,
  Users,
  Workflow,
} from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo.jsx';

export function Sidebar({
  open,
  mobile,
  currentPage,
  onNavigate,
  onSignOut,
  isDemo = false,
  workspaces = [],
  activeWorkspaceId,
  onSelectWorkspace,
}) {
  const sections = [
    { label: 'Workspace', items: [{ id: 'dashboard', icon: Home, label: 'Dashboard' }] },
    {
      label: 'Productivity',
      items: [
        { id: 'activities', icon: ListTodo, label: 'My Day' },
        { id: 'sla', icon: ShieldAlert, label: 'SLA & Slippage' },
        { id: 'communications', icon: Mail, label: 'Communications' },
        { id: 'automations', icon: Workflow, label: 'Automations' },
      ],
    },
    {
      label: 'Sales',
      items: [
        { id: 'leads', icon: Users, label: 'Leads' },
        { id: 'contacts', icon: User, label: 'Contacts' },
        { id: 'accounts', icon: Building2, label: 'Accounts' },
        { id: 'deals', icon: Target, label: 'Deals' },
        { id: 'pipeline', icon: Activity, label: 'Pipeline' },
      ],
    },
    {
      label: 'Operations',
      items: [
        { id: 'reports', icon: BarChart3, label: 'Reports' },
        { id: 'quotes', icon: FileText, label: 'Quotes' },
        { id: 'invoices', icon: FileText, label: 'Invoices' },
        { id: 'payments', icon: FileText, label: 'Payments' },
        { id: 'financial-settings', icon: Settings, label: 'Financial settings' },
        { id: 'meetings', icon: Calendar, label: 'Meetings' },
      ],
    },
  ];

  // Desktop sidebar strictly stays inline (280px ↔ 80px); mobile uses slide-in drawer.
  const desktopWidth = open ? 280 : 80;
  const mobileX = open ? 0 : -300;

  return (
    <motion.aside
      initial={false}
      animate={{ width: mobile ? 280 : desktopWidth, x: mobile ? mobileX : 0 }}
      transition={{ duration: 0.18 }}
      className="crm-sidebar fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r border-white/10 shadow-xl lg:relative lg:z-10 lg:shadow-none"
      aria-label="Primary navigation"
    >
      <div className="border-b border-white/10 p-5">
        <div className={`flex items-center gap-3 ${open || mobile ? 'justify-start' : 'justify-center'}`}>
          <BrandLogo
            variant="lockup"
            size="md"
            showWordmark={open || mobile}
            showTagline={open || mobile}
            inverse
            className={open || mobile ? '' : 'justify-center'}
          />
        </div>
      </div>

      {mobile && open && workspaces.length > 0 && (
        <div className="border-b border-white/10 px-6 py-4 lg:hidden">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-300" htmlFor="mobile-workspace-selector">
            Workspace
          </label>
          <select
            id="mobile-workspace-selector"
            value={activeWorkspaceId || ''}
            onChange={event => onSelectWorkspace(event.target.value)}
            className="mt-2 min-h-11 w-full rounded-lg border border-slate-600 bg-slate-900 px-3 text-sm font-semibold text-white"
          >
            {workspaces.map(workspace => (
              <option key={workspace.id} value={workspace.id}>{workspace.name}</option>
            ))}
          </select>
        </div>
      )}

      <nav className="flex-1 space-y-5 overflow-y-auto p-4">
        {sections.map(section => (
          <div key={section.label}>
            {(open || mobile) && (
              <p className="mb-2 px-4 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                {section.label}
              </p>
            )}
            <div className="space-y-1">
              {section.items.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={currentPage === item.id ? 'page' : undefined}
                  aria-label={open || mobile ? undefined : item.label}
                  title={open || mobile ? undefined : item.label}
                  className={`crm-nav-item ${currentPage === item.id ? 'crm-nav-item-active' : ''}`}
                >
                  <item.icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                  {(open || mobile) && <span className="truncate">{item.label}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="mb-[calc(4.5rem+env(safe-area-inset-bottom))] shrink-0 border-t border-white/10 p-4 lg:mb-0">
        <button
          type="button"
          onClick={() => onNavigate('team')}
          aria-current={currentPage === 'team' ? 'page' : undefined}
          aria-label={open || mobile ? undefined : 'Team Settings'}
          title={open || mobile ? undefined : 'Team Settings'}
          className={`crm-nav-item mb-2 ${currentPage === 'team' ? 'crm-nav-item-active' : ''}`}
        >
          <Settings className="h-5 w-5 shrink-0" aria-hidden="true" />
          {(open || mobile) && <span>Team Settings</span>}
        </button>
        <button
          type="button"
          onClick={onSignOut}
          aria-label={open || mobile ? undefined : (isDemo ? 'Exit Demo' : 'Sign out')}
          title={open || mobile ? undefined : (isDemo ? 'Exit Demo' : 'Sign out')}
          className="crm-nav-item"
        >
          <LogOut className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
          {(open || mobile) && <span>{isDemo ? 'Exit Demo' : 'Sign Out'}</span>}
        </button>
      </div>
    </motion.aside>
  );
}
