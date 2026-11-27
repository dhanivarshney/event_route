import { NextRequest, NextResponse } from 'next/server';
import { EventRecord } from '@/types';
import { SEED_EVENTS } from '@/data/seedEvents';
import { filterActiveEvents, isEventActive } from '@/lib/dateUtils';
import { geocodeAddressIfNeeded, resolveVenueCoordinatesSync } from '@/lib/venueGeocoder';

// Regional clusters so student locations match nearby tech hubs accurately
const REGIONAL_CLUSTERS: Record<string, string[]> = {
  ghaziabad: ['ghaziabad', 'noida', 'greater noida', 'delhi', 'new delhi', 'gurugram', 'gurgaon', 'faridabad', 'ncr'],
  delhi: ['delhi', 'new delhi', 'ghaziabad', 'noida', 'greater noida', 'gurugram', 'gurgaon', 'faridabad', 'ncr'],
  'new delhi': ['new delhi', 'delhi', 'ghaziabad', 'noida', 'greater noida', 'gurugram', 'gurgaon', 'faridabad', 'ncr'],
  noida: ['noida', 'greater noida', 'ghaziabad', 'delhi', 'new delhi', 'gurugram', 'gurgaon', 'faridabad', 'ncr'],
  'greater noida': ['greater noida', 'noida', 'ghaziabad', 'delhi', 'new delhi', 'gurugram', 'gurgaon', 'faridabad', 'ncr'],
  gurugram: ['gurugram', 'gurgaon', 'delhi', 'new delhi', 'noida', 'greater noida', 'ghaziabad', 'faridabad', 'ncr'],
  gurgaon: ['gurgaon', 'gurugram', 'delhi', 'new delhi', 'noida', 'greater noida', 'ghaziabad', 'faridabad', 'ncr'],
  bengaluru: ['bengaluru', 'bangalore', 'mysore', 'mysuru', 'tumkur'],
  bangalore: ['bangalore', 'bengaluru', 'mysore', 'mysuru'],
  mumbai: ['mumbai', 'navi mumbai', 'thane', 'matunga', 'sion', 'vashi', 'pune'],
  'navi mumbai': ['navi mumbai', 'mumbai', 'thane', 'vashi'],
  pune: ['pune', 'hadapsar pune', 'hadapsar', 'mumbai', 'navi mumbai'],
  chennai: ['chennai', 'kanchipuram', 'vellore', 'kalavakkam', 'tiruchengode'],
  hyderabad: ['hyderabad', 'secunderabad'],
  kolkata: ['kolkata', 'salt lake', 'howrah'],
  chandigarh: ['chandigarh', 'ajitgarh', 'mohali', 'panchkula', 'punjab'],
  bhopal: ['bhopal', 'indore'],
  indore: ['indore', 'bhopal'],
  patna: ['patna', 'bihar'],
  jaipur: ['jaipur', 'rajasthan'],
  lucknow: ['lucknow', 'kanpur', 'uttar pradesh'],
};

const TECH_COVERS = [
  'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
];

// Global live pool cache (15 min TTL) + per-event competition detail cache (30 min TTL)
interface LivePoolCache {
  timestamp: number;
  events: EventRecord[];
}
let globalPoolCache: LivePoolCache | null = null;
const GLOBAL_POOL_TTL = 15 * 60 * 1000;

interface DetailEnrichment {
  timestamp: number;
  startAt?: string;
  endAt?: string;
  address?: string;
  city?: string;
  lat?: number | null;
  lng?: number | null;
  fee?: number;
  description?: string;
  prizeText?: string;
}
const detailCache: Record<string, DetailEnrichment> = {};
const DETAIL_TTL = 30 * 60 * 1000;

