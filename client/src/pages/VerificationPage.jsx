import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  PackageCheck,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { CampusMapView } from '../components/CampusMapView';
import { formatDateTime } from '../utils/constants';

export function VerificationPage() {
  const { matchId } = useParams();

  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [staffNote, setStaffNote] = useState('');
  const [handoverLocation, setHandoverLocation] = useState('Campus Lost & Found Desk (Student Union)');
  const [handoverNotes, setHandoverNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadContext = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/verifications/${matchId}`);
      setData(res);
      if (res.recovery?.handoverLocation) {
        setHandoverLocation(res.recovery.handoverLocation);
      }
      if (res.recovery?.handoverNotes) {
        setHandoverNotes(res.recovery.handoverNotes);
      }
      if (res.verification?.responses?.length) {
        const mapped = {};
        for (const r of res.verification.responses) {
          mapped[r.questionId] = r.answer;
        }
        setAnswers(mapped);
      }
    } catch (err) {
      setError(err.message || 'Unable to load verification workflow.');
    } finally {
      setLoading(false);
    }
  }, [matchId]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const handleStartVerification = async () => {
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      await apiRequest(`/verifications/start/${matchId}`, { method: 'POST' });
      setSuccessMsg('Verification questions prepared. Answer each question below.');
      await loadContext();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitAnswers = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      const verificationId = data.verification._id;
      const responses = (data.verification.questions || []).map((q) => ({
        questionId: q.id,
        answer: answers[q.id] || '',
      }));

      await apiRequest(`/verifications/${verificationId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ responses }),
      });
      setSuccessMsg('Verification responses submitted and evaluated.');
      await loadContext();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStaffDecision = async (decision) => {
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      await apiRequest(`/verifications/${data.verification._id}/staff-review`, {
        method: 'POST',
        body: JSON.stringify({ decision, note: staffNote }),
      });
      setSuccessMsg(`Staff review recorded (${decision}).`);
      await loadContext();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleHandover = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      await apiRequest(`/recoveries/${matchId}/handover`, {
        method: 'POST',
        body: JSON.stringify({
          handoverStatus: 'ready_for_pickup',
          handoverLocation,
          handoverNotes,
        }),
      });
      setSuccessMsg('Handover pickup details updated.');
      await loadContext();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmRecovery = async () => {
    setBusy(true);
    setError('');
    setSuccessMsg('');
    try {
      await apiRequest(`/recoveries/${matchId}/confirm`, { method: 'POST' });
      setSuccessMsg('Item recovery confirmed! Both reports are now marked recovered.');
      await loadContext();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
      </div>
    );
  }

  if (!data?.match) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error || 'Verification match not found.'}
        </div>
      </div>
    );
  }

  const { match, verification, recovery, permissions } = data;
  const isVerified =
    verification && ['passed', 'staff_approved'].includes(verification.verificationResult);
  const isCompleted = recovery?.recoveryConfirmed;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/matches"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to AI Match Center
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Ownership Verification &amp; Recovery
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Securely verify item ownership before coordinating campus handover. Private details on
            file are never disclosed upfront.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={match.status} />
          {verification && <StatusBadge value={verification.verificationResult} />}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Match Context */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-red-700">Lost Report</p>
          <h2 className="mt-1 text-lg font-semibold text-navy-900">{match.lostReport?.itemName}</h2>
          <p className="mt-1 text-sm text-slate-600">{match.lostReport?.description}</p>
          <div className="mt-4">
            <CampusMapView location={match.lostReport?.location} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-skyaccent-600">
            Found Report
          </p>
          <h2 className="mt-1 text-lg font-semibold text-navy-900">
            {match.foundReport?.itemName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{match.foundReport?.description}</p>
          <div className="mt-4">
            <CampusMapView location={match.foundReport?.location} />
          </div>
        </div>
      </div>

      {/* Step 1: Questions & Responses */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-navy-900" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-navy-900">1. Ownership Questions</h2>
        </div>

        {!verification ? (
          <div className="mt-4">
            <p className="text-sm text-slate-600">
              Start ownership verification to answer targeted questions generated from the found
              report&apos;s private characteristics.
            </p>
            {permissions.canStartOrAnswer ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleStartVerification}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Generate Verification Questions
              </button>
            ) : (
              <p className="mt-3 text-xs font-medium text-amber-700">
                Waiting for the lost-item reporter to initiate verification.
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmitAnswers} className="mt-4 space-y-4">
            {verification.questions.map((q, index) => (
              <div key={q.id}>
                <label htmlFor={`q-${q.id}`} className="block text-sm font-medium text-navy-900">
                  {index + 1}. {q.prompt}
                </label>
                <textarea
                  id={`q-${q.id}`}
                  rows={2}
                  disabled={!permissions.canStartOrAnswer || isVerified}
                  value={answers[q.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Provide specific details only the owner would know..."
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-50"
                />
              </div>
            ))}

            {verification.evaluation?.summary && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <p className="font-semibold text-navy-900">
                  Evaluation Summary (Consistency: {verification.evaluation.score ?? 0}%)
                </p>
                <p className="mt-1 text-slate-600">{verification.evaluation.summary}</p>
              </div>
            )}

            {permissions.canStartOrAnswer && !isVerified && (
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Submit Answers for Verification
              </button>
            )}
          </form>
        )}
      </section>

      {/* Step 2: Staff Review (Staff/Admin) */}
      {verification && permissions.canStaffReview && !isCompleted && (
        <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50/50 p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-amber-800" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-navy-900">Campus Staff Review Controls</h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Staff and administrators can manually approve or reject verification after reviewing
            responses.
          </p>
          <div className="mt-4">
            <label htmlFor="staff-note" className="block text-xs font-medium text-navy-900">
              Staff Review Note
            </label>
            <input
              id="staff-note"
              type="text"
              value={staffNote}
              onChange={(e) => setStaffNote(e.target.value)}
              placeholder="e.g. Checked student ID and confirmed distinguishing scratch in person"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStaffDecision('approve')}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              Approve Ownership
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStaffDecision('reject')}
              className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              Reject Match
            </button>
          </div>
        </section>
      )}

      {/* Step 3: Handover & Recovery Confirmation */}
      {isVerified && (
        <section className="mt-6 rounded-xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PackageCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-navy-900">
                2. Handover &amp; Recovery Confirmation
              </h2>
            </div>
            {recovery && <StatusBadge value={recovery.handoverStatus} />}
          </div>

          {permissions.canCoordinateHandover && !isCompleted && (
            <form onSubmit={handleScheduleHandover} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="handover-loc"
                  className="block text-xs font-medium text-navy-900"
                >
                  Pickup / Handover Location
                </label>
                <input
                  id="handover-loc"
                  type="text"
                  value={handoverLocation}
                  onChange={(e) => setHandoverLocation(e.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="handover-notes"
                  className="block text-xs font-medium text-navy-900"
                >
                  Handover Instructions
                </label>
                <input
                  id="handover-notes"
                  type="text"
                  value={handoverNotes}
                  onChange={(e) => setHandoverNotes(e.target.value)}
                  placeholder="e.g. Available 10 AM - 4 PM at Student Union Desk"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg border border-navy-900 px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-skyaccent-50 disabled:opacity-60"
                >
                  Update Handover Details
                </button>
              </div>
            </form>
          )}

          {recovery && (
            <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
              <p>
                <strong>Pickup Location:</strong> {recovery.handoverLocation}
              </p>
              {recovery.handoverNotes && (
                <p className="mt-1">
                  <strong>Instructions:</strong> {recovery.handoverNotes}
                </p>
              )}
              {isCompleted && (
                <p className="mt-2 font-semibold text-emerald-700">
                  Recovery confirmed on {formatDateTime(recovery.recoveredAt)}.
                </p>
              )}
            </div>
          )}

          {permissions.canConfirmRecovery && !isCompleted && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmRecovery}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirm Item Recovered
              </button>
            </div>
          )}
        </section>
      )}

      {/* Audit Trail */}
      {verification?.auditTrail?.length > 0 && (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
              Verification &amp; Recovery Audit Trail
            </h2>
          </div>
          <ol className="mt-4 space-y-3 border-l-2 border-slate-200 pl-4">
            {verification.auditTrail.map((entry, idx) => (
              <li key={idx} className="text-xs">
                <p className="font-semibold text-navy-900">
                  {entry.action.replace(/_/g, ' ')} — {entry.actorName || 'System'} (
                  {entry.actorRole || 'system'})
                </p>
                <p className="text-slate-600">{entry.note}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {formatDateTime(entry.timestamp)}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
