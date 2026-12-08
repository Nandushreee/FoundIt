import { MapPin, Navigation } from 'lucide-react';

export function CampusMapView({ location }) {
  const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const lat = location?.coordinates?.lat;
  const lng = location?.coordinates?.lng;
  const zone = location?.zone || 'Campus Zone';

  if (mapsKey && lat && lng) {
    const src = `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
      mapsKey
    )}&q=${lat},${lng}&zoom=17`;

    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-navy-900">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-skyaccent-600" aria-hidden="true" />
            {zone}
          </span>
          <span className="text-slate-400">Google Maps</span>
        </div>
        <iframe
          title={`Map of ${zone}`}
          src={src}
          className="h-52 w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-skyaccent-100 text-navy-900">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Campus Location Pin
            </p>
            <p className="text-sm font-semibold text-navy-900">{zone}</p>
            {location?.details && <p className="mt-0.5 text-xs text-slate-600">{location.details}</p>}
          </div>
        </div>
        {lat && lng && (
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600">
            <Navigation className="h-3 w-3 text-skyaccent-600" aria-hidden="true" />
            {lat.toFixed(4)}, {lng.toFixed(4)}
          </span>
        )}
      </div>
    </div>
  );
}
