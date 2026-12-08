import { Link } from 'react-router-dom';
import { Calendar, ImageIcon, MapPin, Tag } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { formatDateOnly, resolveImageUrl } from '../utils/constants';

export function ItemCard({ report }) {
  const imageSrc = resolveImageUrl(report.imageUrl);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative aspect-[16/10] w-full bg-slate-100">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={`${report.itemName} (${report.reportType})`}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
            <ImageIcon className="h-8 w-8" aria-hidden="true" />
            <span className="text-xs font-medium">No photo attached</span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <StatusBadge value={report.reportType} />
        </div>
        <div className="absolute right-3 top-3">
          <StatusBadge value={report.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-1 text-base font-semibold text-navy-900">{report.itemName}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-600">{report.description}</p>

        <dl className="mt-4 space-y-1.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 shrink-0 text-skyaccent-600" aria-hidden="true" />
            <dt className="sr-only">Category</dt>
            <dd>{report.category}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-skyaccent-600" aria-hidden="true" />
            <dt className="sr-only">Location</dt>
            <dd className="truncate">{report.location?.zone || 'Campus'}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-skyaccent-600" aria-hidden="true" />
            <dt className="sr-only">Date</dt>
            <dd>{formatDateOnly(report.eventDate)}</dd>
          </div>
        </dl>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <Link
            to={`/reports/${report.id}`}
            className="inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-navy-900 transition-colors hover:bg-skyaccent-50"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
