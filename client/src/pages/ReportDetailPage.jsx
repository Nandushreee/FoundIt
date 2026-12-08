import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, ImageIcon, Loader2, Lock, MapPin, Tag } from 'lucide-react';
import { apiRequest } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { CampusMapView } from '../components/CampusMapView';
import { formatDateTime, resolveImageUrl } from '../utils/constants';

export function ReportDetailPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await apiRequest(`/reports/${id}`);
        if (!cancelled) {
          setReport(res.report);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load report details.');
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
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error || 'Report not found.'}
        </div>
      </div>
    );
  }

  const imageSrc = resolveImageUrl(report.imageUrl);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        to="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Browse Items
      </Link>

      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid md:grid-cols-12">
          <div className="bg-slate-100 md:col-span-5">
            {imageSrc ? (
              <img
                src={imageSrc}
                alt={report.itemName}
                className="h-full max-h-80 w-full object-cover"
              />
            ) : (
              <div className="flex h-64 flex-col items-center justify-center text-slate-400 md:h-full">
                <ImageIcon className="h-10 w-10" aria-hidden="true" />
                <span className="mt-2 text-xs">No photo uploaded</span>
              </div>
            )}
          </div>

          <div className="p-6 md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={report.reportType} />
              <StatusBadge value={report.status} />
            </div>

            <h1 className="mt-3 text-2xl font-bold text-navy-900">{report.itemName}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{report.description}</p>

            <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Tag className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
                  Category
                </dt>
                <dd className="mt-0.5 font-medium text-navy-900">{report.category}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
                  Campus Zone
                </dt>
                <dd className="mt-0.5 font-medium text-navy-900">
                  {report.location?.zone}
                  {report.location?.details ? ` — ${report.location.details}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Colour &amp; Brand</dt>
                <dd className="mt-0.5 font-medium text-navy-900">
                  {[report.colour, report.brand].filter(Boolean).join(' • ') || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
                  Approximate Date
                </dt>
                <dd className="mt-0.5 font-medium text-navy-900">
                  {formatDateTime(report.eventDate)}
                </dd>
              </div>
            </dl>

            {report.privateCharacteristics !== undefined && report.privateCharacteristics && (
              <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <p className="flex items-center gap-1.5 font-semibold">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Private Identifying Characteristics (visible only to owner &amp; staff)
                </p>
                <p className="mt-1">{report.privateCharacteristics}</p>
              </div>
            )}

            <div className="mt-5">
              <CampusMapView location={report.location} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
