import React from 'react';
import { Activity, Home, ListTodo, ShieldAlert, Target } from 'lucide-react';

export function MobileBottomNav({ currentPage, onNavigate }) {
  const items = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'sla', label: 'SLA', icon: ShieldAlert },
    { id: 'activities', label: 'My Day', icon: ListTodo },
    { id: 'deals', label: 'Deals', icon: Target },
    { id: 'pipeline', label: 'Pipeline', icon: Activity },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 flex border-t border-[#D9E5EC] bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(11,31,51,0.08)] backdrop-blur lg:hidden"
    >
      {items.map(({ id, label, icon: Icon }) => {
        const active = currentPage === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={active ? 'page' : undefined}
            className={`mobile-nav-item touch-manipulation flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold transition-colors ${active ? 'crm-mobile-nav-item-active' : 'text-[#627D98]'}`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
