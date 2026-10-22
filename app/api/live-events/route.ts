import { NextRequest, NextResponse } from 'next/server';
import { EventRecord } from '@/types';
import { SEED_EVENTS } from '@/data/seedEvents';

// City coordinates mapping for India's tech & student hubs
const CITY_GEO_CENTERS: Record<string, { lat: number; lng: number }> = {
  'ghaziabad':     { lat: 28.6692, lng: 77.4538 },
  'delhi':         { lat: 28.6139, lng: 77.2090 },
  'new delhi':     { lat: 28.6139, lng: 77.2090 },
  'noida':         { lat: 28.5355, lng: 77.3910 },
  'greater noida': { lat: 28.4744, lng: 77.5040 },
  'gurugram':      { lat: 28.4595, lng: 77.0266 },
  'bengaluru':     { lat: 12.9716, lng: 77.5946 },
  'bangalore':     { lat: 12.9716, lng: 77.5946 },
  'chennai':       { lat: 13.0827, lng: 80.2707 },
  'mumbai':        { lat: 19.0760, lng: 72.8777 },
  'pune':          { lat: 18.5204, lng: 73.8567 },
  'hyderabad':     { lat: 17.3850, lng: 78.4867 },
  'kolkata':       { lat: 22.5726, lng: 88.3639 },
  'jaipur':        { lat: 26.9124, lng: 75.7873 },
  'lucknow':       { lat: 26.8467, lng: 80.9462 },
  'chandigarh':    { lat: 30.7333, lng: 76.7794 },
  'bhopal':        { lat: 23.2599, lng: 77.4126 },
  'indore':        { lat: 22.7196, lng: 75.8577 },
  'ahmedabad':     { lat: 23.0225, lng: 72.5714 },
  'surat':         { lat: 21.1702, lng: 72.8311 },
  'nagpur':        { lat: 21.1458, lng: 79.0882 },
  'kochi':         { lat: 9.9312,  lng: 76.2673 },
  'coimbatore':    { lat: 11.0168, lng: 76.9558 },
  'visakhapatnam': { lat: 17.6868, lng: 83.2185 },
  'patna':         { lat: 25.5941, lng: 85.1376 },
};

// Regional clusters to ensure local student coverage
const REGIONAL_CLUSTERS: Record<string, string[]> = {
  'ghaziabad': ['ghaziabad', 'noida', 'greater noida', 'delhi', 'new delhi', 'gurugram', 'ncr'],
  'delhi': ['delhi', 'new delhi', 'ghaziabad', 'noida', 'greater noida', 'gurugram', 'ncr'],
  'noida': ['noida', 'greater noida', 'ghaziabad', 'delhi', 'new delhi', 'gurugram', 'ncr'],
  'greater noida': ['greater noida', 'noida', 'ghaziabad', 'delhi', 'new delhi', 'gurugram', 'ncr'],
  'gurugram': ['gurugram', 'delhi', 'new delhi', 'noida', 'ghaziabad', 'ncr'],
  'bengaluru': ['bengaluru', 'bangalore', 'mysore', 'mysuru'],
  'mumbai': ['mumbai', 'navi mumbai', 'thane', 'pune'],
  'pune': ['pune', 'mumbai', 'navi mumbai'],
  'chennai': ['chennai', 'kanchipuram', 'vellore'],
  'hyderabad': ['hyderabad', 'secunderabad']
};

// Rolling in-memory cache
const liveCache: Record<string, { timestamp: number; events: EventRecord[] }> = {};
const CACHE_TTL = 20 * 60 * 1000;

// High-fidelity background images
const TECH_COVERS = [
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
];

