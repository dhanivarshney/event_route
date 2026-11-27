/**
 * Verified Indian College & Hackathon Venue Coordinate Resolver
 * Maps real addresses, campus names, and tech hubs to exact coordinates,
 * with cached OpenStreetMap Nominatim lookup for unknown physical street addresses.
 */

export interface GeoCoords {
  lat: number;
  lng: number;
}

export const CITY_GEO_CENTERS: Record<string, GeoCoords> = {
  ghaziabad: { lat: 28.6692, lng: 77.4538 },
  delhi: { lat: 28.6139, lng: 77.209 },
  'new delhi': { lat: 28.6139, lng: 77.209 },
  noida: { lat: 28.5355, lng: 77.391 },
  'greater noida': { lat: 28.4744, lng: 77.504 },
  gurugram: { lat: 28.4595, lng: 77.0266 },
  gurgaon: { lat: 28.4595, lng: 77.0266 },
  faridabad: { lat: 28.4089, lng: 77.3178 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  'navi mumbai': { lat: 19.033, lng: 73.0297 },
  matunga: { lat: 19.0269, lng: 72.8553 },
  pune: { lat: 18.5204, lng: 73.8567 },
  'hadapsar pune': { lat: 18.5089, lng: 73.9259 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  lucknow: { lat: 26.8467, lng: 80.9462 },
  chandigarh: { lat: 30.7333, lng: 76.7794 },
  ajitgarh: { lat: 30.7046, lng: 76.7179 },
  bhopal: { lat: 23.2599, lng: 77.4126 },
  indore: { lat: 22.7196, lng: 75.8577 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  surat: { lat: 21.1702, lng: 72.8311 },
  nagpur: { lat: 21.1458, lng: 79.0882 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185 },
  patna: { lat: 25.5941, lng: 85.1376 },
  tiruchengode: { lat: 11.379, lng: 77.894 },
  bhilai: { lat: 21.1938, lng: 81.3509 },
};

// Verified real GPS coordinates for major Indian campuses & hackathon venues
const VERIFIED_CAMPUS_VENUES: Array<{ keywords: string[]; coords: GeoCoords }> = [
  // Delhi-NCR
  { keywords: ['iit delhi', 'indian institute of technology delhi', 'hauz khas'], coords: { lat: 28.545, lng: 77.1926 } },
  { keywords: ['delhi technological university', 'dtu', 'bawana', 'shahbad daulatpur'], coords: { lat: 28.7501, lng: 77.1177 } },
  { keywords: ['iiit delhi', 'indraprastha institute of information technology'], coords: { lat: 28.5459, lng: 77.2732 } },
  { keywords: ['igdtuw', 'indira gandhi delhi technical university'], coords: { lat: 28.6653, lng: 77.2324 } },
  { keywords: ['nsut', 'netaji subhas university of technology', 'dwarka'], coords: { lat: 28.6101, lng: 77.0379 } },
  { keywords: ['nit delhi', 'national institute of technology delhi'], coords: { lat: 28.8432, lng: 77.1054 } },
  { keywords: ['gl bajaj', 'ganeshi lal bajaj', 'glbitm'], coords: { lat: 28.4728, lng: 77.488 } },
  { keywords: ['niet', 'noida institute of engineering'], coords: { lat: 28.4682, lng: 77.5028 } },
  { keywords: ['galgotias'], coords: { lat: 28.4567, lng: 77.498 } },
  { keywords: ['sharda university'], coords: { lat: 28.473, lng: 77.482 } },
  { keywords: ['bennett university'], coords: { lat: 28.4506, lng: 77.5842 } },
  { keywords: ['jiit', 'jaypee institute of information technology'], coords: { lat: 28.6297, lng: 77.3721 } },
  { keywords: ['rkgit', 'raj kumar goel'], coords: { lat: 28.718, lng: 77.4475 } },
  { keywords: ['akgec', 'ajay kumar garg'], coords: { lat: 28.6756, lng: 77.5028 } },
  { keywords: ['kiet'], coords: { lat: 28.7532, lng: 77.4975 } },
  { keywords: ['abes'], coords: { lat: 28.6341, lng: 77.4457 } },
  { keywords: ['ipec', 'inderprastha engineering college'], coords: { lat: 28.6652, lng: 77.3468 } },
  { keywords: ['pioneer urban square', 'sector 62, gurugram', 'ghata, haryana'], coords: { lat: 28.4126, lng: 77.0972 } },
  { keywords: ['amity university', 'sector 125'], coords: { lat: 28.544, lng: 77.333 } },
  { keywords: ['mait', 'maharaja agrasen'], coords: { lat: 28.7197, lng: 77.0661 } },
  { keywords: ['bpit', 'bhagwan parshuram'], coords: { lat: 28.7367, lng: 77.1128 } },
  { keywords: ['msit', 'maharaja surajmal'], coords: { lat: 28.6207, lng: 77.0928 } },

  // Mumbai / Pune
  { keywords: ['iit bombay', 'powai'], coords: { lat: 19.1334, lng: 72.9133 } },
  { keywords: ['burhani college', 'mazgaon'], coords: { lat: 18.9693, lng: 72.8388 } },
  { keywords: ['institue of chemical technology', 'institute of chemical technology', 'ict', 'matunga'], coords: { lat: 19.0238, lng: 72.8576 } },
  { keywords: ['vasantdada patil', 'sion'], coords: { lat: 19.0497, lng: 72.8781 } },
  { keywords: ['fcrit', 'fr. c. rodrigues', 'vashi'], coords: { lat: 19.0757, lng: 72.9917 } },
  { keywords: ['ibs pune', 'hadapsar', 'dsk sunderban'], coords: { lat: 18.5015, lng: 73.9412 } },
  { keywords: ['coep', 'shivajinagar'], coords: { lat: 18.5293, lng: 73.8565 } },

  // South & East & Central India
  { keywords: ['iit madras', 'cystar'], coords: { lat: 12.9915, lng: 80.2337 } },
  { keywords: ['shiv nadar university, chennai', 'kalavakkam'], coords: { lat: 12.7517, lng: 80.1972 } },
  { keywords: ['quad ai', 'hsr layout'], coords: { lat: 12.9121, lng: 77.6446 } },
  { keywords: ['iisc', 'indian institute of science'], coords: { lat: 13.0219, lng: 77.5671 } },
  { keywords: ['ibs hyderabad', 'icfai'], coords: { lat: 17.4202, lng: 78.2185 } },
  { keywords: ['jadavpur university', 'salt lake'], coords: { lat: 22.5608, lng: 88.4143 } },
  { keywords: ['lnct', 'lakshmi narain college'], coords: { lat: 23.2512, lng: 77.525 } },
  { keywords: ['ksrct', 'rangasamy', 'tiruchengode'], coords: { lat: 11.3638, lng: 77.8282 } },
  { keywords: ['gigaspace', 'rajeev nagar', 'patna'], coords: { lat: 25.6272, lng: 85.0954 } },
];

const nominatimCache: Record<string, GeoCoords | null> = {};

function deterministicJitter(seed: number, range = 0.008): { dLat: number; dLng: number } {
  // Small spread (under ~900m) only when exact address is TBA so markers don't stack invisibly
  const angle = (seed * 137.5 * Math.PI) / 180;
  return {
    dLat: Math.sin(angle) * range,
    dLng: Math.cos(angle) * range,
  };
}

export function resolveVenueCoordinatesSync(
  city: string,
  address: string,
  orgName: string,
  seedIndex: number = 0,
  explicitLat?: number | null,
  explicitLng?: number | null
): { lat: number; lng: number; precision: 'exact' | 'campus' | 'city' } {
  if (
    typeof explicitLat === 'number' &&
    typeof explicitLng === 'number' &&
    !isNaN(explicitLat) &&
    !isNaN(explicitLng) &&
    Math.abs(explicitLat) > 1 &&
    Math.abs(explicitLng) > 1
  ) {
    return { lat: explicitLat, lng: explicitLng, precision: 'exact' };
  }

  const haystack = `${address} ${orgName} ${city}`.toLowerCase();
  for (const venue of VERIFIED_CAMPUS_VENUES) {
    if (venue.keywords.some((kw) => haystack.includes(kw))) {
      return { lat: venue.coords.lat, lng: venue.coords.lng, precision: 'campus' };
    }
  }

  const cleanCity = city.toLowerCase().trim();
  const cityCenter =
    CITY_GEO_CENTERS[cleanCity] ||
    Object.entries(CITY_GEO_CENTERS).find(([k]) => cleanCity.includes(k))?.[1] ||
    { lat: 28.6139, lng: 77.209 };

  const jitter = deterministicJitter(seedIndex + 1, 0.008);
  return {
    lat: Number((cityCenter.lat + jitter.dLat).toFixed(5)),
    lng: Number((cityCenter.lng + jitter.dLng).toFixed(5)),
    precision: 'city',
  };
}

export async function geocodeAddressIfNeeded(
  city: string,
  address: string,
  orgName: string,
  seedIndex: number = 0,
  explicitLat?: number | null,
  explicitLng?: number | null
): Promise<GeoCoords> {
  const syncRes = resolveVenueCoordinatesSync(
    city,
    address,
    orgName,
    seedIndex,
    explicitLat,
    explicitLng
  );
  if (syncRes.precision !== 'city') {
    return { lat: syncRes.lat, lng: syncRes.lng };
  }

  const cleanAddr = (address || '').trim();
  const isVague =
    !cleanAddr ||
    /^(tba|to be announced|na|n\/a|india|online|virtual)$/i.test(cleanAddr) ||
    cleanAddr.length < 6;

  if (isVague) {
    return { lat: syncRes.lat, lng: syncRes.lng };
  }

  const query = `${cleanAddr}, ${city}, India`.toLowerCase();
  if (query in nominatimCache) {
    const cached = nominatimCache[query];
    return cached || { lat: syncRes.lat, lng: syncRes.lng };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(`${cleanAddr}, ${city}, India`)}`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'EventRoute-CampusFinder/1.0' },
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data[0]?.lat && data[0]?.lon) {
        const coords = {
          lat: Number(parseFloat(data[0].lat).toFixed(5)),
          lng: Number(parseFloat(data[0].lon).toFixed(5)),
        };
        nominatimCache[query] = coords;
        return coords;
      }
    }
  } catch {
    // Graceful timeout fallback to city coordinates
  }

  nominatimCache[query] = null;
  return { lat: syncRes.lat, lng: syncRes.lng };
}
