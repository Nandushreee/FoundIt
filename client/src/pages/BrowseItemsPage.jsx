import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Inbox, Loader2, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../services/api';
import { ItemCard } from '../components/ItemCard';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../utils/constants';

export function BrowseItemsPage() {
  const [reports, setReports] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    q: '',
    reportType: '',
    category: '',
    location: '',
    dateFrom: '',
  });
  const [page, setPage] = useState(1);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '9' });
      if (filters.q.trim()) params.set('q', filters.q.trim());
      if (filters.reportType) params.set('reportType', filters.reportType);
      if (filters.category) params.set('category', filters.category);
      if (filters.location) params.set('location', filters.location);
      if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);

      const data = await apiRequest(`/reports?${params.toString()}`);
      setReports(data.reports || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleFilterChange = (field) => (e) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const resetFilters = () => {
    setPage(1);
    setFilters({ q: '', reportType: '', category: '', location: '', dateFrom: '' });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
            Browse Campus Items
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search reported lost and found items across campus. Private verification details remain
            hidden.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/report-lost"
            className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
          >
            Report Lost
          </Link>
          <Link
            to="/report-found"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            Report Found
          </Link>
        </div>
      </div>

      {/* Filters Bar */}
      <section
        aria-label="Search and filter items"
        className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label htmlFor="browse-search" className="sr-only">
              Search by item name or description
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="browse-search"
                type="search"
                value={filters.q}
                onChange={handleFilterChange('q')}
                placeholder="Search item name, brand, colour..."
                className="block w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="browse-type" className="sr-only">
              Report type
            </label>
            <select
              id="browse-type"
              value={filters.reportType}
              onChange={handleFilterChange('reportType')}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-skyaccent-600"
            >
              <option value="">All types (Lost &amp; Found)</option>
              <option value="lost">Lost items</option>
              <option value="found">Found items</option>
            </select>
          </div>

          <div>
            <label htmlFor="browse-category" className="sr-only">
              Category
            </label>
            <select
              id="browse-category"
              value={filters.category}
              onChange={handleFilterChange('category')}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-skyaccent-600"
            >
              <option value="">All categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="browse-location" className="sr-only">
              Campus location
            </label>
            <select
              id="browse-location"
              value={filters.location}
              onChange={handleFilterChange('location')}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-skyaccent-600"
            >
              <option value="">All campus zones</option>
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.label}>
                  {loc.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <label htmlFor="browse-date">From date:</label>
            <input
              id="browse-date"
              type="date"
              value={filters.dateFrom}
              onChange={handleFilterChange('dateFrom')}
              className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-700"
            />
          </div>

          <div className="flex items-center gap-4">
            <span>{pagination.total} reports</span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-skyaccent-600 hover:text-navy-900"
            >
              Reset filters
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center" role="status">
          <Loader2 className="h-6 w-6 animate-spin text-navy-900" aria-hidden="true" />
        </div>
      ) : reports.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Inbox className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-navy-900">No matching reports found</h2>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing some filters or submit a new lost or found report.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {reports.map((report) => (
              <ItemCard key={report.id} report={report} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-8 flex items-center justify-center gap-3"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <span className="text-sm text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
