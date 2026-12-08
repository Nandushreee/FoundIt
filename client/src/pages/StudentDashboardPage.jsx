import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  Loader2,
  SearchCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateOnly, formatDateTime } from '../utils/constants';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await apiRequest('/dashboard/student');
        if (!cancelled) setData(res);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load dashboard.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
      </div>
    );
  }

  const stats = data?.stats || {
    totalLost: 0,
    totalFound: 0,
    potentialMatches: 0,
    recoveredItems: 0,
  };

  const statCards = [
    { label: 'Lost Reports', value: stats.totalLost, icon: ClipboardList, tone: 'text-red-700 bg-red-50' },
    { label: 'Found Reports', value: stats.totalFound, icon: SearchCheck, tone: 'text-skyaccent-600 bg-skyaccent-50' },
    { label: 'Potential Matches', value: stats.potentialMatches, icon: Sparkles, tone: 'text-navy-900 bg-skyaccent-100' },
    { label: 'Items Recovered', value: stats.recoveredItems, icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your reported campus belongings, AI matches, and recovery status.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/report-lost"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-navy-800"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Report Lost Item
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            Report Found Item
          </Link>
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* KPIs */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {card.label}
                </span>
                <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.tone}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-bold text-navy-900">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Activity & Notifications */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy-900">Recent Reports</h2>
            <Link to="/my-reports" className="text-xs font-semibold text-skyaccent-600 hover:text-navy-900">
              View all
            </Link>
          </div>
          {data?.recentReports?.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {data.recentReports.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      to={`/reports/${r.id}`}
                      className="truncate text-sm font-semibold text-navy-900 hover:underline"
                    >
                      {r.itemName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {r.location?.zone} • {formatDateOnly(r.eventDate)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <StatusBadge value={r.reportType} />
                    <StatusBadge value={r.status} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No reports submitted yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-navy-900">
              <BellRing className="h-4 w-4 text-skyaccent-600" aria-hidden="true" />
              Recent Notifications
            </h2>
            <Link to="/notifications" className="text-xs font-semibold text-skyaccent-600 hover:text-navy-900">
              Open inbox
            </Link>
          </div>
          {data?.recentNotifications?.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {data.recentNotifications.map((n) => (
                <li key={n.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-navy-900">{n.title}</p>
                    {!n.read && (
                      <span className="rounded-full bg-skyaccent-100 px-2 py-0.5 text-[10px] font-bold text-navy-900">
                        New
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No notifications yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
