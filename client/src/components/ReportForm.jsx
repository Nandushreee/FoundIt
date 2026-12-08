import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../utils/constants';

export function ReportForm({ reportType }) {
  const isFound = reportType === 'found';

  const [form, setForm] = useState({
    itemName: '',
    category: '',
    description: '',
    colour: '',
    brand: '',
    eventDate: new Date().toISOString().slice(0, 16),
    locationZone: '',
    locationDetails: '',
    privateCharacteristics: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedResult, setSubmittedResult] = useState(null);

  const handleField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5 MB or smaller.');
      return;
    }

    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.itemName.trim().length < 2) {
      setError('Please enter a descriptive item name.');
      return;
    }
    if (!form.category) {
      setError('Please select an item category.');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Please enter at least 10 characters in the description.');
      return;
    }
    if (!form.locationZone) {
      setError('Please select the campus location.');
      return;
    }
    if (!form.eventDate) {
      setError('Please provide the approximate date and time.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('reportType', reportType);
      payload.append('itemName', form.itemName.trim());
      payload.append('category', form.category);
      payload.append('description', form.description.trim());
      payload.append('colour', form.colour.trim());
      payload.append('brand', form.brand.trim());
      payload.append('eventDate', form.eventDate);
      payload.append('locationZone', form.locationZone);
      payload.append('locationDetails', form.locationDetails.trim());
      payload.append('privateCharacteristics', form.privateCharacteristics.trim());
      if (imageFile) {
        payload.append('image', imageFile);
      }

      const data = await apiRequest('/reports', {
        method: 'POST',
        body: payload,
      });

      setSubmittedResult(data);
    } catch (err) {
      setError(err.message || 'Unable to submit report. Please review your details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    const matchCount = submittedResult.aiWorkflow?.matchesFound || 0;
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-navy-900">
            {isFound ? 'Found item report submitted' : 'Lost item report submitted'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your report for{' '}
            <span className="font-semibold text-navy-900">{submittedResult.report.itemName}</span>{' '}
            has been saved and analyzed by the Found ID! matching pipeline.
          </p>

          <div className="mt-6 rounded-lg border border-skyaccent-200 bg-skyaccent-50 p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-skyaccent-600" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-navy-900">
                  {matchCount > 0
                    ? `${matchCount} potential ${matchCount === 1 ? 'match' : 'matches'} detected!`
                    : 'AI Matching Active'}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {matchCount > 0
                    ? 'Review the match factors in the AI Match Center and proceed with ownership verification.'
                    : 'No strong matches yet. We will automatically notify you when a matching report is submitted.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/matches"
              className="rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
            >
              Open AI Match Center
            </Link>
            <Link
              to={`/reports/${submittedResult.report.id}`}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-50"
            >
              View Report
            </Link>
            <Link
              to="/my-reports"
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              My Reports
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
          {isFound ? 'Report a Found Item' : 'Report a Lost Item'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {isFound
            ? 'Help return a campus belonging to its rightful owner. Private identifying details stay hidden.'
            : 'Provide clear details so our AI matching agents can compare against found items on campus.'}
        </p>
      </div>

      {isFound && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">Privacy protection for found items</p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
              Do not enter ID numbers, wallet contents, or serial numbers in the public description.
              Place private characteristics in the dedicated verification field below so only
              ownership verification can check them.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="itemName" className="block text-sm font-medium text-navy-900">
                Item Name <span className="text-red-600">*</span>
              </label>
              <input
                id="itemName"
                type="text"
                required
                value={form.itemName}
                onChange={handleField('itemName')}
                placeholder={isFound ? 'e.g. Black Insulated Water Bottle' : 'e.g. Black Samsung Water Bottle'}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
              />
            </div>

            <div>
              <label htmlFor="category" className="block text-sm font-medium text-navy-900">
                Category <span className="text-red-600">*</span>
              </label>
              <select
                id="category"
                required
                value={form.category}
                onChange={handleField('category')}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
              >
                <option value="">Select a category</option>
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-navy-900">
              Public Description <span className="text-red-600">*</span>
            </label>
            <textarea
              id="description"
              rows={3}
              required
              value={form.description}
              onChange={handleField('description')}
              placeholder={
                isFound
                  ? 'Describe general visible appearance without exposing serials or private contents...'
                  : 'Describe size, material, stickers, case, or where you might have left it...'
              }
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="colour" className="block text-sm font-medium text-navy-900">
                Primary Colour
              </label>
              <input
                id="colour"
                type="text"
                value={form.colour}
                onChange={handleField('colour')}
                placeholder="e.g. Matte Black, Sky Blue"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
              />
            </div>

            <div>
              <label htmlFor="brand" className="block text-sm font-medium text-navy-900">
                Brand / Model <span className="font-normal text-slate-500">(if applicable)</span>
              </label>
              <input
                id="brand"
                type="text"
                value={form.brand}
                onChange={handleField('brand')}
                placeholder="e.g. Samsung, Apple, Hydro Flask"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="locationZone" className="block text-sm font-medium text-navy-900">
                {isFound ? 'Location Found' : 'Last Seen Campus Location'}{' '}
                <span className="text-red-600">*</span>
              </label>
              <select
                id="locationZone"
                required
                value={form.locationZone}
                onChange={handleField('locationZone')}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
              >
                <option value="">Select campus zone</option>
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.label}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="eventDate" className="block text-sm font-medium text-navy-900">
                {isFound ? 'Date & Time Found' : 'Approximate Date & Time Lost'}{' '}
                <span className="text-red-600">*</span>
              </label>
              <input
                id="eventDate"
                type="datetime-local"
                required
                value={form.eventDate}
                onChange={handleField('eventDate')}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="locationDetails" className="block text-sm font-medium text-navy-900">
              Specific Spot Details <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="locationDetails"
              type="text"
              value={form.locationDetails}
              onChange={handleField('locationDetails')}
              placeholder="e.g. Second floor study desk near the window"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
            />
          </div>

          <div>
            <label
              htmlFor="privateCharacteristics"
              className="block text-sm font-medium text-navy-900"
            >
              {isFound
                ? 'Private Identifying Characteristics (hidden from public)'
                : 'Additional Identifying Details (kept private)'}
            </label>
            <textarea
              id="privateCharacteristics"
              rows={2}
              value={form.privateCharacteristics}
              onChange={handleField('privateCharacteristics')}
              placeholder={
                isFound
                  ? 'e.g. Small scratch on bottom cap, name engraved inside, sticker inside pocket, ID suffix...'
                  : 'e.g. Lockscreen wallpaper, initials inside cap, specific scratch or keychain...'
              }
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-skyaccent-600 focus:ring-1 focus:ring-skyaccent-600"
            />
            <p className="mt-1 text-xs text-slate-500">
              Used exclusively for ownership verification questions—never shown on public browse
              cards.
            </p>
          </div>

          <div>
            <span className="block text-sm font-medium text-navy-900">
              Item Image <span className="font-normal text-slate-500">(optional, JPEG/PNG/WebP up to 5 MB)</span>
            </span>

            {imagePreview ? (
              <div className="mt-2 flex items-start gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <img
                  src={imagePreview}
                  alt="Selected item preview"
                  className="h-24 w-24 rounded-lg object-cover"
                />
                <div className="flex-1 text-xs text-slate-600">
                  <p className="font-medium text-navy-900">{imageFile?.name}</p>
                  <p className="mt-0.5">{Math.round((imageFile?.size || 0) / 1024)} KB</p>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="mt-2 inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove image
                  </button>
                </div>
              </div>
            ) : (
              <label
                htmlFor="item-image-upload"
                className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-6 text-center transition-colors hover:border-skyaccent-500 hover:bg-skyaccent-50/40"
              >
                <ImagePlus className="h-7 w-7 text-slate-400" aria-hidden="true" />
                <span className="mt-2 text-sm font-medium text-navy-900">
                  Click to upload an item photo
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  Analyzed by our Image Intelligence Agent to improve matching
                </span>
                <input
                  id="item-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <Link
              to="/dashboard"
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Submitting &amp; Analyzing...
                </>
              ) : isFound ? (
                'Submit Found Report'
              ) : (
                'Submit Lost Report'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