function stripHtmlCleanly(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;|&ndash;/gi, '—')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function deriveParticipationInfo(minTeamRaw: unknown, maxTeamRaw: unknown): {
  minTeamSize: number;
  maxTeamSize: number;
  participationType: 'individual' | 'team' | 'both';
  teamSizeLabel: string;
} {
  const min = Math.max(1, Number(minTeamRaw) || 1);
  const max = Math.max(min, Number(maxTeamRaw) || min);

  if (min === 1 && max === 1) {
    return {
      minTeamSize: 1,
      maxTeamSize: 1,
      participationType: 'individual',
      teamSizeLabel: '1 Member (Individual Only)',
    };
  }
  if (min === 1 && max > 1) {
    return {
      minTeamSize: 1,
      maxTeamSize: max,
      participationType: 'both',
      teamSizeLabel: `1 - ${max} Members (Solo or Team)`,
    };
  }
  if (min === max) {
    return {
      minTeamSize: min,
      maxTeamSize: max,
      participationType: 'team',
      teamSizeLabel: `${min} Members (Team)`,
    };
  }
  return {
    minTeamSize: min,
    maxTeamSize: max,
    participationType: 'team',
    teamSizeLabel: `${min} - ${max} Members (Team)`,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractEligibility(item: any): string {
  const filterNames = Array.isArray(item.filters)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ? item.filters.filter((f: any) => f.type === 'eligible' && f.name).map((f: any) => f.name)
    : [];
  if (filterNames.length > 0) {
    return `Open to: ${filterNames.slice(0, 5).join(', ')}`;
  }
  return 'Open to College & University Students';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractFee(item: any): number {
  if (Array.isArray(item.payment_services) && item.payment_services.length > 0) {
    const amt = Number(item.payment_services[0]?.amount);
    if (!isNaN(amt) && amt > 0) return amt;
  }
  if (item.isPaid || item.paid) {
    return 100;
  }
  return 0;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractPrizeText(item: any): string {
  if (Array.isArray(item.prizes) && item.prizes.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const totalCash = item.prizes.reduce((sum: number, p: any) => sum + (Number(p.cash) || 0), 0);
    if (totalCash > 0) {
      return `₹${totalCash.toLocaleString('en-IN')} Cash Prizes`;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const other = item.prizes.find((p: any) => p.others)?.others;
    if (other) return other;
  }
  return 'Certificates & Prizes on Unstop';
}

function pickUpcomingStartDate(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  competition: any,
  fallbackEndDate: string,
  regDeadline: string,
  nowMs: number
): string {
  if (Array.isArray(competition?.rounds)) {
    const roundDetails: Array<{ entityType: string; startDate: string }> = [];
    for (const rd of competition.rounds) {
      if (Array.isArray(rd.details)) {
        for (const dt of rd.details) {
          if (dt?.start_date) {
            roundDetails.push({
              entityType: String(rd.entity_type || ''),
              startDate: dt.start_date,
            });
          }
        }
      }
    }

    const futureOffline = roundDetails.find(
      (r) => r.entityType.includes('Offline') && new Date(r.startDate).getTime() > nowMs
    );
    if (futureOffline) return futureOffline.startDate;

    const futureAny = roundDetails
      .filter((r) => new Date(r.startDate).getTime() > nowMs)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())[0];
    if (futureAny) return futureAny.startDate;
  }

  if (competition?.start_date && new Date(competition.start_date).getTime() > nowMs) {
    return competition.start_date;
  }

  if (regDeadline && new Date(regDeadline).getTime() > nowMs) {
    return regDeadline;
  }
  return fallbackEndDate;
}

function mapUnstopToEventRecord(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  item: any,
  index: number,
  nowMs: number,
  enrichment?: DetailEnrichment
): EventRecord | null {
  if (!item || !item.id || !item.title) return null;

  if (item.status && item.status !== 'LIVE') return null;
  const regStatus = item.regnRequirements?.reg_status;
  if (regStatus && regStatus !== 'STARTED') return null;

  const endAt = enrichment?.endAt || item.end_date;
  const regDeadline = item.regnRequirements?.end_regn_dt || endAt;
  if (!endAt || !regDeadline) return null;

  const endMs = new Date(endAt).getTime();
  const regMs = new Date(regDeadline).getTime();
  if (isNaN(endMs) || isNaN(regMs) || endMs <= nowMs || regMs <= nowMs) {
    return null;
  }

  const id = `unstop-${item.id}`;
  const orgName = item.organisation?.name || item.org_name || 'Organizing Team';

  const rawMode = String(item.region || item.type || 'online').toLowerCase();
  const eventMode: 'offline' | 'online' | 'hybrid' =
    rawMode === 'offline' ? 'offline' : rawMode === 'hybrid' ? 'hybrid' : 'online';

  const rawCity =
    enrichment?.city ||
    item.address_with_country_logo?.city ||
    item.city ||
    (eventMode === 'online' ? 'Online' : 'India');
  const cityName =
    rawCity && rawCity.trim()
      ? rawCity
          .trim()
          .split(/\s+/)
          .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ')
      : eventMode === 'online'
      ? 'Online'
      : 'India';

  const rawAddr = (
    enrichment?.address ||
    item.address_with_country_logo?.address ||
    ''
  ).trim();
  const isVagueAddr =
    !rawAddr || /^(tba|to be announced|na|n\/a)$/i.test(rawAddr);

  const venueName =
    eventMode === 'online'
      ? rawAddr && !isVagueAddr
        ? `Online (${rawAddr})`
        : 'Online / Virtual'
      : isVagueAddr
      ? `${cityName} Venue (TBA on Unstop)`
      : rawAddr;

  const address =
    eventMode === 'online'
      ? rawAddr && !isVagueAddr
        ? `${rawAddr}, ${cityName}`
        : 'Virtual / Online Hackathon'
      : isVagueAddr
      ? `${cityName}, India`
      : rawAddr.toLowerCase().includes(cityName.toLowerCase())
      ? rawAddr
      : `${rawAddr}, ${cityName}`;

  const regUrl = item.seo_url
    ? item.seo_url
    : item.public_url
    ? item.public_url.startsWith('http')
      ? item.public_url
      : `https://unstop.com/${item.public_url.replace(/^\//, '')}`
    : `https://unstop.com/hackathons`;

  const skillsList =
    Array.isArray(item.required_skills) && item.required_skills.length > 0
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? item.required_skills.map((s: any) => s.skill_name || s.skill).filter(Boolean).slice(0, 6)
      : ['Coding', 'Problem Solving', 'Software Development'];

  const startAt =
    enrichment?.startAt ||
    (item.start_date && new Date(item.start_date).getTime() > nowMs
      ? item.start_date
      : regDeadline);

  const cleanedDesc =
    enrichment?.description ||
    stripHtmlCleanly(item.details || '') ||
    `${item.title} organized by ${orgName}. Official live hackathon on Unstop: ${regUrl}`;

  const shortDesc = cleanedDesc.length > 600 ? cleanedDesc.slice(0, 597) + '...' : cleanedDesc;

  const { minTeamSize, maxTeamSize, participationType, teamSizeLabel } = deriveParticipationInfo(
    item.regnRequirements?.min_team_size,
    item.regnRequirements?.max_team_size
  );

  const coords = resolveVenueCoordinatesSync(
    cityName,
    rawAddr,
    orgName,
    index,
    enrichment?.lat ?? item.address_with_country_logo?.lat,
    enrichment?.lng ?? item.address_with_country_logo?.lng
  );

  const banner =
    item.banner_mobile?.image_url ||
    item.banner_desktop?.image_url ||
    item.logoUrl2 ||
    item.thumb ||
    TECH_COVERS[index % TECH_COVERS.length];

  return {
    id,
    slug: item.title
      ? item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      : `event-${item.id}`,
    title: item.title.trim(),
    tagline: `Organized by ${orgName} • ${teamSizeLabel} • Live on Unstop`,
    description: shortDesc,
    category: 'Hackathon',
    organizerName: orgName,
    collegeName: orgName,
    venueName,
    address,
    city: cityName,
    latitude: coords.lat,
    longitude: coords.lng,
    startAt,
    endAt,
    registrationDeadline: regDeadline,
    registrationUrl: regUrl,
    sourceUrl: regUrl,
    lastVerifiedAt: new Date(nowMs).toISOString(),
    verificationStatus: 'verified',
    eventMode,
    eligibility: extractEligibility(item),
    skills: skillsList,
    fee: enrichment?.fee ?? extractFee(item),
    currency: 'INR',
    prizePool: enrichment?.prizeText || extractPrizeText(item),
    imageUrl: banner,
    isDemo: false,
    teamSize: teamSizeLabel,
    minTeamSize,
    maxTeamSize,
    participationType,
    featured: (item.registerCount || 0) > 150,
  };
}

async function fetchCompetitionEnrichment(oppId: string, nowMs: number): Promise<DetailEnrichment | null> {
  const cached = detailCache[oppId];
  if (cached && nowMs - cached.timestamp < DETAIL_TTL) {
    return cached;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://unstop.com/api/public/competition/${oppId}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const json = await res.json();
    const comp = json?.data?.competition;
    if (!comp) return null;

    const endAt = comp.end_date;
    const regDeadline = comp.regnRequirements?.end_regn_dt || endAt;
    const startAt = pickUpcomingStartDate(comp, endAt, regDeadline, nowMs);
    const addrObj = comp.address_with_country_logo || {};
    const rawCity = addrObj.city || '';
    const rawAddr = addrObj.address || '';
    const orgName = comp.organisation?.name || '';

    const coords = await geocodeAddressIfNeeded(
      rawCity,
      rawAddr,
      orgName,
      Number(oppId) % 30,
      addrObj.lat ? Number(addrObj.lat) : null,
      addrObj.lng ? Number(addrObj.lng) : null
    );

    const enriched: DetailEnrichment = {
      timestamp: nowMs,
      startAt,
      endAt,
      address: rawAddr,
      city: rawCity,
      lat: coords.lat,
      lng: coords.lng,
      fee: extractFee(comp),
      description: stripHtmlCleanly(comp.details || ''),
      prizeText: extractPrizeText(comp),
    };

    detailCache[oppId] = enriched;
    return enriched;
  } catch {
    return null;
  }
}

async function getGlobalLiveUnstopPool(): Promise<EventRecord[]> {
  const nowMs = Date.now();
  if (globalPoolCache && nowMs - globalPoolCache.timestamp < GLOBAL_POOL_TTL) {
    return filterActiveEvents(globalPoolCache.events, nowMs);
  }

  const pages = [1, 2, 3, 4, 5, 6, 7];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawItems: any[] = [];
  const seenIds = new Set<string>();

  try {
    const responses = await Promise.all(
      pages.map(async (page) => {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 6500);
          const res = await fetch(
            `https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&oppstatus=open&per_page=30&page=${page}`,
            {
              signal: controller.signal,
              cache: 'no-store',
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                Accept: 'application/json',
              },
            }
          );
          clearTimeout(timer);
          if (!res.ok) return null;
          return await res.json();
        } catch {
          return null;
        }
      })
    );

    for (const resp of responses) {
      const list = resp?.data?.data || resp?.data || [];
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (!item?.id) continue;
        const sid = String(item.id);
        if (seenIds.has(sid)) continue;
        seenIds.add(sid);
        rawItems.push(item);
      }
    }
  } catch (err) {
    console.warn('[live-events] Unstop global pool fetch failed:', err);
  }

  const offlineHybridItems = rawItems.filter(
    (it) => it.region === 'offline' || it.region === 'hybrid'
  );
  const toEnrich = offlineHybridItems.slice(0, 30);
  await Promise.all(
    toEnrich.map((it) => fetchCompetitionEnrichment(String(it.id), nowMs))
  );

  const mappedEvents: EventRecord[] = [];
  rawItems.forEach((item, idx) => {
    const cachedEnrich = detailCache[String(item.id)];
    const mapped = mapUnstopToEventRecord(item, idx, nowMs, cachedEnrich);
    if (mapped && isEventActive(mapped, nowMs)) {
      mappedEvents.push(mapped);
    }
  });

  if (mappedEvents.length > 0) {
    globalPoolCache = {
      timestamp: nowMs,
      events: mappedEvents,
    };
    return mappedEvents;
  }

  return filterActiveEvents(SEED_EVENTS, nowMs);
}

