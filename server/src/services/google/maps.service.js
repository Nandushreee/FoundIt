import { CAMPUS_LOCATIONS, findCampusLocation } from '../../config/campusLocations.js';
import { env } from '../../config/env.js';

/**
 * Resolves campus coordinates using Google Maps Geocoding API when configured
 * for custom addresses, falling back cleanly to structured campus zone coordinates.
 */
export async function resolveCampusCoordinates(zoneText) {
  const known = findCampusLocation(zoneText);
  if (known) {
    return {
      source: 'campus-registry',
      zone: known.label,
      lat: known.lat,
      lng: known.lng,
    };
  }

  if (env.services.googleMapsConfigured && zoneText) {
    try {
      const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        zoneText
      )}&key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = await res.json();
        const loc = data?.results?.[0]?.geometry?.location;
        if (loc) {
          return {
            source: 'google-maps',
            zone: zoneText,
            lat: loc.lat,
            lng: loc.lng,
          };
        }
      }
    } catch {
      // Fall back to default campus centroid
    }
  }

  return {
    source: 'campus-zone-fallback',
    zone: zoneText || CAMPUS_LOCATIONS[0].label,
    lat: CAMPUS_LOCATIONS[0].lat,
    lng: CAMPUS_LOCATIONS[0].lng,
  };
}
