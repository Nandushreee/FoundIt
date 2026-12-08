import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Inbox, Loader2, Sparkles } from 'lucide-react';
import { apiRequest } from '../services/api';
import { ItemCard } from '../components/ItemCard';
import { StatusBadge } from '../components/StatusBadge';

const TABS = [
  { id: 'lost', label: 'My Lost Reports' },
  { id: 'found', label: 'My Found Reports' },
  { id: 'matches', label: 'Potential Matches' },
  { id: 'verification', label: 'Verification Pending' },
  { id: 'recovered', label: 'Recovered Items' },
];

export function MyReportsPage() {
  const [activeTab, setActiveTab] = useState('lost');
  const [reports, setReports] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [reportsRes, matchesRes] = await Promise.all([
          apiRequest('/reports/mine'),
          apiRequest('/matches').catch(() => ({ matches: [] })),
        ]);
        if (!cancelled) {
          setReports(reportsRes.reports || []);
          setMatches(matchesRes.matches || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load your reports.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredReports = reports.filter((r) => {
    if (activeTab === 'lost') return r.reportType === 'lost' && r.status !== 'recovered';
    if (activeTab === 'found') return r.reportType === 'found' && r.status !== 'recovered';
    if (activeTab === 'verification') return r.status === 'verification_pending';
    if (activeTab === 'recovered') return r.status === 'recovered';
    return false;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">My Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track submitted items, AI match detections, and ownership verification progress.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/report-lost"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Report Lost
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            Report Found
          </Link>
        </div>
      </div>

      <div role="tablist" aria-label="Report categories" className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-navy-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[25vh] items-center justify-center" role="status">
          <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
        </div>
      ) : activeTab === 'matches' ? (
        matches.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Sparkles className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-navy-900">No potential matches yet</h2>
            <p className="mt-1 text-sm text-slate-500">
              When our Matching Agent finds similar lost and found items, they will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {matches.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={m.status} />
                    <span className="text-xs font-semibold text-skyaccent-600">
                      Similarity Score: {m.similarityScore}%
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-navy-900">
                    {m.lostReport?.itemName} ↔ {m.foundReport?.itemName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {m.matchingReasons?.slice(0, 3).join(' • ')}
                  </p>
                </div>
                <Link
                  to="/matches"
                  className="shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                >
                  Open in Match Center
                </Link>
              </div>
            ))}
          </div>
        )
      ) : filteredReports.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Inbox className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-navy-900">No items in this view</h2>
          <p className="mt-1 text-sm text-slate-500">
            Reports matching this category will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredReports.map((report) => (
            <ItemCard key={report.id} report={report} />
          ))}
        </div>
      )}
    </div>
  );
}
