import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';

interface InAppNotificationItem {
  id: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
}

interface NotificationBellProps {
  studentUid?: string | null;
  onNavigate?: (href: string) => void;
  onOpenPreferences?: () => void;
}

export function NotificationBell({
  studentUid,
  onNavigate,
  onOpenPreferences,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<InAppNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const resp = await fetch('/api/notifications/in-app', {
        headers: studentUid ? { 'x-student-uid': studentUid } : undefined,
      });
      if (!resp.ok) return;
      const data = await resp.json();
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    void fetchNotifications();
  }, [studentUid]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const markRead = async (item: InAppNotificationItem) => {
    if (!item.read) {
      try {
        await fetch(`/api/notifications/in-app/${encodeURIComponent(item.id)}/read`, {
          method: 'POST',
          headers: studentUid ? { 'x-student-uid': studentUid } : undefined,
        });
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore
      }
    }
    setOpen(false);
    if (onNavigate && item.href) onNavigate(item.href);
  };

  const markAllRead = async () => {
    try {
      await fetch('/api/notifications/in-app/read-all', {
        method: 'POST',
        headers: studentUid ? { 'x-student-uid': studentUid } : undefined,
      });
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          void fetchNotifications();
        }}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#111827] dark:text-white">Notifications</span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
              {onOpenPreferences && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onOpenPreferences();
                  }}
                  className="text-[11px] font-medium text-[#6B7280] dark:text-slate-400 hover:underline cursor-pointer"
                >
                  Settings
                </button>
              )}
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
            {items.length === 0 ? (
              <div className="px-4 py-8 text-center space-y-1">
                <p className="text-xs font-semibold text-[#111827] dark:text-white">You are all caught up.</p>
                <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                  Real updates about your account, events, and certificates will appear here.
                </p>
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => void markRead(n)}
                  className={`w-full text-left px-4 py-3 transition-colors cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 ${
                    n.read ? 'opacity-75' : 'bg-[#2563EB]/[0.03] dark:bg-[#FBBF24]/[0.05]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111827] dark:text-white">{n.title}</span>
                    <ExternalLink className="w-3 h-3 text-[#9CA3AF] shrink-0 mt-0.5" />
                  </div>
                  <p className="text-[11px] text-[#4B5563] dark:text-slate-300 mt-1 line-clamp-2">{n.body}</p>
                  <p className="text-[10px] text-[#9CA3AF] mt-1">
                    {new Date(n.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
