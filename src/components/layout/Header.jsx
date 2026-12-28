import React, { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, Menu, Search, User } from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo.jsx';
import { NotificationCenter } from './NotificationCenter.jsx';

export function Header({
  user,
  request,
  onToggleSidebar,
  overdueCount,
  workspaces = [],
  activeWorkspaceId,
  onSelectWorkspace,
  onGlobalSearch,
  globalSearchResults = [],
  globalSearchLoading = false,
  onGlobalResultClick,
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => onGlobalSearch?.(query), 250);
    return () => clearTimeout(timer);
  }, [query, onGlobalSearch]);

  return (
    <header className="crm-header shrink-0 border-b border-[#D9E5EC] px-4 py-3 backdrop-blur-xl md:px-8 md:py-4">
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={onToggleSidebar}
          type="button"
          aria-label="Toggle navigation sidebar"
          title="Toggle navigation sidebar"
          className="shrink-0 rounded-lg p-2 transition-colors hover:bg-slate-100"
        >
          <Menu className="h-6 w-6 text-[#0F2438]" aria-hidden="true" />
        </button>
        <BrandLogo variant="mark" size="sm" showWordmark={false} className="mr-auto md:hidden" />

        <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
          {workspaces.length > 0 && (() => {
            const activeWorkspace = workspaces.find(workspace => workspace.id === activeWorkspaceId) || workspaces[0];
            return (
              <div className="group relative hidden max-w-52 shrink-0 md:block lg:max-w-64 xl:max-w-72">
                <div className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#D9E5EC] bg-white px-3 text-sm font-semibold text-[#0F2438] transition-colors group-hover:border-[#B6C7D6] group-focus-within:border-[#0F766E] group-focus-within:ring-2 group-focus-within:ring-[#14B8A6]/30">
                  <span className="min-w-0 flex-1 truncate">{activeWorkspace?.name || 'Workspace'}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#627D98]" aria-hidden="true" />
                </div>
                <select
                  aria-label="Active workspace"
                  value={activeWorkspaceId || ''}
                  onChange={event => onSelectWorkspace(event.target.value)}
                  className="absolute inset-0 h-full w-full min-w-0 max-w-full cursor-pointer appearance-none overflow-hidden opacity-0 outline-none"
                >
                  {workspaces.map(workspace => (
                    <option key={workspace.id} value={workspace.id}>{workspace.name}</option>
                  ))}
                </select>
              </div>
            );
          })()}
          <div className="relative hidden min-w-0 max-w-xl flex-1 md:block">
            <label className="sr-only" htmlFor="global-crm-search">Search CRM</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#627D98]" aria-hidden="true" />
            <input
              id="global-crm-search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search leads, contacts, deals, invoices…"
              className="min-h-10 w-full rounded-xl border border-[#D9E5EC] bg-white/90 pl-9 pr-10 text-sm text-[#0F2438] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#14B8A6]/30"
            />
            {globalSearchLoading && (
              <span
                className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-[#DFF8F3] border-t-[#0F766E]"
                aria-label="Searching"
              />
            )}
            {!globalSearchLoading && query.trim().length >= 2 && globalSearchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-[#D9E5EC] bg-white shadow-xl">
                {globalSearchResults.map(result => (
                  <button
                    key={`${result.type}-${result.id}`}
                    type="button"
                    onClick={() => { setQuery(''); onGlobalResultClick?.(result); }}
                    className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-[#F4F8FB]"
                  >
                    <span className="block truncate text-sm font-semibold text-[#0F2438]">{result.title}</span>
                    <span className="mt-1 block truncate text-xs text-[#627D98]">{result.type} · {result.subtitle || 'No additional details'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {overdueCount > 0 && (
            <div className="hidden items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 xl:flex">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
              <span className="whitespace-nowrap text-xs font-semibold text-red-700">{overdueCount} overdue</span>
            </div>
          )}
          <NotificationCenter request={request} workspaceId={activeWorkspaceId} />

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-[#0F2438]">
                {user.fullName || user.primaryEmailAddress?.emailAddress || 'CRM User'}
              </p>
              <p className="max-w-44 truncate text-xs text-[#627D98]">
                {user.primaryEmailAddress?.emailAddress || ''}
              </p>
            </div>
            <div className="crm-brand-avatar flex h-10 w-10 items-center justify-center rounded-full">
              <User className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