function mapUnstopToEventRecord(item: any, fallbackCity: string, index: number): EventRecord {
  const id = `unstop-${item.id}`;
  const orgName = item.organisation?.name || item.org_name || 'Tech Council';
  const collegeName = orgName;
  const rawCity = item.address_with_country_logo?.city || item.city || fallbackCity;
  const cityName = rawCity ? rawCity.charAt(0).toUpperCase() + rawCity.slice(1).toLowerCase() : 'India';
  const isOnline = item.region === 'online' || item.type === 'online';

  const geoCenter = CITY_GEO_CENTERS[cityName.toLowerCase()] ||
                    CITY_GEO_CENTERS[fallbackCity.toLowerCase()] ||
                    { lat: 28.6139, lng: 77.2090 };

  // Direct, working registration URL
  const regUrl = item.public_url
    ? (item.public_url.startsWith('http') ? item.public_url : `https://unstop.com/${item.public_url}`)
    : (item.short_url || 'https://unstop.com/hackathons');

  // Prize calculation
  let prizeText = 'Certificates & Swags';
  if (Array.isArray(item.prizes) && item.prizes.length > 0) {
    const totalCash = item.prizes.reduce((sum: number, p: any) => sum + (Number(p.cash) || 0), 0);
    if (totalCash > 0) {
      prizeText = `₹${totalCash.toLocaleString('en-IN')} Cash Prizes`;
    } else if (item.prizes[0]?.others) {
      prizeText = item.prizes[0].others;
    }
  }

  // Skills
  const skillsList = Array.isArray(item.required_skills) && item.required_skills.length > 0
    ? item.required_skills.map((s: any) => s.skill_name || s.skill).filter(Boolean)
    : ['Coding', 'Problem Solving', 'Full Stack', 'AI/ML', 'Cloud'];

  // Dates
  const startAt = item.regnRequirements?.start_regn_dt || item.created_at || new Date().toISOString();
  const endAt = item.end_date || new Date(Date.now() + 10 * 86400000).toISOString();
  const regDeadline = item.regnRequirements?.end_regn_dt || endAt;

  // Banner
  const banner = item.banner_mobile?.image_url ||
                 item.banner_desktop?.image_url ||
                 item.logoUrl2 ||
                 TECH_COVERS[index % TECH_COVERS.length];

  const minTeam = item.regnRequirements?.min_team_size || 1;
  const maxTeam = item.regnRequirements?.max_team_size || 4;
  const teamSize = minTeam === maxTeam ? `${minTeam} Member` : `${minTeam} - ${maxTeam} Members`;

  const venue = isOnline ? 'Online / Virtual' : (item.address_with_country_logo?.address || `${orgName} Campus`);
  const address = isOnline ? 'Virtual Hackathon' : `${venue}, ${cityName}`;

  return {
    id,
    slug: item.title ? item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') : `event-${item.id}`,
    title: item.title || 'Collegiate Hackathon 2026',
    tagline: `Organized by ${orgName} • Live on Unstop`,
    description: `${item.title} is an active collegiate hackathon hosted by ${orgName}. Open for student builders, coders, and innovators. Official registration and problem statements: ${regUrl}`,
    category: 'Hackathon',
    organizerName: orgName,
    collegeName,
    venueName: venue,
    address,
    city: cityName,
    latitude: geoCenter.lat + (Math.sin(index) * 0.02),
    longitude: geoCenter.lng + (Math.cos(index) * 0.02),
    startAt,
    endAt,
    registrationDeadline: regDeadline,
    registrationUrl: regUrl,
    sourceUrl: regUrl,
    lastVerifiedAt: new Date().toISOString(),
    verificationStatus: 'verified',
    eventMode: isOnline ? 'online' : 'offline',
    eligibility: 'Open to All Students (Undergraduate, Postgraduate & High School)',
    skills: skillsList.slice(0, 6),
    fee: 0,
    currency: 'INR',
    prizePool: prizeText,
    imageUrl: banner,
    isDemo: false,
    teamSize,
    featured: (item.registerCount || 0) > 150 || index === 0,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const idQuery = searchParams.get('id');
  const rawCityQuery = (searchParams.get('city') || '').toLowerCase().trim();
  const cityQuery = rawCityQuery || 'ghaziabad';

  // 1. Single Event by ID lookup
  if (idQuery) {
    const seedMatch = SEED_EVENTS.find((e) => e.id === idQuery);
    if (seedMatch) {
      return NextResponse.json({ success: true, event: seedMatch });
    }

    for (const cache of Object.values(liveCache)) {
      const match = cache.events.find((e) => e.id === idQuery);
      if (match) {
        return NextResponse.json({ success: true, event: match });
      }
    }

    if (idQuery.startsWith('unstop-')) {
      const oppId = idQuery.replace('unstop-', '');
      try {
        const directRes = await fetch(`https://unstop.com/api/public/opportunity/${oppId}`, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          next: { revalidate: 300 }
        });
        if (directRes.ok) {
          const directData = await directRes.json();
          const item = directData.data || directData;
          if (item && item.id) {
            const mapped = mapUnstopToEventRecord(item, 'India', 0);
            return NextResponse.json({ success: true, event: mapped });
          }
        }
      } catch {
        // Fall through
      }
    }

    return NextResponse.json({ success: false, message: 'Event not found' }, { status: 404 });
  }

  // 2. Cache check for city
  const cacheKey = cityQuery;
  if (liveCache[cacheKey] && Date.now() - liveCache[cacheKey].timestamp < CACHE_TTL) {
    return NextResponse.json({
      success: true,
      source: 'live_cache',
      city: cityQuery,
      total: liveCache[cacheKey].events.length,
      events: liveCache[cacheKey].events,
    });
  }

  // 3. Fetch live events for the student's city cluster
  let liveFetched: EventRecord[] = [];
  try {
    const searchCities = REGIONAL_CLUSTERS[cityQuery] || [cityQuery];
    const fetchPromises: Promise<any>[] = [];

    // Query 1: Student's main city
    fetchPromises.push(
      fetch(
        `https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&oppstatus=open&searchTerm=${encodeURIComponent(cityQuery)}&per_page=15`,
        {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          next: { revalidate: 600 }
        }
      ).then((r) => r.ok ? r.json() : null).catch(() => null)
    );

    // Query 2: Regional second hub (e.g. Noida if Ghaziabad, or Delhi)
    if (searchCities.length > 1) {
      const secondHub = searchCities[1];
      fetchPromises.push(
        fetch(
          `https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&oppstatus=open&searchTerm=${encodeURIComponent(secondHub)}&per_page=15`,
          {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            next: { revalidate: 600 }
          }
        ).then((r) => r.ok ? r.json() : null).catch(() => null)
      );
    }

    const responses = await Promise.all(fetchPromises);
    const seenIds = new Set<string>();

    responses.forEach((resp) => {
      if (!resp) return;
      const list = resp.data?.data || resp.data || [];
      if (Array.isArray(list)) {
        list.forEach((item: any) => {
          if (!item || !item.id || seenIds.has(String(item.id))) return;
          seenIds.add(String(item.id));
          liveFetched.push(mapUnstopToEventRecord(item, cityQuery, liveFetched.length));
        });
      }
    });
  } catch (err) {
    console.warn('[live-events] Fetch error:', err);
  }

  // 4. Combine with SEED_EVENTS
  const allEvents = [...liveFetched, ...SEED_EVENTS];

  // 5. Separate into LOCAL (90%) and NATIONAL (10%)
  const clusterKeywords = REGIONAL_CLUSTERS[cityQuery] || [cityQuery];

  // National Flagship Events (SIH, IIT Bombay Techfest, IIT Delhi Tryst, etc.)
  const nationalEvents = SEED_EVENTS.filter((ev) => ev.id.startsWith('real-nat-'));

  // Local/Regional Events
  const localEvents = allEvents.filter((ev) => {
    if (ev.id.startsWith('real-nat-')) return false;
    const c = ev.city.toLowerCase();
    const a = ev.address.toLowerCase();
    const col = ev.collegeName.toLowerCase();
    return clusterKeywords.some((k) => c.includes(k) || a.includes(k) || col.includes(k));
  });

  // Other remaining events (if local is small)
  const remainingEvents = allEvents.filter(
    (ev) => !nationalEvents.some((n) => n.id === ev.id) && !localEvents.some((l) => l.id === ev.id)
  );

  // 6. BUILD THE 90% / 10% RESULT SET:
  // If we assemble ~15-20 events total:
  // 90% from Local Regional list
  // 10% (1-2 events) from National Premier list
  let finalLocalList = [...localEvents];
  if (finalLocalList.length < 9) {
    // Fill up with nearby items if needed
    finalLocalList = [...finalLocalList, ...remainingEvents.slice(0, 9 - finalLocalList.length)];
  }

  // Calculate proportional 90% local and 10% national
  const localCount = finalLocalList.length;
  // National count: at least 1, max 2-3 to maintain ~90/10 ratio
  const nationalCount = Math.max(1, Math.min(3, Math.round(localCount * 0.12)));
  const chosenNational = nationalEvents.slice(0, nationalCount);

  // Final ordered list: Local events first (90%), then Top National (10%)
  const orderedResult = [...finalLocalList, ...chosenNational];

  // Cache final result
  liveCache[cacheKey] = {
    timestamp: Date.now(),
    events: orderedResult,
  };

  return NextResponse.json({
    success: true,
    source: 'regional_live_stream',
    city: cityQuery,
    ratio: {
      localPercentage: Math.round((finalLocalList.length / orderedResult.length) * 100),
      localCount: finalLocalList.length,
      nationalCount: chosenNational.length,
    },
    total: orderedResult.length,
    events: orderedResult,
  });
}
