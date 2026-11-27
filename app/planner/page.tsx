'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Clock,
  Navigation,
  MapPin,
  ExternalLink,
  Car,
  AlertCircle,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { SEED_EVENTS } from '@/data/seedEvents';
import { DEMO_LOCATIONS, DEFAULT_USER_LOCATION } from '@/data/demoLocations';
import MapWrapper from '@/components/Map/MapWrapper';
import FeasibilityWidget from '@/components/FeasibilityWidget';
import { getRouteEstimate, getGoogleMapsNavigationUrl } from '@/lib/routeService';
import { formatTimeOnly, formatDateTime, formatDurationMinutes, filterActiveEvents } from '@/lib/dateUtils';
import { EventRecord, RouteEstimate } from '@/types';
import MetroTransitCard from '@/components/MetroTransitCard';
import { getMetroEstimate } from '@/data/metroTransitData';
import { useLiveEvents } from '@/lib/liveEventsClient';

function PlannerContent() {
  const searchParams = useSearchParams();
  const eventIdParam = searchParams.get('eventId');

  // Fetch live events (falling back to cached or active SEED_EVENTS)
  const { events: liveEvents } = useLiveEvents(undefined, 'all');
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    setNowMs(Date.now());
  }, []);
  const plannerEvents = React.useMemo(() => {
    const active = nowMs !== null ? filterActiveEvents(liveEvents, nowMs) : liveEvents;
    return active.length > 0 ? active : SEED_EVENTS;
  }, [liveEvents, nowMs]);

  const [selectedEventId, setSelectedEventId] = useState<string>(
    eventIdParam || plannerEvents[0]?.id || SEED_EVENTS[0].id
  );
  const [selectedOriginId, setSelectedOriginId] = useState<string>(
    DEFAULT_USER_LOCATION.id
  );
  const [isLoadingRoute, setIsLoadingRoute] = useState<boolean>(false);
  const [routeEstimate, setRouteEstimate] = useState<RouteEstimate | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const selectedEvent =
    plannerEvents.find((e) => e.id === selectedEventId) ||
    plannerEvents[0] ||
    SEED_EVENTS[0];
  const selectedOrigin =
    DEMO_LOCATIONS.find((l) => l.id === selectedOriginId) || DEFAULT_USER_LOCATION;

  // Fetch route when event or origin changes
  const fetchRoute = async () => {
    setIsLoadingRoute(true);
    setRouteError(null);
    try {
      const estimate = await getRouteEstimate(
        selectedOrigin.latitude,
        selectedOrigin.longitude,
        selectedEvent.latitude,
        selectedEvent.longitude
      );
      setRouteEstimate(estimate);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown routing error';
      setRouteError(`Routing service temporary issue: ${message}`);
    } finally {
      setIsLoadingRoute(false);
    }
  };

  useEffect(() => {
    fetchRoute();
  }, [selectedEventId, selectedOriginId]);

  const googleMapsUrl = getGoogleMapsNavigationUrl(
    selectedOrigin.latitude,
    selectedOrigin.longitude,
    selectedEvent.latitude,
    selectedEvent.longitude,
    selectedEvent.venueName
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4 anim-slide-up">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 mb-1">
            <Car className="w-3.5 h-3.5" />
            <span>Smart Road Routing & Travel Estimation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Journey & Route Planner
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real road geometry powered by OSRM OpenStreetMap, connected to departure recommendations.
          </p>
        </div>
      </div>

      {/* Origin & Destination Selector Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-4 items-center anim-card">
        {/* Origin dropdown */}
        <div className="md:col-span-5 space-y-1">
          <label htmlFor="origin-location-select" className="text-xs font-bold text-slate-600 uppercase flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-emerald-600" />
            <span>1. Starting Origin:</span>
          </label>
          <select
            id="origin-location-select"
            value={selectedOriginId}
            onChange={(e) => setSelectedOriginId(e.target.value)}
            className="w-full text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            {DEMO_LOCATIONS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name} — {loc.category} ({loc.city})
              </option>
            ))}
          </select>
        </div>

        {/* Separator / Arrow */}
        <div className="hidden md:flex md:col-span-2 items-center justify-center">
          <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
            &rarr;
          </div>
        </div>

        {/* Destination Event dropdown */}
        <div className="md:col-span-5 space-y-1">
          <label htmlFor="destination-event-select" className="text-xs font-bold text-slate-600 uppercase flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-blue-600" />
            <span>2. Destination Event:</span>
          </label>
          <select
            id="destination-event-select"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-600"
          >
            {plannerEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.collegeName})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Grid: Left Map & Route Details | Right Feasibility Suite */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (7 cols): Route Geometry Map + Turn Breakdown */}
        <div className="lg:col-span-7 space-y-5">
          {/* Map */}
          <div className="relative">
            {isLoadingRoute && (
              <div className="absolute top-4 right-4 z-20 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200 shadow-md flex items-center gap-2 text-xs font-semibold text-slate-700 animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>Computing OSRM road geometry...</span>
              </div>
            )}
            <MapWrapper
              events={[selectedEvent]}
              selectedEventId={selectedEvent.id}
              originCoords={{
                latitude: selectedOrigin.latitude,
                longitude: selectedOrigin.longitude,
                label: selectedOrigin.name
              }}
              routePolyline={routeEstimate?.geometryCoords}
              center={[selectedEvent.latitude, selectedEvent.longitude]}
              zoom={11}
              height="450px"
            />
          </div>

          {/* Route Summary Stats Box */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Calculated Transit Metrics
                </h3>
              </div>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  routeEstimate?.isFallback
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {routeEstimate?.isFallback ? 'Spatial Model Estimate' : 'OSRM Live Road Route'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Road Distance</span>
                <span className="text-lg font-black text-slate-900">
                  {routeEstimate ? `${routeEstimate.distanceKm} km` : '...'}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Est. Duration</span>
                <span className="text-lg font-black text-blue-700">
                  {routeEstimate ? formatDurationMinutes(routeEstimate.durationMinutes) : '...'}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Corridor</span>
                <span className="text-xs font-bold text-slate-800 truncate block mt-1">
                  {selectedOrigin.city} &rarr; {selectedEvent.city}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              {routeEstimate?.summary}
            </p>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                <button
                  onClick={fetchRoute}
                  className="text-xs font-semibold text-slate-600 hover:text-blue-600 inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Recalculate Route</span>
                </button>

                <div className="flex items-center gap-2">
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <span>Google Maps Directions</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* Delhi-NCR Metro Transit Intelligence Card */}
            <MetroTransitCard
              metroRoute={getMetroEstimate(selectedOrigin.id, selectedEvent.id, routeEstimate?.distanceKm || 30)}
              eventTitle={selectedEvent.title}
            />
          </div>

        {/* Right Column (5 cols): Can I Make It? Interactive Engine */}
        <div className="lg:col-span-5 space-y-6">
          <FeasibilityWidget
            eventStartTime={selectedEvent.startAt}
            defaultTravelDurationMinutes={routeEstimate ? routeEstimate.durationMinutes : 45}
            compact={false}
          />
        </div>
      </div>
    </div>
  );
}

export default function JourneyPlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-600">Loading Journey & Route Planner...</p>
        </div>
      }
    >
      <PlannerContent />
    </Suspense>
  );
}
