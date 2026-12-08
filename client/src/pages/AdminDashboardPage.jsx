import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  CheckCircle2,
  Flag,
  Loader2,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateOnly } from '../utils/constants';

export function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/dashboard/admin');
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load admin analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const handleRoleChange = async (userId, role) => {
    await apiRequest(`/dashboard/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    await loadAdmin();
  };

  const handleFlagToggle = async (report) => {
    await apiRequest(`/dashboard/admin/reports/${report.id}/flag`, {
      method: 'PATCH',
      body: JSON.stringify({
        isSuspicious: !report.isSuspicious,
        flaggedReason: !report.isSuspicious ? 'Flagged during admin moderation review' : '',
      }),
    });
    await loadAdmin();
  };

  const handleMatchAction = async (matchId, action) => {
    await apiRequest(`/dashboard/admin/matches/${matchId}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    await loadAdmin();
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
      </div>
    );
  }

  const m = data?.metrics || {};
  const maxCategory = Math.max(1, ...(data?.charts?.byCategory || []).map((c) => c.count));

  const kpis = [
    { label: 'Registered Users', value: m.totalUsers ?? 0, icon: Users },
    { label: 'Lost Reports', value: m.totalLostReports ?? 0, icon: ShieldAlert },
    { label: 'Found Reports', value: m.totalFoundReports ?? 0, icon: Sparkles },
    { label: 'AI Matches', value: m.totalMatches ?? 0, icon: BarChart3 },
    { label: 'Pending Verifications', value: m.pendingVerifications ?? 0, icon: Flag },
    {
      label: 'Recovered (Rate)',
      value: `${m.recoveredItems ?? 0} (${m.recoveryRate ?? 0}%)`,
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
          Administrator Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Platform analytics, user role administration, AI match oversight, and report moderation.
        </p>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Metrics */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {item.label}
                </span>
                <Icon className="h-4 w-4 text-skyaccent-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-navy-900">{item.value}</p>
            </div>
          );
        })}
      </div>

      {/* Analytics Charts */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900">Reports by Category</h2>
          {data?.charts?.byCategory?.length ? (
            <div className="mt-4 space-y-3" role="img" aria-label="Bar chart of reports by category">
              {data.charts.byCategory.map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span>{item.label}</span>
                    <span>{item.count}</span>
                  </div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-navy-900"
                      style={{ width: `${Math.round((item.count / maxCategory) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No category data yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900">AI Match Review Queue</h2>
          {data?.matchQueue?.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {data.matchQueue.map((match) => (
                <li key={match.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-navy-900">
                      {match.lostItemName} ↔ {match.foundItemName}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge value={match.status} />
                      <span className="text-xs text-slate-500">{match.similarityScore}% similarity</span>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <Link
                      to={`/verification/${match.id}`}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                    >
                      Inspect
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleMatchAction(match.id, 'approve')}
                      className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMatchAction(match.id, 'reject')}
                      className="rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Match review queue is clear.</p>
          )}
        </section>
      </div>

      {/* Reports Moderation & User Management */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900">
            Recent Reports &amp; Suspicious Moderation
          </h2>
          {data?.recentReports?.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {data.recentReports.map((report) => (
                <li key={report.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      to={`/reports/${report.id}`}
                      className="truncate text-sm font-semibold text-navy-900 hover:underline"
                    >
                      {report.itemName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {report.category} • {formatDateOnly(report.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge value={report.status} />
                    <button
                      type="button"
                      onClick={() => handleFlagToggle(report)}
                      className={`rounded border px-2.5 py-1 text-xs font-semibold ${
                        report.isSuspicious
                          ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                          : 'border-red-200 text-red-700 hover:bg-red-50'
                      }`}
                    >
                      {report.isSuspicious ? 'Restore' : 'Flag'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No reports recorded yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900">User Management</h2>
          {data?.users?.length ? (
            <ul className="mt-4 divide-y divide-slate-100">
              {data.users.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-900">{u.name}</p>
                    <p className="truncate text-xs text-slate-500">{u.email}</p>
                  </div>
                  <label className="sr-only" htmlFor={`role-${u.id}`}>
                    Role for {u.name}
                  </label>
                  <select
                    id={`role-${u.id}`}
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-navy-900"
                  >
                    <option value="student">Student</option>
                    <option value="staff">Campus Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No users registered.</p>
          )}
        </section>
      </div>
    </div>
  );
}
