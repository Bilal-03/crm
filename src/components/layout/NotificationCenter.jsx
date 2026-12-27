import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';

export function NotificationCenter({ request, workspaceId }) {
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState({ items: [], unreadCount: 0 });
  const [error, setError] = useState('');
  const containerRef = useRef(null);

  const load = useCallback(async () => {
    try {
      setError('');
      setFeed(await request('/notifications?pageSize=20&state=all'));
    } catch (loadError) {
      setError(loadError.message || 'Notifications could not be loaded.');
    }
  }, [request]);

  useEffect(() => { void load(); }, [load, workspaceId]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      }
    };
    const onMouseDown = event => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open]);

  const update = async (action, id) => {
    try {
      await request('/notifications', { method: 'PUT', body: { action, ...(id ? { id } : {}) } });
      await load();
    } catch (updateError) {
      setError(updateError.message || 'Notification could not be updated.');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => { setOpen(value => !value); if (!open) void load(); }}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative rounded-xl p-2 text-[#627D98] hover:bg-slate-100"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {feed.unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {Math.min(feed.unreadCount, 99)}
          </span>
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Notifications feed"
          className="absolute right-0 top-12 z-[90] w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-[#D9E5EC] bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <p className="font-bold text-[#0F2438]">Notifications</p>
              <p className="text-xs text-[#627D98]">{feed.unreadCount} unread</p>
            </div>
            {feed.unreadCount > 0 && (
              <button type="button" onClick={() => update('read_all')} className="text-xs font-semibold text-[#0F766E] hover:underline">
                Mark all read
              </button>
            )}
          </div>
          {error && <p className="m-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">{error}</p>}
          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            {feed.items?.length ? feed.items.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => item.status === 'unread' && update('read', item.id)}
                className={`block w-full px-4 py-3 text-left hover:bg-[#F4F8FB] ${item.status === 'unread' ? 'bg-[#DFF8F3]/40' : ''}`}
              >
                <span className="block text-sm font-bold text-[#0F2438]">{item.title}</span>
                {item.body && <span className="mt-1 block text-xs leading-5 text-[#627D98]">{item.body}</span>}
                <span className="mt-1 block text-[11px] text-slate-400">{new Date(item.created_at).toLocaleString()}</span>
              </button>
            )) : (
              <p className="p-8 text-center text-sm text-[#627D98]">No notifications yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
