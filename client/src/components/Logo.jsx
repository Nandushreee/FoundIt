import { SearchCheck } from 'lucide-react';

export function Logo({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-skyaccent-400 shadow-sm">
        <SearchCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-lg font-bold tracking-tight text-navy-900">
          Found <span className="text-skyaccent-600">ID!</span>
        </span>
        {!compact && (
          <span className="mt-0.5 text-[11px] font-medium text-slate-500">
            Campus Lost &amp; Found
          </span>
        )}
      </span>
    </span>
  );
}
