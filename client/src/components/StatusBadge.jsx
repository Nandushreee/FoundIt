const BADGE_STYLES = {
  lost: 'bg-red-50 text-red-700 border-red-200',
  found: 'bg-skyaccent-50 text-navy-900 border-skyaccent-200',
  open: 'bg-slate-100 text-slate-700 border-slate-200',
  matched: 'bg-skyaccent-100 text-navy-900 border-skyaccent-200',
  verification_pending: 'bg-amber-50 text-amber-800 border-amber-200',
  verification_in_progress: 'bg-amber-50 text-amber-800 border-amber-200',
  staff_review: 'bg-amber-50 text-amber-800 border-amber-200',
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  recovered: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  flagged: 'bg-red-100 text-red-800 border-red-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
};

const LABELS = {
  lost: 'Lost',
  found: 'Found',
  open: 'Open',
  matched: 'Potential Match',
  verification_pending: 'Verification Pending',
  verification_in_progress: 'Verifying',
  staff_review: 'Staff Review',
  verified: 'Verified',
  recovered: 'Recovered',
  resolved: 'Resolved',
  closed: 'Closed',
  rejected: 'Rejected',
  flagged: 'Flagged',
  pending: 'Pending',
};

export function StatusBadge({ value }) {
  const key = String(value || 'open').toLowerCase();
  const classes = BADGE_STYLES[key] || BADGE_STYLES.open;
  const label = LABELS[key] || value;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
    >
      {label}
    </span>
  );
}
