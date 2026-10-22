import { RouteEstimate } from '../types';

/**
 * Calculates Haversine straight-line distance in kilometers between two geo-coordinates.
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Fallback estimation using road winding factor (1.35x haversine) and realistic urban NCR speed (28 km/h).
 */
export function estimateHaversineRoadRoute(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): RouteEstimate {
  const straightKm = calculateHaversineDistanceKm(lat1, lon1, lat2, lon2);
  // Urban road factor in Delhi-NCR is typically 1.3 to 1.4x of Euclidean distance
  const estimatedRoadKm = Math.round(straightKm * 1.35 * 10) / 10;
  // Average traffic speed ~28 km/h in NCR corridors
  const estimatedMins = Math.round((estimatedRoadKm / 28) * 60);

  return {
    distanceKm: estimatedRoadKm,
    durationMinutes: Math.max(15, estimatedMins),
    geometryCoords: [
      [lat1, lon1],
      [lat2, lon2]
    ],
    provider: 'haversine_fallback',
    summary: 'Estimated via spatial coordinates and typical NCR traffic speed',
    isFallback: true
  };
}

/**
 * Fetches realistic road driving route from OpenStreetMap OSRM public routing API.
 * Gracefully falls back to spatial estimation on network timeout or failure.
 */
export async function getRouteEstimate(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): Promise<RouteEstimate> {
  // If coordinates are nearly identical (< 200m)
  const dist = calculateHaversineDistanceKm(lat1, lon1, lat2, lon2);
  if (dist < 0.2) {
    return {
      distanceKm: 0.2,
      durationMinutes: 5,
      geometryCoords: [
        [lat1, lon1],
        [lat2, lon2]
      ],
      provider: 'manual',
      summary: 'Venues in immediate proximity (< 200m walking distance)',
      isFallback: false
    };
  }

  const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${lon1},${lat1};${lon2},${lat2}?overview=full&geometries=geojson`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500); // 4.5s safe timeout

    const response = await fetch(osrmUrl, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json'
      }
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`OSRM status ${response.status}`);
    }

    const data = await response.json();

    if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
      const primaryRoute = data.routes[0];
      const distanceKm = Math.round((primaryRoute.distance / 1000) * 10) / 10;
      // Convert seconds to minutes, add slight urban buffer
      const durationMinutes = Math.round(primaryRoute.duration / 60);

      // GeoJSON coordinates are [lon, lat], Leaflet polyline expects [lat, lon]
      const geometryCoords: [number, number][] = primaryRoute.geometry.coordinates.map(
        (pt: [number, number]) => [pt[1], pt[0]]
      );

      return {
        distanceKm,
        durationMinutes: Math.max(10, durationMinutes),
        geometryCoords,
        provider: 'osrm',
        summary: `Road route via OSRM (${distanceKm} km, ~${durationMinutes} mins)`,
        isFallback: false
      };
    } else {
      throw new Error('OSRM returned no routes');
    }
  } catch (err) {
    console.warn('OSRM routing fetch failed or timed out, using spatial transit fallback:', err);
    return estimateHaversineRoadRoute(lat1, lon1, lat2, lon2);
  }
}

/**
 * Generates an external Google Maps directions link for turn-by-turn live navigation
 */
export function getGoogleMapsNavigationUrl(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  destName?: string
): string {
  const destParam = destName ? encodeURIComponent(destName) : `${destLat},${destLng}`;
  return `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${destParam}&travelmode=driving`;
}
