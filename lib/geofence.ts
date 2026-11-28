/**
 * Menghitung jarak antara dua pasang koordinat bumi menggunakan rumus Haversine.
 * Hasil dikembalikan dalam satuan meter.
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Radius bumi dalam meter
  const toRad = (value: number) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = R * c;
  return Math.round(distance * 10) / 10; // Pembulatan 1 desimal (misal: 14.2 meter)
}

export interface GeofenceCheckResult {
  isInside: boolean;
  distance: number;
  allowedRadius: number;
  message: string;
}

/**
 * Memvalidasi apakah posisi pengguna berada dalam radius kantor yang ditentukan.
 */
export function verifyGeofence(
  userLat: number,
  userLng: number,
  officeLat: number,
  officeLng: number,
  radiusMeters: number
): GeofenceCheckResult {
  const distance = calculateDistance(userLat, userLng, officeLat, officeLng);
  const isInside = distance <= radiusMeters;

  return {
    isInside,
    distance,
    allowedRadius: radiusMeters,
    message: isInside
      ? `Anda berada di dalam radius kantor (${distance}m dari titik pusat).`
      : `Anda berada di luar area kantor. Jarak Anda saat ini ${distance}m (Batas maksimal ${radiusMeters}m).`,
  };
}
