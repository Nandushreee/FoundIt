import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  HelpCircle,
  ImageIcon,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { formatDateOnly, resolveImageUrl } from '../utils/constants';
import { useAuth } from '../context/AuthContext';

const FACTOR_LABELS = [
  { key: 'category', label: 'Category (20%)' },
  { key: 'description', label: 'Description (30%)' },
  { key: 'image', label: 'Visual / Image (20%)' },
  { key: 'colourBrand', label: 'Colour & Brand (15%)' },
  { key: 'location', label: 'Location (10%)' },
  { key: 'time', label: 'Dates (5%)' },
];

export function MatchCenterPage() {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBusyId, setActionBusyId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = statusFilter !== 'all' ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const data = await apiRequest(`/matches${qs}`);
      setMatches(data.matches || []);
    } catch (err) {
      setError(err.message || 'Unable to load AI matches.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const handleReject = async (matchId) => {
    setActionBusyId(matchId);
    try {
      await apiRequest(`/matches/${matchId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'User indicated these items are different.' }),
      });
      await loadMatches();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionBusyId('');
    }
  };

  const handleRequestStaff = async (matchId) => {
    setActionBusyId(matchId);
    try {
      await apiRequest(`/matches/${matchId}/request-staff`, {
        method: 'POST',
        body: JSON.stringify({ note: 'Requested campus staff assistance from Match Center.' }),
      });
      await loadMatches();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionBusyId('');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-skyaccent-50 px-3 py-1 text-xs font-semibold text-navy-900">
            <Sparkles className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
            Multi-Agent Matching Engine
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            AI Match Center
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review potential matches ranked by weighted similarity across category, description,
            image, colour, brand, location, and timing.
          </p>
        </div>

        <div>
          <label htmlFor="match-status-filter" className="sr-only">
            Filter matches by status
          </label>
          <select
            id="match-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-navy-900 focus:border-skyaccent-600"
          >
            <option value="all">All Match Statuses</option>
            <option value="pending">Pending Verification</option>
            <option value="verification_in_progress">Verification In Progress</option>
            <option value="staff_review">Staff Review</option>
            <option value="verified">Verified</option>
            <option value="resolved">Recovered / Resolved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Transparency disclaimer */}
      <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-skyaccent-200 bg-skyaccent-50 p-4 text-xs text-navy-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-skyaccent-600" aria-hidden="true" />
        <p>
          <strong>Important:</strong> A similarity score measures how closely two reports align
          across visible attributes—it is <strong>not</strong> proof of ownership. Every match
          requires ownership verification before handover.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center" role="status">
          <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
        </div>
      ) : matches.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-navy-900">No potential matches yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Submit a lost or found item report and our AI Matching Agent will surface candidates
            automatically.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to="/report-lost"
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
            >
              Report Lost Item
            </Link>
            <Link
              to="/browse"
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              Browse Reports
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {matches.map((match) => {
            const lost = match.lostReport;
            const found = match.foundReport;
            const lostImg = resolveImageUrl(lost?.imageUrl);
            const foundImg = resolveImageUrl(found?.imageUrl);
            const isLostOwner = lost?.reporterId === user?.id;
            const isPrivileged = user?.role === 'staff' || user?.role === 'admin';
            const canVerify =
              (isLostOwner || isPrivileged) &&
              !['rejected', 'resolved'].includes(match.status);
            const busy = actionBusyId === match.id;

            return (
              <article
                key={match.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-navy-900 px-3 py-1 text-xs font-bold text-white">
                      {match.similarityScore}% Similarity
                    </span>
                    <StatusBadge value={match.status} />
                    {match.staffRequested && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        Staff Assistance Requested
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    Detected {formatDateOnly(match.createdAt)}
                  </span>
                </div>

                {/* Comparison Grid */}
                <div className="grid gap-6 p-6 lg:grid-cols-12">
                  {/* Lost Item */}
                  <div className="rounded-lg border border-slate-200 p-4 lg:col-span-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wide text-red-700">
                        Lost Report
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatDateOnly(lost?.eventDate)}
                      </span>
                    </div>
                    <div className="mt-3 flex gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {lostImg ? (
                          <img
                            src={lostImg}
                            alt={lost?.itemName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <ImageIcon className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold text-navy-900">
                          {lost?.itemName}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {lost?.category}
                          {lost?.colour ? ` • ${lost.colour}` : ''}
                          {lost?.brand ? ` • ${lost.brand}` : ''}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-600">
                          <MapPin className="h-3 w-3 text-skyaccent-600" aria-hidden="true" />
                          {lost?.location?.zone}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-2 text-xs text-slate-600">{lost?.description}</p>
                  </div>

                  {/* Found Item */}
                  <div className="rounded-lg border border-slate-200 p-4 lg:col-span-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wide text-skyaccent-600">
                        Found Report
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatDateOnly(found?.eventDate)}
                      </span>
                    </div>
                    <div className="mt-3 flex gap-3">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {foundImg ? (
                          <img
                            src={foundImg}
                            alt={found?.itemName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <ImageIcon className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold text-navy-900">
                          {found?.itemName}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {found?.category}
                          {found?.colour ? ` • ${found.colour}` : ''}
                          {found?.brand ? ` • ${found.brand}` : ''}
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-600">
                          <MapPin className="h-3 w-3 text-skyaccent-600" aria-hidden="true" />
                          {found?.location?.zone}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-2 text-xs text-slate-600">{found?.description}</p>
                  </div>

                  {/* AI Reasons & Breakdown */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 lg:col-span-4">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-navy-900">
                      Why AI matched these items
                    </h3>
                    <ul className="mt-2 space-y-1.5">
                      {(match.matchingReasons || []).map((reason, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-3">
                      {FACTOR_LABELS.map((factor) => {
                        const val = match.scoreBreakdown?.[factor.key] ?? 0;
                        return (
                          <div key={factor.key} className="text-[11px]">
                            <div className="flex justify-between text-slate-600">
                              <span>{factor.label}</span>
                              <span className="font-semibold text-navy-900">{val}%</span>
                            </div>
                            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                              <div
                                className="h-full rounded-full bg-skyaccent-600"
                                style={{ width: `${val}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-3.5">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/verification/${match.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View Match
                    </Link>

                    {canVerify && (
                      <Link
                        to={`/verification/${match.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Start Ownership Verification
                      </Link>
                    )}
                  </div>

                  {!['rejected', 'resolved'].includes(match.status) && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRequestStaff(match.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                      >
                        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Request Staff Assistance
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReject(match.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Reject Match
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
