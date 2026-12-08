import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo compact />
          <p className="mt-2 max-w-md text-sm text-slate-500">
            Lost something? Let AI find it. Built for safer, faster campus item recovery with
            privacy-first ownership verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
          <Link to="/browse" className="hover:text-navy-900">
            Browse Items
          </Link>
          <Link to="/report-lost" className="hover:text-navy-900">
            Report Lost
          </Link>
          <Link to="/report-found" className="hover:text-navy-900">
            Report Found
          </Link>
          <Link to="/login" className="hover:text-navy-900">
            Sign In
          </Link>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <p>&copy; {new Date().getFullYear()} Found ID! Campus Recovery Platform.</p>
          <p className="inline-flex items-center gap-1.5 text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            Private identifying details are never shown publicly.
          </p>
        </div>
      </div>
    </footer>
  );
}
