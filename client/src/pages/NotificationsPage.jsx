import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatDateTime } from '../utils/constants';

export function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const qs = filter === 'unread' ? '?unreadOnly=true' : '';
      const data = await apiRequest(`/notifications${qs}`);
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    await loadNotifications();
  };

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
    await loadNotifications();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Stay updated on AI matches, verification requests, staff reviews, and handovers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter((f) => (f === 'all' ? 'unread' : 'all'))}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            {filter === 'all' ? `Show Unread (${unreadCount})` : 'Show All'}
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center" role="status">
          <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Bell className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-navy-900">No notifications yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Alerts about potential matches and ownership verification updates will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-4 shadow-sm sm:flex-row sm:items-center ${
                item.read
                  ? 'border-slate-200 bg-white'
                  : 'border-skyaccent-200 bg-skyaccent-50/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-label={item.read ? 'Read' : 'Unread'}
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                    item.read ? 'bg-slate-300' : 'bg-skyaccent-600'
                  }`}
                />
                <div>
                  <h2 className="text-sm font-semibold text-navy-900">{item.title}</h2>
                  <p className="mt-0.5 text-sm text-slate-600">{item.message}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatDateTime(item.createdAt)}</p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {item.relatedMatchId && (
                  <Link
                    to={`/verification/${item.relatedMatchId}`}
                    className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                  >
                    Open Match
                  </Link>
                )}
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => markRead(item.id)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
