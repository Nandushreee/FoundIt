export const ITEM_CATEGORIES = [
  'Electronics',
  'ID Cards',
  'Wallets and Money Holders',
  'Books and Stationery',
  'Clothing',
  'Accessories',
  'Keys',
  'Bottles and Containers',
  'Other',
];

export const CAMPUS_LOCATIONS = [
  { id: 'central-library', label: 'Central Library', lat: 12.9718, lng: 77.5946 },
  { id: 'engineering-block', label: 'Engineering Block', lat: 12.9731, lng: 77.5961 },
  { id: 'science-hall', label: 'Science Hall', lat: 12.9726, lng: 77.5955 },
  { id: 'student-union', label: 'Student Union', lat: 12.9714, lng: 77.5938 },
  { id: 'cafeteria', label: 'Campus Cafeteria', lat: 12.9721, lng: 77.5931 },
  { id: 'sports-complex', label: 'Sports Complex', lat: 12.9702, lng: 77.5924 },
  { id: 'hostel-area', label: 'Hostel & Residence Area', lat: 12.9708, lng: 77.5919 },
  { id: 'auditorium', label: 'Main Auditorium', lat: 12.9716, lng: 77.5952 },
  { id: 'admin-building', label: 'Administration Building', lat: 12.9722, lng: 77.5948 },
  { id: 'main-gate', label: 'Main Campus Gate', lat: 12.9698, lng: 77.5944 },
  { id: 'parking-lot', label: 'Campus Parking Lot', lat: 12.9735, lng: 77.5968 },
  { id: 'other', label: 'Other Campus Area', lat: 12.9715, lng: 77.5945 },
];

export function formatDateTime(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function formatDateOnly(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString(undefined, { dateStyle: 'medium' });
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  const base = import.meta.env.VITE_API_BASE_URL || '/api';
  if (base.startsWith('http') && imageUrl.startsWith('/api/')) {
    return `${base.replace(/\/api$/, '')}${imageUrl}`;
  }
  return imageUrl;
}
