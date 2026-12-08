import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, PackageCheck, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { apiRequest } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateOnly } from '../utils/constants';

export function StaffDashboardPage() {
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStaffDesk = useCallback(async (q = '') => {
    setLoading(true);
    setError('');
    try {
      const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
      const res = await apiRequest(`/dashboard/staff${qs}`);
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load staff workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaffDesk();
  }, [loadStaffDesk]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadStaffDesk(search);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Campus Staff Desk
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review pending ownership verifications, coordinate campus handovers, and confirm
            recoveries.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reports..."
              aria-label="Search campus reports"
              className="rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
          >
            Search
          </button>
        </form>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center" role="status">
          <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* Pending Verifications & Matches */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-semibold text-navy-900">
                <ShieldCheck className="h-4 w-4 text-amber-600" aria-hidden="true" />
                Pending Verification Queue
              </h2>
              {data?.pendingVerifications?.length ? (
                <ul className="mt-4 divide-y divide-slate-100">
                  {data.pendingVerifications.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy-900">
                          {v.lostItemName} ↔ {v.foundItemName}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <StatusBadge value={v.verificationResult} />
                          {typeof v.evaluation?.score === 'number' && (
                            <span className="text-xs text-slate-500">
                              Consistency: {v.evaluation.score}%
                            </span>
                          )}
                        </div>
                      </div>
                      <Link
                        to={`/verification/${v.matchId}`}
                        className="shrink-0 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                      >
                        Review
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-slate-500">No verifications awaiting review.</p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-semibold text-navy-900">
                <Sparkles className="h-4 w-4 text-skyaccent-600" aria-hidden="true" />
                Active AI Matches
              </h2>
              {data?.matches?.length ? (
                <ul className="mt-4 divide-y divide-slate-100">
                  {data.matches.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy-900">
                          {m.lostItemName} ↔ {m.foundItemName}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <StatusBadge value={m.status} />
                          <span className="text-xs text-slate-500">{m.similarityScore}% similarity</span>
                        </div>
                      </div>
                      <Link
                        to={`/verification/${m.id}`}
                        className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                      >
                        Open
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-slate-500">No active matches.</p>
              )}
            </section>
          </div>

          {/* Handover Management & Recent Reports */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-semibold text-navy-900">
                <PackageCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Handover &amp; Recovery Records
              </h2>
              {data?.handovers?.length ? (
                <ul className="mt-4 divide-y divide-slate-100">
                  {data.handovers.map((h) => (
                    <li key={h.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-semibold text-navy-900">{h.itemName}</p>
                        <p className="text-xs text-slate-500">{h.handoverLocation}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={h.recoveryConfirmed ? 'recovered' : h.handoverStatus} />
                        <Link
                          to={`/verification/${h.matchId}`}
                          className="text-xs font-semibold text-skyaccent-600 hover:text-navy-900"
                        >
                          Manage
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-slate-500">No handover records yet.</p>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-navy-900">Campus Reports</h2>
              {data?.reports?.length ? (
                <ul className="mt-4 divide-y divide-slate-100">
                  {data.reports.map((r) => (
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
                <p className="mt-4 text-sm text-slate-500">No matching reports.</p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
