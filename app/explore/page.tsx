'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Compass,
  Search,
  ArrowRight,
  Navigation,
  RefreshCw,
  Sparkles,
  Users,
  User,
  UsersRound,
  Globe2
} from 'lucide-react';
import { DEMO_LOCATIONS, DEFAULT_USER_LOCATION } from '@/data/demoLocations';
import { SEED_EVENTS } from '@/data/seedEvents';
import MapWrapper from '@/components/Map/MapWrapper';
import VerificationBadge from '@/components/VerificationBadge';
import { EventRecord } from '@/types';
import { formatDateTime, filterActiveEvents } from '@/lib/dateUtils';
import { calculateHaversineDistanceKm } from '@/lib/routeService';
import { storageAdapter } from '@/lib/storage';
import { getCachedActiveLiveEvents, fetchAndCacheLiveEvents } from '@/lib/liveEventsClient';

// Comprehensive Indian Tech & Collegiate Hubs for coordinate resolution
const CITY_CENTERS = [
  { city: 'Ghaziabad', lat: 28.6692, lng: 77.4538 },
  { city: 'Noida', lat: 28.5355, lng: 77.3910 },
  { city: 'Greater Noida', lat: 28.4744, lng: 77.5040 },
  { city: 'Delhi', lat: 28.6139, lng: 77.2090 },
  { city: 'Gurugram', lat: 28.4595, lng: 77.0266 },
  { city: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { city: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { city: 'Mumbai', lat: 19.0760, lng: 72.8777 },
  { city: 'Pune', lat: 18.5204, lng: 73.8567 },
  { city: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
  { city: 'Kolkata', lat: 22.5726, lng: 88.3639 },
  { city: 'Jaipur', lat: 26.9124, lng: 75.7873 },
  { city: 'Lucknow', lat: 26.8467, lng: 80.9462 },
  { city: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { city: 'Bhopal', lat: 23.2599, lng: 77.4126 },
  { city: 'Indore', lat: 22.7196, lng: 75.8577 },
  { city: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
  { city: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  { city: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { city: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { city: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 },
];

function detectCityFromCoords(lat: number, lng: number): string {
  let closest = 'Delhi';
  let minDist = Infinity;
  for (const c of CITY_CENTERS) {
    const d = Math.hypot(lat - c.lat, lng - c.lng);
    if (d < minDist) {
      minDist = d;
      closest = c.city;
    }
  }
  return closest;
}

type ParticipationFilter = 'all' | 'individual' | 'both' | 'team';
type ModeFilter = 'all' | 'offline' | 'online' | 'hybrid';

const PARTICIPATION_TABS: { key: ParticipationFilter; label: string; icon: React.ReactNode }[] = [
  { key: 'all', label: 'All', icon: <Globe2 className="w-3 h-3" /> },
  { key: 'individual', label: 'Solo', icon: <User className="w-3 h-3" /> },
  { key: 'team', label: 'Team', icon: <UsersRound className="w-3 h-3" /> },
  { key: 'both', label: 'Solo / Team', icon: <Users className="w-3 h-3" /> },
];

const MODE_TABS: { key: ModeFilter; label: string }[] = [
  { key: 'all', label: 'All Modes' },
  { key: 'offline', label: 'Offline' },
  { key: 'online', label: 'Online' },
  { key: 'hybrid', label: 'Hybrid' },
];

function getParticipationBadge(ev: EventRecord): { label: string; color: string } {
  const pt = ev.participationType;
  if (pt === 'individual') return { label: '👤 Solo Only', color: 'bg-purple-100 text-purple-700' };
  if (pt === 'team') {
    const range =
      ev.minTeamSize && ev.maxTeamSize
        ? `${ev.minTeamSize}–${ev.maxTeamSize} members`
        : ev.minTeamSize
        ? `${ev.minTeamSize}+ members`
        : '';
    return { label: `👥 Team${range ? ` (${range})` : ''}`, color: 'bg-blue-100 text-blue-700' };
  }
  if (pt === 'both') {
    const range =
      ev.minTeamSize && ev.maxTeamSize
        ? `up to ${ev.maxTeamSize}`
        : '';
    return { label: `🔀 Solo or Team${range ? ` (${range})` : ''}`, color: 'bg-emerald-100 text-emerald-700' };
  }
  // Fallback: infer from teamSize string
  if (ev.teamSize) return { label: `👥 ${ev.teamSize}`, color: 'bg-slate-100 text-slate-600' };
  return { label: '—', color: 'bg-slate-100 text-slate-500' };
}

export default function ExploreMapPage() {
  const [eventsList, setEventsList] = useState<EventRecord[]>(SEED_EVENTS);
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(
    SEED_EVENTS[0] ?? null
  );
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [userLocation, setUserLocation] = useState(DEFAULT_USER_LOCATION);

  // Compact filter state
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [participationFilter, setParticipationFilter] = useState<ParticipationFilter>('all');

  // Dynamic Map Drag state
  const [mapCenterCity, setMapCenterCity] = useState<string>('Ghaziabad');
  const [lastSearchedCity, setLastSearchedCity] = useState<string>('Ghaziabad');
  const [isLoadingLiveEvents, setIsLoadingLiveEvents] = useState(false);
  const [userHasPanned, setUserHasPanned] = useState(false);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Initial Load: Auto-sync with student's active registered city & location
  useEffect(() => {
    setNowMs(Date.now());
    const cached = getCachedActiveLiveEvents();
    if (cached.length > 0) {
      setEventsList(cached);
      setSelectedEvent(cached[0]);
    }
    const persona = storageAdapter.getActivePersona();
    const city = persona?.city || 'Ghaziabad';
    setMapCenterCity(city);
    setLastSearchedCity(city);

    if (persona && persona.homeLatitude && persona.homeLongitude) {
      setUserLocation({
        id: 'loc-student-base',
        name: persona.collegeShort ? `${persona.collegeShort} Campus` : `${city} Student Base`,
        shortLabel: persona.collegeShort || city,
        category: 'College Campus',
        latitude: persona.homeLatitude,
        longitude: persona.homeLongitude,
        city: city,
        description: persona.homeLocationName || `${city} Campus Base`
      });
    } else {
      const matchedLoc = DEMO_LOCATIONS.find((l) => l.city.toLowerCase() === city.toLowerCase());
      if (matchedLoc) setUserLocation(matchedLoc);
    }

    fetchLiveEventsForCity(city, false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Fetch Live Events from API for current city / map area (90% nearby + 10% top in India)
  const fetchLiveEventsForCity = async (city: string, preserveView: boolean = false) => {
    setIsLoadingLiveEvents(true);
    setLastSearchedCity(city);
    try {
      const events = await fetchAndCacheLiveEvents(city);
      const active = filterActiveEvents(events, Date.now());
      if (active.length > 0) {
        setEventsList(active);
        if (!preserveView) {
          const localEvent =
            active.find((e) => e.city.toLowerCase() === city.toLowerCase()) || active[0];
          setSelectedEvent(localEvent);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch live events for city:', err);
    } finally {
      setIsLoadingLiveEvents(false);
    }
  };

  // 3. Dynamic Map Drag Handler
  const handleMapMoveEnd = useCallback((center: { lat: number; lng: number }) => {
    setUserHasPanned(true);
    const newCity = detectCityFromCoords(center.lat, center.lng);
    setMapCenterCity(newCity);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      fetchLiveEventsForCity(newCity, true);
    }, 400);
  }, []);

  const handleSelectEvent = useCallback((ev: EventRecord) => {
    setSelectedEvent(ev);
  }, []);

  // Map & sidebar pool: active events + mode, participation, category & search filters
  const activeMapPool = nowMs !== null ? filterActiveEvents(eventsList, nowMs) : eventsList;
  const filteredEvents = activeMapPool.filter((ev) => {
    if (modeFilter !== 'all' && ev.eventMode !== modeFilter) return false;
    if (participationFilter !== 'all' && ev.participationType !== participationFilter) return false;
    if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.collegeName.toLowerCase().includes(q) ||
        ev.city.toLowerCase().includes(q) ||
        ev.venueName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Safe fallback for selectedEvent after filtering
  const safeSelected = selectedEvent ?? filteredEvents[0] ?? null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Page Title & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-1">
            <MapPin className="w-3.5 h-3.5" />
            <span>Real-time Geospatial Radar</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Interactive Campus Map Explorer</span>
            {isLoadingLiveEvents && <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />}
          </h1>
          <p className="text-xs text-slate-500">
            Pan and move the map anywhere across India — authentic collegiate hackathons appear automatically as you explore.
          </p>
        </div>

        {/* Departure Origin Selector */}
        <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-2xs">
          <Navigation className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="flex flex-col">
            <label htmlFor="departure-origin-select" className="text-[10px] uppercase font-bold text-slate-600">
              Departure Base:
            </label>
            <select
              id="departure-origin-select"
              value={userLocation.id}
              onChange={(e) => {
                const found = DEMO_LOCATIONS.find((l) => l.id === e.target.value);
                if (found) {
                  setUserLocation(found);
                  setUserHasPanned(false);
                  const newCity = found.city || detectCityFromCoords(found.latitude, found.longitude);
                  setMapCenterCity(newCity);
                  fetchLiveEventsForCity(newCity);
                }
              }}
              className="text-xs font-bold text-slate-800 bg-transparent focus:outline-hidden cursor-pointer"
            >
              {DEMO_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.city})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          Compact Filter Bar Above Map (Mode + Participation + Category)
      ═══════════════════════════════════════════════════════════════ */}
      <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Mode Filter: All / Offline / Online / Hybrid */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mr-0.5">Mode:</span>
            {MODE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setModeFilter(tab.key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                  modeFilter === tab.key
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="hidden sm:block h-5 w-px bg-slate-200" />

          {/* Participation Filter: All / Solo / Team / Solo or Team */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400 mr-0.5">Entry:</span>
            {PARTICIPATION_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setParticipationFilter(tab.key)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                  participationFilter === tab.key
                    ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50 hover:border-blue-200'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {['all', 'Hackathon', 'Designathon', 'Coding Duel'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                categoryFilter === cat
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? 'All Types' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          SECTION: Interactive Map & Side Hackathon List
      ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Search & Hackathon Cards (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          {/* Search Input */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search hackathon, college, city, or venue..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Current City Live Status */}
          <div className="flex items-center justify-between px-1 text-xs font-semibold">
            <span className="text-slate-600 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>Near <strong className="text-slate-900 font-bold">{lastSearchedCity}</strong> (90/10 Live)</span>
            </span>
            <span className="text-blue-600 font-bold">{filteredEvents.length} Live Hackathons</span>
          </div>

          {/* Scrollable event list */}
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredEvents.length === 0 ? (
              <div className="text-center py-8 text-slate-400 bg-white rounded-2xl border border-slate-200">
                <Compass className="w-7 h-7 mx-auto mb-2" />
                <p className="text-xs font-semibold">No live hackathons match these filters near {lastSearchedCity}.</p>
                <p className="text-[11px] mt-1">Try switching filters above or pan the map.</p>
              </div>
            ) : (
              filteredEvents.map((ev) => {
                const isSelected = safeSelected?.id === ev.id;
                const dist = calculateHaversineDistanceKm(
                  userLocation.latitude,
                  userLocation.longitude,
                  ev.latitude,
                  ev.longitude
                );
                const ptBadge = getParticipationBadge(ev);
                const locationText =
                  ev.venueName && ev.venueName.toLowerCase() !== ev.city.toLowerCase()
                    ? `${ev.venueName}, ${ev.city}`
                    : ev.city;

                return (
                  <div
                    key={ev.id}
                    onClick={() => {
                      setUserHasPanned(false);
                      setSelectedEvent(ev);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all duration-200 cursor-pointer hover:scale-[1.01] active:scale-[0.99] ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-500 shadow-sm ring-2 ring-blue-500/30'
                        : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold text-blue-600 uppercase">{ev.category}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded capitalize ${
                            ev.eventMode === 'online'
                              ? 'bg-indigo-50 text-indigo-700'
                              : ev.eventMode === 'hybrid'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {ev.eventMode}
                        </span>
                        {ev.participationType && (
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${ptBadge.color}`}>
                            {ptBadge.label}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                        {ev.eventMode === 'online' ? 'Remote' : `~${Math.round(dist)} km`}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{ev.title}</h4>
                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{ev.collegeName}</p>
                    <p className="text-[11px] text-slate-600 font-medium line-clamp-1 mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                      <span>{locationText}</span>
                    </p>
                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{formatDateTime(ev.startAt)}</span>
                      <Link
                        href={`/events/${ev.id}`}
                        className="text-blue-600 font-bold hover:underline inline-flex items-center gap-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Map Panel (7 cols) */}
        <div className="lg:col-span-7 space-y-4 relative">
          {/* Live Floating Status Radar */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
            <div className="px-3.5 py-1.5 bg-slate-900/90 text-white rounded-full text-xs font-bold shadow-xl backdrop-blur-md border border-slate-700/80 flex items-center gap-2">
              {isLoadingLiveEvents ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
                  <span>Loading {mapCenterCity}...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Live: {lastSearchedCity} ({filteredEvents.length} Hackathons)</span>
                </>
              )}
            </div>
          </div>

          {safeSelected ? (
            <>
              <MapWrapper
                events={filteredEvents}
                selectedEventId={safeSelected.id}
                onSelectEvent={handleSelectEvent}
                originCoords={{
                  latitude: userLocation.latitude,
                  longitude: userLocation.longitude,
                  label: userLocation.name
                }}
                center={[safeSelected.latitude, safeSelected.longitude]}
                zoom={11}
                height="500px"
                onMapMoveEnd={handleMapMoveEnd}
                disableAutoFitBounds={userHasPanned}
              />

              {/* Active Event Preview Sheet */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <VerificationBadge status={safeSelected.verificationStatus} />
                    <span className="text-xs font-bold text-slate-900">{safeSelected.title}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {safeSelected.venueName} • {safeSelected.address}
                  </p>
                  {/* Participation type badge */}
                  {safeSelected.participationType && (
                    <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${getParticipationBadge(safeSelected).color}`}>
                      {getParticipationBadge(safeSelected).label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/events/${safeSelected.id}`}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Full Details
                  </Link>
                  <Link
                    href={`/planner?eventId=${safeSelected.id}`}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-2xs"
                  >
                    Plan Route
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <div className="h-[500px] bg-slate-100 rounded-2xl flex items-center justify-center">
              <div className="text-center text-slate-400">
                <Globe2 className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm font-semibold">Map loading...</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
