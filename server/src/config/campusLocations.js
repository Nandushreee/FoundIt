export const CAMPUS_LOCATIONS = [
  {
    id: 'central-library',
    label: 'Central Library',
    lat: 12.9718,
    lng: 77.5946,
    nearby: ['student-union', 'admin-building', 'auditorium'],
  },
  {
    id: 'engineering-block',
    label: 'Engineering Block',
    lat: 12.9731,
    lng: 77.5961,
    nearby: ['science-hall', 'cafeteria', 'parking-lot'],
  },
  {
    id: 'science-hall',
    label: 'Science Hall',
    lat: 12.9726,
    lng: 77.5955,
    nearby: ['engineering-block', 'central-library'],
  },
  {
    id: 'student-union',
    label: 'Student Union',
    lat: 12.9714,
    lng: 77.5938,
    nearby: ['central-library', 'cafeteria', 'auditorium'],
  },
  {
    id: 'cafeteria',
    label: 'Campus Cafeteria',
    lat: 12.9721,
    lng: 77.5931,
    nearby: ['student-union', 'engineering-block', 'hostel-area'],
  },
  {
    id: 'sports-complex',
    label: 'Sports Complex',
    lat: 12.9702,
    lng: 77.5924,
    nearby: ['hostel-area', 'main-gate'],
  },
  {
    id: 'hostel-area',
    label: 'Hostel & Residence Area',
    lat: 12.9708,
    lng: 77.5919,
    nearby: ['cafeteria', 'sports-complex'],
  },
  {
    id: 'auditorium',
    label: 'Main Auditorium',
    lat: 12.9716,
    lng: 77.5952,
    nearby: ['central-library', 'student-union', 'admin-building'],
  },
  {
    id: 'admin-building',
    label: 'Administration Building',
    lat: 12.9722,
    lng: 77.5948,
    nearby: ['central-library', 'auditorium', 'main-gate'],
  },
  {
    id: 'main-gate',
    label: 'Main Campus Gate',
    lat: 12.9698,
    lng: 77.5944,
    nearby: ['admin-building', 'sports-complex', 'parking-lot'],
  },
  {
    id: 'parking-lot',
    label: 'Campus Parking Lot',
    lat: 12.9735,
    lng: 77.5968,
    nearby: ['engineering-block', 'main-gate'],
  },
  {
    id: 'other',
    label: 'Other Campus Area',
    lat: 12.9715,
    lng: 77.5945,
    nearby: [],
  },
];

export function findCampusLocation(zoneOrLabel) {
  if (!zoneOrLabel) return null;
  const normalized = String(zoneOrLabel).trim().toLowerCase();
  return (
    CAMPUS_LOCATIONS.find(
      (loc) => loc.id === normalized || loc.label.toLowerCase() === normalized
    ) || null
  );
}

/**
 * Computes normalized campus proximity score in [0, 1].
 */
export function computeCampusProximityScore(locationA, locationB) {
  const zoneA = findCampusLocation(locationA?.zone);
  const zoneB = findCampusLocation(locationB?.zone);

  if (zoneA && zoneB) {
    if (zoneA.id === zoneB.id && zoneA.id !== 'other') {
      return 1.0;
    }
    if (zoneA.nearby.includes(zoneB.id) || zoneB.nearby.includes(zoneA.id)) {
      return 0.72;
    }
    // Fall back to coordinate distance
    const distKm = haversineDistanceKm(zoneA.lat, zoneA.lng, zoneB.lat, zoneB.lng);
    if (distKm <= 0.25) return 0.7;
    if (distKm <= 0.6) return 0.45;
    return 0.2;
  }

  const textA = `${locationA?.zone || ''} ${locationA?.details || ''}`.toLowerCase().trim();
  const textB = `${locationB?.zone || ''} ${locationB?.details || ''}`.toLowerCase().trim();
  if (!textA || !textB) return 0.25;
  if (textA === textB) return 0.95;

  const wordsA = new Set(textA.split(/\W+/).filter((w) => w.length > 2));
  const wordsB = new Set(textB.split(/\W+/).filter((w) => w.length > 2));
  let overlap = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) overlap += 1;
  }
  if (overlap > 0) {
    return Math.min(0.85, 0.45 + overlap * 0.2);
  }
  return 0.15;
}

function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