export async function GET(req: NextRequest) {
  const nowMs = Date.now();
  const { searchParams } = new URL(req.url);
  const idQuery = searchParams.get('id');
  const rawCityQuery = (searchParams.get('city') || '').toLowerCase().trim();
  const cityQuery = rawCityQuery || 'ghaziabad';
  const scope = searchParams.get('scope') || 'regional';

  // 1. Single Event Lookup by ID
  if (idQuery) {
    if (idQuery.startsWith('unstop-')) {
      const oppId = idQuery.replace('unstop-', '');
      const pool = await getGlobalLiveUnstopPool();
      const poolMatch = pool.find((e) => e.id === idQuery);
      const enrichment = await fetchCompetitionEnrichment(oppId, nowMs);

      if (poolMatch) {
        const merged: EventRecord = enrichment
          ? {
              ...poolMatch,
              startAt: enrichment.startAt || poolMatch.startAt,
              endAt: enrichment.endAt || poolMatch.endAt,
              latitude: enrichment.lat ?? poolMatch.latitude,
              longitude: enrichment.lng ?? poolMatch.longitude,
              fee: enrichment.fee ?? poolMatch.fee,
              description: enrichment.description || poolMatch.description,
              prizePool: enrichment.prizeText || poolMatch.prizePool,
            }
          : poolMatch;

        if (isEventActive(merged, nowMs)) {
          return NextResponse.json({ success: true, event: merged });
        }
      }

      try {
        const res = await fetch(`https://unstop.com/api/public/competition/${oppId}`, {
          cache: 'no-store',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            Accept: 'application/json',
          },
        });
        if (res.ok) {
          const json = await res.json();
          const comp = json?.data?.competition;
          if (comp?.id) {
            const mapped = mapUnstopToEventRecord(comp, 0, nowMs, enrichment || undefined);
            if (mapped && isEventActive(mapped, nowMs)) {
              return NextResponse.json({ success: true, event: mapped });
            }
          }
        }
      } catch {
        // Fall through to 404
      }
    }

    const activeSeedMatch = filterActiveEvents(SEED_EVENTS, nowMs).find((e) => e.id === idQuery);
    if (activeSeedMatch) {
      return NextResponse.json({ success: true, event: activeSeedMatch });
    }

    return NextResponse.json(
      { success: false, message: 'Hackathon not found or has already ended' },
      { status: 404 }
    );
  }

  // 2. Fetch live verified pool (strictly non-expired)
  const livePool = await getGlobalLiveUnstopPool();

  // 3. Scope=all returns all live active hackathons across India
  if (scope === 'all') {
    const sortedAll = [...livePool].sort(
      (a, b) => new Date(a.registrationDeadline).getTime() - new Date(b.registrationDeadline).getTime()
    );
    return NextResponse.json({
      success: true,
      source: 'unstop_live_all',
      city: cityQuery,
      total: sortedAll.length,
      events: sortedAll,
    });
  }

  // 4. Regional 90% Local / 10% National prioritization for student's city
  const clusterKeywords = REGIONAL_CLUSTERS[cityQuery] || [cityQuery];

  const matchesRegion = (ev: EventRecord) => {
    const c = ev.city.toLowerCase();
    const a = ev.address.toLowerCase();
    const col = ev.collegeName.toLowerCase();
    const v = ev.venueName.toLowerCase();
    return clusterKeywords.some(
      (k) => c.includes(k) || a.includes(k) || col.includes(k) || v.includes(k)
    );
  };

  const localEvents = livePool.filter(matchesRegion);
  const nonLocalEvents = livePool.filter((ev) => !matchesRegion(ev));

  localEvents.sort((a, b) => {
    const aPhys = a.eventMode !== 'online' ? 0 : 1;
    const bPhys = b.eventMode !== 'online' ? 0 : 1;
    if (aPhys !== bPhys) return aPhys - bPhys;
    return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
  });

  const nationalCandidates = [...nonLocalEvents].sort((a, b) => {
    const aFeat = a.featured ? 0 : 1;
    const bFeat = b.featured ? 0 : 1;
    if (aFeat !== bFeat) return aFeat - bFeat;
    return new Date(a.registrationDeadline).getTime() - new Date(b.registrationDeadline).getTime();
  });

  let finalLocalList = [...localEvents];
  if (finalLocalList.length < 12) {
    const needed = 18 - finalLocalList.length;
    const fillFromNational = nationalCandidates.slice(0, needed);
    const fillIds = new Set(fillFromNational.map((e) => e.id));
    finalLocalList = [...finalLocalList, ...fillFromNational];
    const remainingNat = nationalCandidates.filter((e) => !fillIds.has(e.id));
    const orderedResult = [...finalLocalList, ...remainingNat.slice(0, 3)];

    return NextResponse.json({
      success: true,
      source: 'unstop_live_stream',
      city: cityQuery,
      ratio: {
        localPercentage: Math.round((localEvents.length / Math.max(1, orderedResult.length)) * 100),
        localCount: localEvents.length,
        nationalCount: orderedResult.length - localEvents.length,
      },
      total: orderedResult.length,
      events: orderedResult,
    });
  }

  const nationalCount = Math.max(2, Math.min(4, Math.round(finalLocalList.length * 0.15)));
  const chosenNational = nationalCandidates.slice(0, nationalCount);
  const orderedResult = [...finalLocalList, ...chosenNational];

  return NextResponse.json({
    success: true,
    source: 'unstop_live_stream',
    city: cityQuery,
    ratio: {
      localPercentage: Math.round((finalLocalList.length / Math.max(1, orderedResult.length)) * 100),
      localCount: finalLocalList.length,
      nationalCount: chosenNational.length,
    },
    total: orderedResult.length,
    events: orderedResult,
  });
}
