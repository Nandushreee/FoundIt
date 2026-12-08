import { Link } from 'react-router-dom';
import { ArrowLeft, Wrench } from 'lucide-react';

export function PhasePlaceholderPage({ title, description, phaseLabel }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-skyaccent-50 px-3 py-1 text-xs font-semibold text-navy-900">
          <Wrench className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
          {phaseLabel}
        </div>
        <h1 className="mt-4 text-2xl font-bold text-navy-900">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Landing Page
          </Link>
        </div>
      </div>
    </div>
  );
}
